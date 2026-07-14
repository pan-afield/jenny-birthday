# Project Q&A

> 这个文档用于记录项目工程工作流、部署流程、环境文件约定、架构取舍、功能范围等问题。
>
> 数据库、SQL、Prisma、Supabase 连接串、表结构、数据迁移等问题，从现在开始记录到 [`sql-qa.md`](./sql-qa.md)。

## 2026-07-09：Supabase、本地数据库与上线工作流

### Q1：这个项目如果要上线，是必须接入 Supabase 吗？

不必须是 Supabase，但必须有一个线上持久化数据库。

这个生日盲盒项目有一个核心需求：用户只能抽一次，结果需要永久锁定。这个状态不能只存在浏览器里，也不能只存在本机临时数据库里。上线后需要一个线上数据库保存：

- 是否已经抽取过：`isClaimed`
- 抽中的礼物：`claimedGift`
- 抽取时间：`claimedAt`
- 点击的盲盒编号：`podNumber`

可选线上数据库包括：

- Supabase PostgreSQL
- Neon PostgreSQL
- Prisma Postgres
- Vercel Postgres
- 其他托管 PostgreSQL

当前项目已经使用 Prisma + PostgreSQL，所以 Supabase 是合适选择，但不是唯一选择。

### Q2：如何使用 Supabase 连接到这个项目？

当前项目已经安装了 Prisma 7、`@prisma/adapter-pg` 和 `pg`，因此连接 Supabase 的核心就是把对应环境的 `DATABASE_URL` 换成 Supabase 提供的 PostgreSQL 连接串。

推荐步骤：

1. 在 Supabase 创建一个项目。
2. 进入 Supabase 项目的数据库连接页面。
3. 复制 PostgreSQL connection string。
4. 本地开发如果想直接连 Supabase，就把本地 `.env` 里的 `DATABASE_URL` 改成 Supabase 连接串。
5. 执行数据库同步或迁移：

```bash
npx prisma db push
```

早期开发阶段可以用 `db push` 快速同步 schema。正式上线前，更推荐改用 Prisma migration 工作流：

```bash
npx prisma migrate dev
npx prisma migrate deploy
```

6. 在 Vercel 或其他部署平台的环境变量里配置同一个线上数据库的 `DATABASE_URL`。
7. 部署后，线上 Server Action 会通过部署平台的 `DATABASE_URL` 连接 Supabase。

注意：不要把 Supabase 的真实密码或连接串提交到 Git。`.env` 应该只保存在本地，线上环境变量放在部署平台后台。

### Q3：如果项目连接到了 Supabase，本地开发时操作的是本地数据库还是线上数据库？

取决于本地运行时加载的 `DATABASE_URL`。

不是“项目接入 Supabase 后，本地就自动用 Supabase”。Next.js、Prisma 和 Server Action 最终都会读取当前进程环境变量里的 `DATABASE_URL`。

如果本地 `.env` 是本地数据库：

```env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

那么本地 `npm run dev` 点击按钮时，操作的是本地数据库。

如果本地 `.env` 是 Supabase：

```env
DATABASE_URL="postgresql://..."
```

那么本地 `npm run dev` 点击按钮时，操作的就是 Supabase 线上数据库。

所以本地开发是否影响线上数据，完全取决于 `.env` 指向哪里。

### Q4：推荐的开发与上线工作流是什么？

推荐使用“本地库开发，线上库部署”的工作流。

本地开发：

1. 本地 `.env` 指向本地 Prisma dev PostgreSQL。
2. 本地运行：

```bash
npm run dev
```

3. 修改 `prisma/schema.prisma` 后，本地同步：

```bash
npx prisma db push
```

4. 测试抽奖逻辑、页面状态、重复点击、防重入。

上线准备：

1. 创建 Supabase 项目。
2. 将 schema 同步到 Supabase。
3. 在 Vercel 项目环境变量中配置 Supabase 的 `DATABASE_URL`。
4. 部署项目。
5. 线上只操作 Supabase 数据库。

更稳妥的正式上线流程：

1. 本地开发阶段使用本地数据库。
2. schema 稳定后使用 Prisma migration 生成迁移文件。
3. 将迁移应用到 Supabase。
4. Vercel 线上环境只使用 Supabase `DATABASE_URL`。
5. 上线前清空或初始化线上 `UserState`，确保 Jenny 看到的是未抽取状态。

### Q5：什么时候应该让本地也直接连 Supabase？

只有在需要验证真实线上数据库行为时才建议这么做，例如：

- 检查 Supabase 连接串是否正确。
- 检查 Vercel 与 Supabase 的连接方式。
- 验证线上数据库权限、表结构、连接池配置。
- 上线前做一次最终 smoke test。

平时不建议本地开发直接操作生产 Supabase，因为这个项目的抽奖状态是一次性的。如果本地误点一次，线上数据库可能就被锁定了。

### Q6：当前项目现在是什么状态？

当前本地开发环境已经切到本地 Prisma dev PostgreSQL：

- 本地 Next 地址：`http://localhost:3000`
- 本地数据库：Prisma dev PostgreSQL
- 本地数据库已同步 `UserState` 表
- 当前本地点击模拟按钮，会写入本地数据库

