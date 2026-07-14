# SQL & Database Q&A

> 这个文档用于记录数据库、SQL、Prisma、Supabase 连接、表结构、迁移、数据初始化和数据安全相关问题。
>
> 工程工作流、环境文件命名、部署流程、功能规划等问题记录到 [`project-qa.md`](./project-qa.md)。

## 2026-07-10：本地数据库与 Supabase 连接

### Q1：如何在本地把数据库跑起来？

当前项目使用 Prisma dev 提供本地 PostgreSQL。当前本机 Node `20.20.2` 已经可以直接运行 Prisma dev，不再需要切换到 Codex 内置 Node，也不再默认使用 detached 后台模式。

在 Cursor 终端执行：

```bash
cd /Users/panhuiyue/Desktop/assets/web/jenny-birthday
npm run db:start:local
```

这个命令会在前台运行，Cursor 终端会持续显示 Prisma dev 状态。开发结束时，在这个终端按 `Ctrl+C` 即可停止数据库。

如果原终端丢失，或者需要停止以前 detached 启动的后台进程，可以执行：

```bash
npm run db:stop:local
```

启动后，Prisma dev 的 PostgreSQL 固定使用 `51214` 端口。当前 `.env.development` 使用的是：

```env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

启动脚本固定了端口，因此正常情况下不需要再修改 `.env.development`。

### Q2：本地数据库启动后还需要做什么？

需要把 Prisma schema 同步到本地数据库：

```bash
npx prisma db push
```

然后再启动网站：

```bash
npm run dev
```

现在 `npm run dev` 是标准 Next.js 开发命令，会自动读取 `.env.development`，因此本地页面点击会写入本地数据库。

### Q3：在 Cursor 中完整启动本地开发环境的命令是什么？

在 Cursor 终端 1 启动数据库，并保持这个终端运行：

```bash
cd /Users/panhuiyue/Desktop/assets/web/jenny-birthday
npm run db:start:local
```

然后在 Cursor 终端 2 同步本地表结构并启动网站：

```bash
npm run db:push:local
npm run dev
```

如果本地数据库已经在另一个终端运行，并且 schema 没变，通常只需要：

```bash
npm run dev
```

如果点击时报数据库连接失败，先检查数据库终端是否仍在运行；表结构变更后再执行 `npm run db:push:local`。

### Q4：Supabase 连接串里的 `[YOUR-PASSWORD]` 要替换吗？

要，必须替换成 Supabase 数据库密码。

连接串格式：

```text
postgresql://postgres:[YOUR-PASSWORD]@db.cejwfbghfylvwnqvukzd.supabase.co:5432/postgres
```

替换后类似：

```env
DATABASE_URL="postgresql://postgres:真实密码@db.cejwfbghfylvwnqvukzd.supabase.co:5432/postgres"
```

不要把真实密码提交到 Git，也不要写进文档。如果密码包含特殊字符，例如 `@`、`#`、`/`、`:`、`?`、`&`、`%`，需要 URL encode。

本地编码方式：

```bash
node -e "console.log(encodeURIComponent('你的真实密码'))"
```

### Q5：如何安全测试 Supabase 数据库是否连接成功？

不要把真实密码发到聊天里。推荐先在本地 `.env` 或临时测试环境里填好 Supabase `DATABASE_URL`，然后运行：

```bash
node - <<'NODE'
require("dotenv/config");
const { Client } = require("pg");

(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    await client.query("select 1");
    console.log("SUPABASE_CONNECTION=ok");
  } catch (error) {
    console.log("SUPABASE_CONNECTION=failed");
    console.log(error.code || error.name);
    console.log(error.message);
  } finally {
    await client.end().catch(() => {});
  }
})();
NODE
```

输出：

```text
SUPABASE_CONNECTION=ok
```

表示账号密码和网络连接都成功。

### Q6：本地开发时操作的是本地数据库还是 Supabase？

取决于当前 Next.js dev server 读取到的 `DATABASE_URL`。

当前标准约定：

```text
.env.development  -> 本地开发数据库
.env              -> 线上 / Supabase 数据库连接模板
```

运行：

```bash
npm run dev
```

