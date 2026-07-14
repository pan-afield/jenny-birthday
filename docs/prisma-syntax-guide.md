# Prisma Syntax Guide

> 这份文档用当前项目的 `prisma/schema.prisma` 做例子，解释 Prisma schema 的基础语法。目标是让你能读懂、修改并判断什么时候需要同步数据库或创建 migration。

## 0. 快速速记

可以先用这组类比记住 Prisma 的几个核心概念：

```text
schema.prisma = 数据库结构设计图
generator     = 根据设计图生成操作数据库的工具代码
output        = 工具代码放在哪里
Prisma Studio = 看数据库内容的网页后台
```

对应到当前项目：

```text
prisma/schema.prisma       -> 描述 UserState 表长什么样
generator client           -> 生成 Prisma Client
output "../app/generated/prisma" -> 生成代码放到 app/generated/prisma
npm run db:studio          -> 打开本地数据库的网页后台
npm run db:studio:remote   -> 打开远程 / Supabase 数据库的网页后台
```

## 1. Prisma 在项目里负责什么？

Prisma 主要做三件事：

1. 用 `schema.prisma` 描述数据库结构。
2. 根据 schema 生成类型安全的 Prisma Client。
3. 用 `db push` 或 migration 把 schema 同步到数据库。

当前项目的数据流是：

```text
Next.js Server Action -> Prisma Client -> PostgreSQL / Supabase
```

例如抽奖时，`app/actions/birthdays.ts` 会通过 `prisma.userState.findFirst()`、`create()`、`update()` 读写数据库。

## 2. 当前 schema 总览

当前文件：

```text
prisma/schema.prisma
```

内容结构大致分三块：

```prisma
generator client {
  provider = "prisma-client"
  output   = "../app/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model UserState {
  id          String    @id @default(uuid())
  username    String    @default("Jenny")
  isClaimed   Boolean   @default(false)
  claimedGift String?
  claimedAt   DateTime?
  podNumber   Int?
}
```

三块含义：

- `generator`：告诉 Prisma 如何生成客户端代码。
- `datasource`：告诉 Prisma 使用哪种数据库。
- `model`：定义数据库里的表结构。

## 3. `generator client`

```prisma
generator client {
  provider = "prisma-client"
  output   = "../app/generated/prisma"
}
```

含义：

- `generator client`：定义一个名为 `client` 的生成器。
- `provider = "prisma-client"`：使用 Prisma 7 的 client 生成器。
- `output = "../app/generated/prisma"`：生成的 Prisma Client 放到 `app/generated/prisma`。

这就是为什么 `lib/db.ts` 里会这样导入：

```ts
import { PrismaClient } from "@/app/generated/prisma/client";
```

注意：`app/generated/prisma` 是生成产物，不需要手写，也已经被 `.gitignore` 忽略。

## 4. `datasource db`

```prisma
datasource db {
  provider = "postgresql"
}
```

含义：

- `datasource db`：定义一个名为 `db` 的数据库连接。
- `provider = "postgresql"`：数据库类型是 PostgreSQL。

在 Prisma 6 和很多旧教程里，常见写法是：

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

但当前项目使用 Prisma 7。Prisma 7 不再支持在 `schema.prisma` 里写 `url` / `directUrl`。连接 URL 放在：

```text
prisma.config.ts
```

当前配置：

```ts
datasource: {
  url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
}
```

这表示 Prisma CLI 运行迁移时会优先用 `DIRECT_URL`，没有时再用 `DATABASE_URL`。

## 5. `model UserState`

```prisma
model UserState {
  id          String    @id @default(uuid())
  username    String    @default("Jenny")
  isClaimed   Boolean   @default(false)
  claimedGift String?
  claimedAt   DateTime?
  podNumber   Int?
}
```

`model` 会映射成数据库里的表。

这里的：

```prisma
model UserState
```

会生成一张表，Prisma Client 中会出现：

```ts
prisma.userState
```

所以代码里可以写：

```ts
await prisma.userState.findFirst()
await prisma.userState.create()
await prisma.userState.update()
```

## 6. 字段语法

Prisma 字段基本格式：

```prisma
字段名 字段类型 修饰符
```

例如：

```prisma
username String @default("Jenny")
```

含义：

- `username`：字段名。
- `String`：字段类型。
- `@default("Jenny")`：默认值是 `"Jenny"`。

## 7. 常见字段类型

当前项目用到这些：

| Prisma 类型 | 含义 | PostgreSQL 常见对应 |
| --- | --- | --- |
| `String` | 字符串 | `text` / `varchar` |
| `Boolean` | 布尔值 | `boolean` |
| `DateTime` | 日期时间 | `timestamp` |
| `Int` | 整数 | `integer` |

未来可能会用到：

| Prisma 类型 | 用途示例 |
| --- | --- |
| `Float` | 小数 |
| `Decimal` | 金额等高精度数字 |
| `Json` | 存 JSON 数据 |
| `String[]` | 字符串数组，PostgreSQL 支持 |

## 8. 可选字段：`?`

```prisma
claimedGift String?
claimedAt   DateTime?
podNumber   Int?
```

字段类型后面加 `?`，表示这个字段可以为空，也就是数据库里的 `NULL`。

例如，用户还没有抽奖前：

```text
claimedGift = null
claimedAt   = null
podNumber   = null
```

抽奖完成后才写入这些字段。

如果没有 `?`，字段就是必填。

```prisma
username String
```

表示创建记录时必须有 `username`，除非它有默认值。

## 9. 主键：`@id`

```prisma
id String @id @default(uuid())
```

`@id` 表示这个字段是主键。

主键的作用：

- 唯一标识一条记录。
- 不能重复。
- 适合用于 `where: { id: ... }` 精确更新。