这意味着：现在你在本机浏览器里点按钮，不会影响未来 Supabase 上的线上数据。

## 2026-07-09：Supabase Connect 里几个包的区别

### Q7：`@supabase/supabase-js`、`@supabase/ssr`、`@supabase/server` 分别有什么用？

这几个包都和 Supabase 有关，但解决的问题不一样。

#### `@supabase/supabase-js`

这是 Supabase 的 JavaScript SDK，也是最基础的客户端库。

它主要用于通过 Supabase API 操作：

- Database 自动生成的 Data API
- Auth
- Storage
- Realtime
- Edge Functions

典型用法：

```ts
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
```

如果项目不用 Prisma，而是直接用 Supabase API 查询表，就会经常用到它。

当前项目的生日抽奖核心逻辑已经使用 Prisma 直接连接 PostgreSQL，所以仅为了写入 `UserState` 表，不需要 `@supabase/supabase-js`。

#### `@supabase/ssr`

这是给 Next.js、SvelteKit、Astro、Remix 等 SSR 框架使用的 Supabase 辅助包。

它的核心作用是：在服务端和浏览器之间正确处理 Supabase Auth session，尤其是通过 cookies 保存和刷新登录状态。

在 Next.js App Router 里，通常会拆成两个工具文件：

```text
lib/supabase/client.ts
lib/supabase/server.ts
```

一个用于 Client Components，一个用于 Server Components / Server Actions / Route Handlers。

如果这个生日项目后续要做这些功能，就应该考虑 `@supabase/ssr`：

- Jenny 登录后才能访问
- 用 Supabase Auth 做身份校验
- 页面里需要知道当前登录用户
- 需要在 Server Component 和 Client Component 之间共享登录状态

当前项目只是一个单人专属生日页，而且已有 Access Token 方案，所以暂时不需要 `@supabase/ssr`。

#### `@supabase/server`

这是 Supabase 较新的服务端工具包，偏向 Edge Functions、Workers、Hono、Bun、Deno 这类标准 `fetch` 服务端运行时。

它主要用于：

- 服务端请求鉴权
- 根据请求上下文创建 Supabase client
- 处理 CORS
- 给 Edge Function / Worker handler 包一层 `withSupabase`

典型场景类似：

```ts
import { withSupabase } from "@supabase/server";
```

它和 `@supabase/ssr` 不是同一个定位：

- `@supabase/ssr`：更适合 Next.js 这种 SSR Web App，重点是 cookie-based Auth。
- `@supabase/server`：更适合 Edge Functions / Workers / 后端接口，重点是 header-based auth 和服务端 handler 包装。

当前项目是 Next.js App Router + Server Action + Prisma，不需要 `@supabase/server`。

### Q8：那当前项目连接 Supabase 应该装哪些包？

如果只是把 Supabase 当作 PostgreSQL 数据库，让 Prisma 存储抽奖结果：

```text
不需要安装 @supabase/supabase-js
不需要安装 @supabase/ssr
不需要安装 @supabase/server
```

当前项目只需要：