Next.js 会自动读取 `.env.development`，所以本地开发默认操作本地数据库。

如果把 `.env.development` 改成 Supabase 连接串，那么本地点击页面也会写入 Supabase。这个项目的抽奖状态是一次性的，不建议日常开发直连生产 Supabase。

### Q7：如果连接成功后，如何把 Prisma 表结构推到 Supabase？

如果只是早期开发或快速同步：

```bash
npx prisma db push
```

如果是更正式的生产上线流程，推荐使用 Prisma migration：

```bash
npx prisma migrate dev
npx prisma migrate deploy
```

注意：对生产 Supabase 执行 `db push` 或 migration 前要确认目标库正确，避免误改正式数据结构。

### Q8：当前项目需要安装 `@supabase/supabase-js`、`@supabase/ssr` 或 `@supabase/server` 吗？

如果只是把 Supabase 当 PostgreSQL 数据库，让 Prisma 保存抽奖结果，不需要这些包。

当前数据库访问路径是：

```text
Next.js Server Action -> Prisma -> PostgreSQL / Supabase Postgres
```

当前需要的数据库相关依赖是：

- `prisma`
- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`

只有后续要做 Supabase Auth、Storage、Realtime 或 Edge Functions 时，才考虑安装 Supabase SDK 相关包。

### Q9：Supabase + Prisma 使用 `DATABASE_URL` 和 `DIRECT_URL` 的工作流是否更合适？

这个工作流方向是对的，尤其适合部署到 Vercel 这类 serverless 环境。

推荐原则：

- `DATABASE_URL`：日常查询使用 Supabase connection pooler。
- `DIRECT_URL`：迁移、建表、schema 变更使用直接数据库连接。

原因：

- Serverless 运行时可能频繁创建连接，连接池更稳。
- Prisma migration / schema push 需要更完整、更稳定的数据库连接，不建议走 transaction pooler。

不过要注意两点。

第一，`[YOUR-PASSWORD]` 必须替换成真实 Supabase 数据库密码，并且特殊字符要 URL encode。

替换时不要保留占位符的方括号。也就是说：

```env
# 错误：方括号会被当成密码的一部分
DATABASE_URL="postgresql://postgres:[真实密码]@..."