当前代码里更新抽奖结果时使用：

```ts
await prisma.userState.update({
  where: { id: userState.id },
  data: { ... },
});
```

## 10. 默认值：`@default(...)`

```prisma
id        String  @id @default(uuid())
username  String  @default("Jenny")
isClaimed Boolean @default(false)
```

默认值表示创建记录时如果不传这个字段，数据库或 Prisma 会自动填。

### `@default(uuid())`

```prisma
id String @id @default(uuid())
```

自动生成 UUID，例如：

```text
550e8400-e29b-41d4-a716-446655440000
```

适合做主键。

### `@default("Jenny")`

```prisma
username String @default("Jenny")
```

创建记录时如果不传 `username`，默认是 `Jenny`。

### `@default(false)`

```prisma
isClaimed Boolean @default(false)
```

新记录默认还没抽奖。

## 11. 当前表的业务含义

当前 `UserState` 是一张全局状态表。

| 字段 | 业务含义 |
| --- | --- |
| `id` | 记录唯一 ID |
| `username` | 当前项目固定为 Jenny |
| `isClaimed` | 是否已经抽过奖 |
| `claimedGift` | 抽中的礼物代码 |
| `claimedAt` | 抽奖时间 |
| `podNumber` | 当时点击的盲盒编号 |

未抽奖时，数据大概是：

```json
{
  "username": "Jenny",
  "isClaimed": false,
  "claimedGift": null,
  "claimedAt": null,
  "podNumber": null
}
```

抽奖后，数据大概是：

```json
{
  "username": "Jenny",
  "isClaimed": true,
  "claimedGift": "XINJIANG_FLIGHT",
  "claimedAt": "2026-07-10T10:00:00.000Z",
  "podNumber": 1
}
```

## 12. Prisma Client 查询示例

### 查询第一条状态

```ts
const userState = await prisma.userState.findFirst({
  where: { username: "Jenny" },
});
```

### 创建状态

```ts
const userState = await prisma.userState.create({
  data: {
    username: "Jenny",
    isClaimed: false,
  },
});
```

### 更新状态

```ts
const updatedState = await prisma.userState.update({
  where: { id: userState.id },
  data: {
    isClaimed: true,
    claimedGift: "XINJIANG_FLIGHT",
    podNumber: 1,
    claimedAt: new Date(),
  },
});
```

### 统计记录数

```ts
const count = await prisma.userState.count();
```

## 13. 修改 schema 后要做什么？

如果只是本地快速试验：

```bash
npm run db:push:local
```

如果要正式记录数据库结构变化：

```bash
npm run db:migrate:dev -- --name your_change_name
```

如果要把已有迁移应用到线上：

```bash
npm run db:migrate:deploy
```

判断方式：

```text
改了 prisma/schema.prisma  -> 需要 db push 或 migration
只改 UI / CSS / 文案       -> 不需要
```

## 14. `db push` 和 migration 的区别

| 命令 | 作用 | 是否生成迁移文件 | 适用场景 |
| --- | --- | --- | --- |
| `prisma db push` | 直接同步当前 schema 到数据库 | 否 | 本地快速开发 |
| `prisma migrate dev` | 生成迁移并应用到开发库 | 是 | 开发阶段正式记录结构变化 |
| `prisma migrate deploy` | 应用已有迁移到目标库 | 否 | 生产部署 |

简单记法：

```text
db push        -> 快速同步
migrate dev    -> 生成迁移
migrate deploy -> 执行迁移
```

## 15. 常见 schema 修改示例

### 新增字段

想记录用户访问次数：

```prisma
model UserState {
  id          String    @id @default(uuid())
  username    String    @default("Jenny")
  isClaimed   Boolean   @default(false)
  claimedGift String?
  claimedAt   DateTime?
  podNumber   Int?
  visitCount  Int       @default(0)
}
```

然后本地同步：

```bash
npm run db:push:local
```

或正式生成迁移：

```bash
npm run db:migrate:dev -- --name add_visit_count
```

### 新增唯一约束

如果希望 `username` 不能重复：

```prisma
username String @unique @default("Jenny")
```

`@unique` 表示这个字段不能重复。

注意：如果数据库里已经有重复数据，加唯一约束会失败，需要先清理数据。

## 16. 常见修饰符速查

| 语法 | 含义 |
| --- | --- |
| `@id` | 主键 |
| `@default(...)` | 默认值 |
| `@unique` | 唯一约束 |
| `?` | 字段可为空 |
| `@updatedAt` | 每次更新自动刷新时间 |
| `@@index([field])` | 表级索引 |
| `@@unique([a, b])` | 多字段联合唯一 |

示例：

```prisma
model Example {
  id        String   @id @default(uuid())
  email     String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([email])
}
```

## 17. 学习路线建议

建议按这个顺序学：

1. 先看懂 `model`、字段类型、`?`、`@default`、`@id`。
2. 再学 Prisma Client 的 `findFirst`、`create`、`update`、`count`。
3. 再学 `db push` 和 migration 的区别。
4. 最后再学关系模型，例如一对多、多对多。

当前项目只有一张表，正好适合入门。等以后要把礼物池拆成表时，可以再学习关系：

```text
UserState -> Gift
```

## 18. 当前项目要特别记住的点

- 当前使用 Prisma 7。
- `schema.prisma` 不写数据库 URL。
- 数据库 URL 在 `prisma.config.ts` 和环境变量里处理。
- 本地开发默认读 `.env.development`。
- 线上 runtime 用 `DATABASE_URL`。
- 迁移优先用 `DIRECT_URL`。
- 不要把真实数据库密码写进文档或提交到 Git。