- `prisma`
- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`

然后配置：

```env
DATABASE_URL="Supabase PostgreSQL connection string"
```

Prisma 会直接连 Supabase 的 Postgres，不经过 Supabase JS SDK。

如果后续要加 Supabase Auth / Storage / Realtime，再按功能安装：

- 要直接调用 Supabase API：安装 `@supabase/supabase-js`
- 要在 Next.js 里做登录态和 SSR Auth：安装 `@supabase/supabase-js` + `@supabase/ssr`
- 要写 Supabase Edge Functions 或 Worker 风格服务端：考虑 `@supabase/server`

### Q9：为什么 Supabase Connect 页面会展示这些包？

Supabase Connect 页面会根据常见接入方式给出不同代码片段。它不一定意味着当前项目都必须安装。

Connect 里的包通常覆盖几类使用方式：

- 前端 / Next.js 直接调用 Supabase API
- Next.js SSR Auth
- Edge Functions / Server runtime
- 数据库直连

当前项目最匹配的是“数据库直连 + Prisma”，不是“Supabase JS Client 查询表”。所以现阶段不要为了 Connect 页面里出现这些包就全部安装。

## 2026-07-09：是否可以直连线上数据库开发

### Q10：我想本地开发时直接连接 Supabase 线上数据库，这个工作流可以吗？

可以，但要分清“线上开发库”和“最终生产库”。

技术上，本地 Next.js dev server 可以直接连接 Supabase。只要本地 `.env` 里的 `DATABASE_URL` 指向 Supabase PostgreSQL，本地点击页面、调用 Server Action、执行 Prisma 查询时，操作的就是 Supabase 数据库。

但是这个生日盲盒项目有一个特殊风险：抽奖状态是一次性的。只要写入了 `isClaimed = true` 和 `claimedGift`，结果就会被锁定。因此如果本地开发直接连最终生产库，误点一次就可能把正式数据提前写死。

推荐分三种环境：

1. 本地临时库：日常开发和随便点击测试。
2. Supabase Dev / Staging 库：模拟线上环境，验证真实远程连接。
3. Supabase Production 库：正式上线给 Jenny 使用，尽量只在上线后写入真实抽奖结果。

如果只想简单一点，也至少建议准备两个 Supabase 项目：

- `jenny-birthday-dev`
- `jenny-birthday-prod`

本地 `.env` 可以指向 dev 项目。Vercel Production 环境变量指向 prod 项目。

### Q11：直连 Supabase 开发时，推荐工作流是什么？

推荐流程：

1. 在 Supabase 创建一个开发项目，例如 `jenny-birthday-dev`。
2. 复制开发项目的 PostgreSQL connection string。
3. 本地 `.env` 写入开发项目连接串：

```env
DATABASE_URL="postgresql://..."
```

4. 推送 Prisma schema 到这个开发库：

```bash
npx prisma db push
```

5. 本地运行：

```bash
npm run dev
```

6. 此时本地浏览器里的点击会写入 Supabase dev 库。
7. 确认功能稳定后，再把同样的 schema 应用到 Supabase prod 库。
8. Vercel Production 只配置 prod 库的 `DATABASE_URL`。

正式上线前，如果需要清空 dev 库测试数据，可以在 Supabase SQL Editor 中清理 `UserState`，或者后续做一个受保护的 reset 脚本。

### Q12：截图里的 Supabase Connect 步骤和当前项目有什么关系？

截图里的 Connect 页面提示：

1. Install packages
2. Add files

这套流程主要是给 Supabase JS SDK / SSR Auth 准备的，常见会安装：

- `@supabase/supabase-js`
- `@supabase/ssr`

并生成 Supabase client helper、server helper、middleware 等文件。

如果项目要做 Supabase Auth 登录态，这些文件很有用。

但当前生日盲盒项目使用的是：

- Next.js Server Action
- Prisma
- PostgreSQL connection string

所以当前只需要把 Supabase 当作 PostgreSQL 数据库直连，不需要按截图安装 Supabase JS SDK 或添加 SSR middleware。

也就是说：

- 只保存抽奖结果：继续用 Prisma + `DATABASE_URL`
- 要做 Supabase Auth / Storage / Realtime：再按 Connect 页面安装 Supabase SDK 和 SSR helper

### Q13：如果本地 `.env` 直连 Supabase，会不会影响线上？

会影响它指向的那个 Supabase 数据库。

如果本地 `.env` 指向 Supabase dev 项目，只会影响 dev 数据库。

如果本地 `.env` 指向 Supabase prod 项目，就会影响正式数据库。

所以最关键的保护措施是：不要让本地日常开发 `.env` 指向 production 数据库。

### Q14：`postgresql://postgres:[YOUR-PASSWORD]@db...supabase.co:5432/postgres` 这个连接串对吗？

这个格式是 Supabase PostgreSQL direct connection string，结构是合理的：

```text
postgresql://postgres:[YOUR-PASSWORD]@db.<project-ref>.supabase.co:5432/postgres
```

含义：

- `postgresql://`：PostgreSQL 协议。
- `postgres`：数据库用户名。
- `[YOUR-PASSWORD]`：占位符，必须替换成 Supabase 数据库密码。
- `db.<project-ref>.supabase.co`：Supabase 项目的数据库 host。
- `5432`：PostgreSQL 默认端口。
- `postgres`：默认数据库名。