# 正确：只保留真实密码本身，特殊字符再 URL encode
DATABASE_URL="postgresql://postgres:真实密码@..."
```

第二，不要手动猜连接串。优先从 Supabase Dashboard 的 Connect 页面复制对应类型的连接串：

- Transaction pooler：常见端口是 `6543`，适合 runtime 查询。
- Direct connection：通常是 `db.<project-ref>.supabase.co:5432`，适合迁移。
- Session pooler：也是 pooler，不等于真正 direct connection。

如果看到这种格式：

```env
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-xxx.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
```

它是 pooler 连接，适合日常查询。

如果要配置 `DIRECT_URL`，更推荐使用 Supabase Dashboard 里标为 Direct connection 的连接串，形态通常类似：

```env
DIRECT_URL="postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"
```

不要简单把 pooler 的 `6543` 改成 `5432` 就当成 direct connection；那可能只是 session pooler 或错误组合，具体以 Supabase Dashboard 提供的连接串为准。

### Q10：这个项目当前应该怎样适配 `DATABASE_URL` / `DIRECT_URL`？

当前项目使用 Prisma 7。Prisma 7 不再支持在 `schema.prisma` 中写 `url` / `directUrl`，连接地址需要放到 `prisma.config.ts`。

当前配置是：

```ts
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
```

而 `prisma/schema.prisma` 当前只有：

```prisma
datasource db {
  provider = "postgresql"
}
```

这和很多教程里的旧写法不同。教程通常写：

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

这套旧写法不适用于当前 Prisma 7 项目。

当前项目采用的 Prisma 7 工作流是：

- 本地开发 `.env.development`：继续指向本地数据库。
- 本地 `.env.development` 同时设置 `DATABASE_URL` 和 `DIRECT_URL`，避免 Prisma CLI 误用 `.env` 里的线上 direct URL。
- 线上 runtime `DATABASE_URL`：配置 Supabase pooler URL。
- 线上 migration `DIRECT_URL`：配置 Supabase direct connection。
- Prisma CLI 运行迁移时优先使用 `DIRECT_URL`。

因此 `.env` 里保留两个变量：

```env
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@...pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"
```

运行时代码 `lib/db.ts` 使用 `DATABASE_URL` 创建 Prisma adapter；Prisma CLI 使用 `prisma.config.ts` 里的 `DIRECT_URL ?? DATABASE_URL`。

实际配置中使用的是空值也会回退的写法：

```ts
url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"]
```

### Q11：`npx prisma migrate dev --name init` 适合什么时候用？

`migrate dev` 适合开发阶段生成迁移文件并应用到开发数据库。

如果目标是本地开发库：

```bash
npx prisma migrate dev --name init
```

是合理的。

如果目标是 Supabase dev/staging 库，也可以用，但要先确认当前环境变量指向的是 dev/staging，不是生产库。

生产环境更推荐使用：

```bash
npx prisma migrate deploy
```

也就是说：

- 开发：`migrate dev`
- 生产部署：`migrate deploy`

当前项目早期快速试验时可以继续用 `npx prisma db push`；准备上线前，再切换到 migration 工作流更稳。

### Q12：什么时候需要使用迁移？

当数据库结构变化需要被记录、复现、上线或回滚时，就应该使用迁移。

需要迁移的典型情况：

- 新增表，例如新增 `Gift`、`AdminLog`。
- 新增字段，例如给 `UserState` 增加 `accessTokenHash`。
- 修改字段类型，例如把某个 `String` 改成 `DateTime`。
- 增加唯一约束、索引、外键。
- 删除字段或删除表。
- 需要让本地、测试库、生产库保持同一套 schema 演进历史。
- 准备上线，想让 Vercel / Supabase 按可追踪的方式更新表结构。

不一定需要迁移的情况：

- 只改前端 UI。
- 只改 Server Action 里的业务逻辑，但数据库字段没变。
- 只改文案、样式、动效。
- 早期快速试验，还没准备把 schema 固化下来。

当前项目可以这样判断：

```text
改了 prisma/schema.prisma  -> 通常需要迁移或 db push
只改 app / lib / CSS       -> 不需要迁移
```

开发早期：

```bash
npm run db:push:local
```

适合快速把 schema 推到本地数据库。

准备正式上线或需要保留 schema 变更历史时：

```bash
npm run db:migrate:dev -- --name init
npm run db:migrate:deploy
```

简单记法：

```text
db push     -> 快速同步，适合本地试验
migration   -> 正式记录数据库结构变更，适合上线和团队协作
```

### Q13：`db:push:local`、`db:migrate:dev`、`db:migrate:deploy` 各有什么区别？

这三条命令解决的是三个不同阶段的问题。

#### `npm run db:push:local`

当前脚本：

```bash
set -a; . ./.env.development; set +a; prisma db push
```

作用：

- 读取 `.env.development`。
- 连接本地数据库。
- 直接把 `prisma/schema.prisma` 当前结构同步到数据库。
- 不生成 migration 文件。
- 适合本地快速试验。

适用场景：

- 早期开发。
- 想马上让本地数据库跟 schema 一致。
- 不关心这次 schema 变化是否留下历史记录。

风险 / 限制：

- 没有迁移历史。
- 不适合作为正式生产上线流程。
- 如果 schema 改动危险，`db push` 可能要求确认或拒绝执行。

#### `npm run db:migrate:dev -- --name init`

当前脚本：

```bash
prisma migrate dev
```

加上 `-- --name init` 后，等价于：

```bash
prisma migrate dev --name init
```

作用：

- 根据 `prisma/schema.prisma` 的变化生成 migration 文件。
- 把 migration 应用到当前开发数据库。
- 重新生成 Prisma Client。
- 适合开发阶段正式记录一次数据库结构变化。

适用场景：

- schema 基本确定了。
- 准备把结构变化纳入版本管理。
- 想让其他环境也能按同样顺序复现数据库变化。

注意：

- `init` 是迁移名称，可以换成更有意义的名字，例如：

```bash
npm run db:migrate:dev -- --name add_user_state
```

- 这条命令应该对开发库运行，不建议直接对生产库运行。

#### `npm run db:migrate:deploy`

当前脚本：

```bash
prisma migrate deploy
```

作用：

- 不生成新的 migration 文件。
- 读取项目里已经存在的 `prisma/migrations`。
- 把尚未应用的 migration 应用到目标数据库。
- 适合生产部署。

适用场景：

- Vercel 部署时更新 Supabase 生产库。
- 本地已经用 `migrate dev` 生成并提交了 migration 文件。
- 线上只负责执行这些已确认的迁移。

它和 `migrate dev` 的关键区别：

```text
migrate dev     -> 开发阶段：生成 migration + 应用到开发库
migrate deploy  -> 部署阶段：只应用已有 migration 到目标库
```

当前项目推荐使用顺序：

```bash
# 早期本地快速试验
npm run db:push:local