当前检查结果：

- host：`db.cejwfbghfylvwnqvukzd.supabase.co`
- port：`5432`
- 本机网络可达：是

但网络可达不等于认证成功。只有替换正确密码后，才能验证数据库账号是否能登录。

### Q15：`[YOUR-PASSWORD]` 是否要换成我的密码？

要，必须替换。

例如：

```env
DATABASE_URL="postgresql://postgres:真实密码@db.cejwfbghfylvwnqvukzd.supabase.co:5432/postgres"
```

注意：不要把真实密码提交到 Git，也不要随便贴到聊天或文档里。

如果密码里包含特殊字符，例如：

- `@`
- `#`
- `/`
- `:`
- `?`
- `&`
- `%`

需要先做 URL encode，否则连接串会被解析坏。

可以用 Node 本地生成编码后的密码：

```bash
node -e "console.log(encodeURIComponent('你的真实密码'))"
```

然后把输出结果放进连接串。

### Q16：如何安全测试 Supabase 连接是否成功？

推荐不要把密码发到聊天里。更安全的方式是：

1. 在本地 `.env` 临时填入 Supabase 连接串。
2. 保存文件。
3. 运行连接测试：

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

如果输出：

```text
SUPABASE_CONNECTION=ok
```

说明连接成功。

如果连接成功后要把 Prisma schema 推到 Supabase：

```bash
npx prisma db push
```

注意：如果这个 Supabase 是生产库，执行 `db push` 和页面点击都会影响线上数据库。

### Q17：当前项目如何区分本地开发数据库和线上数据库？

当前项目采用 Next.js 标准的开发环境文件：

```text
.env.development  -> 本地开发数据库
.env              -> 线上 / Supabase 数据库连接模板
```

`npm run dev` 使用标准 Next.js 开发命令：

```json
"dev": "next dev"
```

因此本地开发运行：

```bash
npm run dev
```

Next.js 会在开发模式自动读取 `.env.development`，并使用其中的本地 Prisma dev PostgreSQL：

```env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

`.env` 现在用于线上 / Supabase：

```env
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.cejwfbghfylvwnqvukzd.supabase.co:5432/postgres"
```

上线或测试 Supabase 前，必须把 `[YOUR-PASSWORD]` 替换成真实数据库密码。如果密码里有特殊字符，需要 URL encode。

注意：`.env*` 已经被 `.gitignore` 忽略，这两个文件不会被提交到 Git。部署到 Vercel 时，需要在 Vercel 后台单独配置生产环境的 `DATABASE_URL`。

### Q18：`.env.dev` 这个文件名标准吗？是不是应该叫 `.env.development`？

`.env.dev` 可以用，但它不是 Next.js 默认约定里的标准文件名。当前项目已经改成标准的 `.env.development`。

Next.js 更标准的开发环境文件名是：

```text
.env.development
```

注意拼写是 `development`，不是 `devlopement`。

推荐命名：

```text
.env.development  -> 本地开发环境
.env.production   -> 生产环境本地构建时使用，可选
.env.local        -> 只在本机使用的私密覆盖配置
.env              -> 所有环境都会读取的基础配置
```

当前项目已经采用这个方式，`npm run dev` 是：

```json
"dev": "next dev"
```

这样 Next.js 会在开发模式自动读取 `.env.development`。如果以后看到 `.env.dev`，可以理解为自定义约定；本项目不再使用它。

### Q19：运行 `next dev` 后访问接口，调用的是线上开发库还是本地数据库？

按当前项目配置，调用的是本地数据库。

实际调用链如下：

```text
npm run dev
  -> next dev（NODE_ENV=development）
  -> Next.js 加载 .env.development
  -> lib/db.ts 读取 DATABASE_URL
  -> Server Action 使用 Prisma 查询数据库
  -> localhost:51214 的本地 PostgreSQL
```

当前 `.env.development` 的 `DATABASE_URL` 指向 `localhost:51214`，而 `app/actions/birthdays.ts` 里的抽奖接口通过 `lib/db.ts` 创建的 Prisma Client 访问数据库，因此本地点击抽奖会读写本地库。

`.env` 虽然也会被读取，但同名变量存在于 `.env.development` 时，development 专用文件的值优先。当前没有 `.env.local` 或 `.env.development.local`；如果以后新增它们，或者在终端进程里提前设置了 `DATABASE_URL`，这些更高优先级的值可能改变最终连接目标。

这里要区分两个变量：

- `DATABASE_URL`：应用运行时查询使用。`lib/db.ts` 明确读取它。
- `DIRECT_URL`：Prisma CLI 使用。`prisma.config.ts` 在执行迁移、`db push`、Studio 等命令时优先读取它；页面接口不会读取它。

因此，`DIRECT_URL` 指向 Supabase 并不代表 `next dev` 的接口会访问 Supabase。接口是否访问线上库，关键看 Next.js 进程最终拿到的 `DATABASE_URL`。

如果本地 PostgreSQL 没有启动，请求会直接报数据库连接失败，不会自动切换到 Supabase。修改任意 `.env*` 文件后，应重启 `npm run dev`，让 Next.js 重新加载环境变量。

部署到 Vercel 后，线上应用使用 Vercel 项目设置中配置的 `DATABASE_URL`。本机 `.env` 已被 Git 忽略，不会自动上传到部署环境。

### Q20：没有在 Cursor 里启动“本地服务器”，为什么 Next 页面仍然可以调用接口？

因为这里实际上有两个不同的本地进程：

```text
浏览器
  -> Next.js 开发服务器（localhost:3000）
     -> Server Action / 接口代码
        -> Prisma 本地数据库（localhost:51214）
```

首先，`next dev` 不只是前端页面服务器。它同时运行 Next.js 的服务端代码，所以 `app/actions/birthdays.ts` 中的 Server Action 不需要再启动一个 Express 或其他独立接口服务器。

其次，本项目的本地 Prisma 数据库之前使用 detached 模式启动。detached 表示数据库作为后台守护进程继续运行，即使原来的终端不再显示启动命令，甚至关闭了那个终端，它也可能继续监听 `51214` 端口。

本次检查时，本机的实际状态是：

- `3000` 端口有 `next dev` 进程监听，它由 Cursor 的集成终端进程启动。
- `51214` 端口有 Prisma 本地 PostgreSQL 监听，它是独立的后台守护进程。

所以当前能正常抽奖不是因为系统偷偷切换到了 Supabase，而是因为 Next.js 和本地数据库两个进程都仍在运行。Cursor 终端面板没有显示某条命令，不等于对应进程已经停止；它可能在另一个终端标签、npm 任务终端或 detached 后台进程中。

可以用下面的只读命令检查端口，而不会启动或停止服务：

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
lsof -nP -iTCP:51214 -sTCP:LISTEN
```

如果 Next.js 停止，浏览器将无法正常访问 `localhost:3000`。如果只有数据库停止，页面本身仍可能打开，但点击需要读写数据库的按钮时会报数据库连接失败。

### Q21：完整生日项目现在采用什么工程工作流？

当前实现由三层组成：

```text
Next.js Server Component
  -> 校验签名 HTTP-only Cookie
  -> 读取持久化抽奖状态

Client Experience State Machine
  -> Gate / Initialize / Pods / Confirm / Decrypt / Reward
  -> GSAP 场景动效 + Framer Motion 局部交互

Server Actions + Prisma
  -> 服务端 Token 激活
  -> 加密安全随机抽奖
  -> 条件原子更新并永久返回同一结果
```

本地开发时先在 Cursor 的两个终端分别运行：

```bash
npm run db:start:local
npm run dev
```

常用检查命令：

```bash
npm test
npm run typecheck
npm run lint
npm run db:studio
```

修改 `prisma/schema.prisma` 后，正式结构变化应创建迁移：

```bash
npm run db:migrate:dev -- --name describe_your_change
```

`db:migrate:dev` 已固定读取 `.env.development`，用于本地数据库。部署环境使用：

```bash
npm run db:migrate:deploy
```

部署时需要在平台环境变量中单独配置 `DATABASE_URL`、`DIRECT_URL`、`JENNY_ACCESS_TOKEN` 和 `JENNY_SESSION_SECRET`，不要把真实值写入仓库。

抽奖结果没有网页重置按钮。测试重置通过 `npm run db:studio` 手动删除 `UserState` 行，然后重新访问并抽取。

如果 Prisma Dev 长时间运行后出现 `P1017`、`unexpected message from server` 或 `prepared statement already exists`，先在 Cursor 的数据库终端按 `Ctrl+C`，再重新执行 `npm run db:start:local`，然后重试本地迁移。不要因此改用线上数据库做故障排查。

## 参考链接

- [Supabase Database connection strings](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Prisma with Supabase](https://www.prisma.io/docs/orm/overview/databases/supabase)
- [Prisma migrations](https://www.prisma.io/docs/orm/prisma-migrate)