# schema 稳定后，生成正式迁移
npm run db:migrate:dev -- --name init

# 上线/部署时，把已有迁移应用到 Supabase
npm run db:migrate:deploy
```

简单记法：

```text
push local       -> 快速把本地库追上 schema
migrate dev      -> 生成迁移文件，开发时用
migrate deploy   -> 执行已有迁移，线上部署时用
```

### Q14：为什么 `npx prisma migrate dev --UserState init` 会报 unknown option？

因为 `--UserState` 不是 Prisma 支持的参数。

Prisma migration 的命名参数是：

```bash
--name
```

或者简写：

```bash
-n
```

正确写法：

```bash
npx prisma migrate dev --name init
```

或者：

```bash
npx prisma migrate dev -n init
```

如果想让迁移名称更具体，可以写：

```bash
npx prisma migrate dev --name init_user_state
```

如果通过 npm script 运行，当前项目写法是：

```bash
npm run db:migrate:dev -- --name init_user_state
```

这里中间的 `--` 是 npm 的参数转发符，意思是把后面的 `--name init_user_state` 传给真正执行的 `prisma migrate dev`。

错误写法：

```bash
npx prisma migrate dev --UserState init
```

原因是 Prisma 会把 `--UserState` 理解成一个命令选项，但它并不存在，所以报：

```text
unknown or unexpected option: --UserState
```

### Q15：如何用 npm script 打开 Prisma Studio？

当前项目已经添加：

```json
"db:studio": "set -a; . ./.env.development; set +a; prisma studio",
"db:studio:remote": "prisma studio"
```

查看本地开发库：

```bash
npm run db:studio
```

它会打开 Prisma Studio，默认地址通常是：

```text
http://localhost:5555
```

这个脚本显式加载 `.env.development`，所以默认查看的是本地开发数据库，不会误连 Supabase 线上库。

查看 `.env` 指向的远程 / Supabase 数据库：

```bash
npm run db:studio:remote
```

这等价于直接运行：

```bash
npx prisma studio
```

注意：`db:studio:remote` 会读取 `.env`，当前就是 Supabase 连接。打开后任何删除、编辑都会影响远程数据库，操作前要确认你想看的确实是线上库。

### Q16：本地数据库启动命令里的参数分别是什么意思？

当前脚本是：

```json
"db:start:local": "prisma dev --name default --port 51213 --db-port 51214 --shadow-db-port 51215"
```

参数含义：

- `--name default`：本地 Prisma Dev 服务名称。现有本地数据属于 `default`，保留这个名称可以继续使用原来的数据库状态。
- `--port 51213`：Prisma Dev 主服务端口，不是 Next.js 的 `3000` 端口。
- `--db-port 51214`：PostgreSQL TCP 端口，应用的 `.env.development` 通过这个端口访问本地数据库。
- `--shadow-db-port 51215`：Prisma 迁移使用的影子数据库端口，用来比较数据库结构，不保存应用的正式业务数据。

端口关系：

```text
Next.js 页面与 Server Action  localhost:3000
Prisma Dev 管理服务            localhost:51213
本地 PostgreSQL                localhost:51214
Prisma shadow database         localhost:51215
```

固定端口可以确保每次重启后 `.env.development` 仍然能够连接同一个地址。运行 `npm run db:start:local` 时不带 `--detach`，所以数据库在前台运行，可以直接通过 `Ctrl+C` 停止。

### Q17：启动本地 Prisma 数据库后，终端里的提示分别是什么意思？

看到下面这行表示数据库已经启动成功：

```text
Your local Prisma Postgres server default is now running
```

`default` 是本地 Prisma Dev 服务名称，不是数据库表名或用户名。

终端随后会显示两个连接地址：

- `DATABASE_URL`：主数据库连接地址，端口是 `51214`。Next.js 和 Prisma Client 日常读写业务数据时使用它。
- `SHADOW_DATABASE_URL`：影子数据库连接地址，端口是 `51215`。Prisma 迁移用它比较表结构，页面接口不使用它，也不应该把业务数据写进去。

连接地址后面的参数是连接池设置：

- `sslmode=disable`：本机连接不启用 SSL；只适用于本地开发。
- `connection_limit=10`：最多建立 10 个数据库连接。
- `connect_timeout=0`：不设置连接超时限制。
- `max_idle_connection_lifetime=0`、`pool_timeout=0`、`socket_timeout=0`：关闭对应的生命周期或超时限制。

当前 `.env.development` 已经连接 `localhost:51214`，而 `pg` 默认连接池上限也是 10，因此不需要因为这段提示立即修改配置。

下面这行表示同一个 `DATABASE_URL` 也能给其他 PostgreSQL 工具使用：

```text
You can also use the DATABASE_URL with the pg or postgres.js JavaScript drivers
```

当前项目使用 `@prisma/adapter-pg` 和 `pg`，正属于它支持的方式。

`PRISMA_STREAM_URL` 的 `51216` 端口是 Prisma Streams 地址，用于接收数据库 WAL / 数据变更事件。当前生日抽奖功能没有使用 Prisma Streams，不需要把它写入 `.env.development`。

```text
Press q to quit
```

表示数据库正在前台运行。保持这个终端打开即可继续使用；按 `q` 或 `Ctrl+C` 会停止本地数据库。

底部的提示：

```text
ExperimentalWarning: SQLite is an experimental feature and might change at any time
```

来自 Prisma Dev 内部依赖的 Node SQLite 功能。Prisma Dev 使用它处理内部状态或 Streams 数据；它不是在说项目的业务数据库变成了 SQLite。当前主数据库仍然是端口 `51214` 上的本地 PostgreSQL。

虽然 Prisma 的终端日志给这一行加了 `[ERROR]` 前缀，但真正的消息类型是 `ExperimentalWarning`。只要顶部显示启动成功，并且 `51214` 端口正常监听，就可以忽略这个警告。它不会阻止 Next.js、Prisma Client 或迁移命令访问本地 PostgreSQL，也不建议为了隐藏它而关闭所有 Node 警告。

### Q18：为什么 `prisma migrate dev` 报 P3006，并提示影子数据库里的 `UserState` 已存在？

关键错误是：

```text
P3006
Migration failed to apply cleanly to the shadow database
ERROR: relation "UserState" already exists
```

`migrate dev` 会先在影子数据库中从第一条迁移开始重放全部 SQL，用来检查迁移历史能否干净构建当前 schema。如果 Prisma 没有拿到独立的 `SHADOW_DATABASE_URL`，本地 Prisma Dev 环境可能错误地在已经包含 `UserState` 的数据库上重放初始化迁移，于是 `CREATE TABLE "UserState"` 发生撞表。

本项目的正确配置是：

```env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
SHADOW_DATABASE_URL="postgres://postgres:postgres@localhost:51215/template1?sslmode=disable"
```

Prisma 7 还需要在 `prisma.config.ts` 中显式传入影子库地址：

```ts
datasource: {
  url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
},
```

端口职责不能混用：

```text
51214 -> 主数据库，保存 UserState 业务数据
51215 -> 影子数据库，只供 migrate dev 重放和比较迁移
```

配置完成后重新运行：

```bash
npm run db:migrate:dev
```

本次修复后，`20260713000000_unique_user_state_username` 已成功应用；两条迁移均为已完成状态，`UserState_username_key` 唯一索引存在，原有 `UserState` 数据仍保留。
