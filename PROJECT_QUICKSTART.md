# Jenny Birthday 项目快速上手

这份文档面向第一次打开项目的开发者，目标是让你在不了解全部实现细节的情况下，先正确启动项目、找到关键代码并完成常见修改。

如果你已经能运行项目，想理解鉴权、状态机、原子抽奖和动效分工，请继续阅读 [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md)。

## 1. 这个项目是什么

这是一个为 Jenny 制作的一次性生日礼物抽奖体验。用户需要先输入 Access Token，通过后从 5 个 POD 中选择一个，确认后由服务端随机抽取奖励。结果写入 PostgreSQL，同一用户不能重复抽取。

主要技术：

- Next.js 16 App Router
- React 19 + TypeScript
- Prisma 7 + PostgreSQL
- GSAP + Framer Motion
- Vitest

## 2. 开始前需要什么

- macOS 或其他可运行 Node.js 和 PostgreSQL 的环境
- NVM；项目 Node 版本记录在 [.nvmrc](./.nvmrc)
- 已安装项目依赖：`npm install`
- 本地环境配置文件 `.env.development`

不要把 `.env` 或 `.env.development` 中的真实 Token、数据库地址和 Session Secret 提交到 Git。

## 3. 第一次启动

项目使用两个长时间运行的进程。建议在 Cursor 中打开两个终端，不要把它们挤在同一个终端里。

### 3.1 安装依赖

```bash
nvm use
npm install
```

### 3.2 启动本地 Prisma 数据库

终端 A：

```bash
npm run db:start:local
```

保持这个终端运行。默认主数据库端口是 `51214`，影子数据库端口是 `51215`。

### 3.3 应用数据库迁移

终端 B：

```bash
npm run db:migrate:dev
```

迁移文件位于 [prisma/migrations](./prisma/migrations)，数据模型位于 [prisma/schema.prisma](./prisma/schema.prisma)。

### 3.4 启动网页

仍在终端 B：

```bash
npm run dev
```

浏览器访问 [http://localhost:3000](http://localhost:3000)。

首次访问需要输入 `.env.development` 中配置的 `JENNY_ACCESS_TOKEN`。成功后浏览器会保存一个有效期 30 天的签名 Cookie，期间刷新页面通常不需要再次输入。

## 4. 手动重复测试抽奖

抽奖设计为一次性操作。测试完成后，不需要删库，只需运行：

```bash
npm run db:reset-claim
```

该命令只清空 Jenny 的领取字段，不删除用户记录、表或迁移。它只允许连接 `localhost`、`127.0.0.1` 或 `::1`，不会对远程数据库执行重置。

重置后刷新页面即可重新选择 POD。这个命令不会清除浏览器的授权 Cookie。

## 5. 目录快速地图

```text
jenny-birthday/
├── app/
│   ├── components/              # Gate、POD、确认、解密、奖励等场景组件
│   ├── birthday-experience.tsx  # 客户端体验总控和状态机接线
│   ├── birthday-experience.module.css
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # 服务端页面入口
├── modules/
│   ├── auth/                    # Token、签名 Cookie 和激活操作
│   ├── rewards/                 # 奖励目录、查询和一次性抽奖
│   └── experience/              # 状态机、反馈和重复请求控制
├── lib/
│   └── db.ts                    # 共享 Prisma 客户端
├── prisma/
│   ├── migrations/              # 数据库迁移历史
│   └── schema.prisma            # UserState 数据模型
├── public/rewards/              # 奖励 PNG/WebP 图片
├── scripts/                     # Node、资源优化和测试重置脚本
├── docs/                        # Prisma、SQL、项目问答和设计资料
├── requirementDocs.md           # 产品需求和体验设计
├── next.config.ts
├── prisma.config.ts
├── vitest.config.ts
└── package.json                 # 依赖和可执行命令
```

同目录的 `*.test.ts` 是对应模块的测试。`.next`、`node_modules` 和生成的 Prisma Client 不属于手写业务代码。

## 6. 常见修改应该去哪里

| 需求 | 主要文件 |
| --- | --- |
| 修改登录页文字或输入交互 | [app/components/gate.tsx](./app/components/gate.tsx) |
| 修改 Token 和 Cookie 规则 | [modules/auth/actions.ts](./modules/auth/actions.ts)、[modules/auth/auth.ts](./modules/auth/auth.ts) |
| 修改 POD 布局和选择交互 | [app/components/pod-matrix.tsx](./app/components/pod-matrix.tsx) |
| 修改确认弹窗 | [app/components/confirm-dialog.tsx](./app/components/confirm-dialog.tsx) |
| 修改解密过程 | [app/components/decrypt-sequence.tsx](./app/components/decrypt-sequence.tsx) |
| 修改奖励页 | [app/components/reward-reveal.tsx](./app/components/reward-reveal.tsx) |
| 增删奖励 | [modules/rewards/rewards.ts](./modules/rewards/rewards.ts)、[public/rewards](./public/rewards) |
| 修改一次性抽奖规则 | [modules/rewards/actions.ts](./modules/rewards/actions.ts) |
| 修改页面流转 | [modules/experience/experience-state.ts](./modules/experience/experience-state.ts) |
| 修改全局视觉和响应式布局 | [app/birthday-experience.module.css](./app/birthday-experience.module.css)、[app/globals.css](./app/globals.css) |
| 修改数据库字段 | [prisma/schema.prisma](./prisma/schema.prisma) 并生成迁移 |

## 7. 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 Next.js 开发服务 |
| `npm run build` | 生产构建 |
| `npm test` | 运行全部 Vitest 测试 |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run lint` | ESLint 检查 |
| `npm run db:start:local` | 启动本地 Prisma PostgreSQL |
| `npm run db:migrate:dev` | 在本地开发库生成或应用迁移 |
| `npm run db:migrate:deploy` | 部署已有迁移 |
| `npm run db:studio` | 打开本地 Prisma Studio |
| `npm run db:reset-claim` | 重置本地 Jenny 抽奖状态 |
| `npm run assets:rewards` | 把奖励 PNG 优化为 WebP |

`db:push:local` 适合早期快速同步 schema；当前已有正式迁移时，优先使用 `db:migrate:dev`。详细区别见 [docs/sql-qa.md](./docs/sql-qa.md)。

## 8. 修改后的基本检查

一般代码修改至少执行：

```bash
npm test
npm run typecheck
npm run lint
```

涉及 Next.js 页面边界、配置、资源或部署时，再执行：

```bash
npm run build
```

涉及视觉和交互时，还需要在浏览器中检查桌面、平板和手机尺寸，并检查控制台。

## 9. 常见问题

### 页面总是直接进入奖励页

数据库里已经存在领取结果。运行 `npm run db:reset-claim`，然后刷新。

### 重置后仍不显示 Token 输入页

这是正常的。重置命令只处理抽奖状态，不处理 30 天授权 Cookie。使用无痕窗口或清除站点 Cookie 才会重新进入 Gate。

### Prisma 报影子数据库或迁移错误

先确认 `npm run db:start:local` 仍在运行，并检查 `.env.development` 中主数据库与影子数据库是否使用不同端口。参考 [docs/sql-qa.md](./docs/sql-qa.md)。

### 不知道某段 Prisma 语法的含义

阅读 [docs/prisma-syntax-guide.md](./docs/prisma-syntax-guide.md)。

## 10. 下一步阅读

- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md)：完整实现原理
- [requirementDocs.md](./requirementDocs.md)：产品需求、视觉和用户流程
- [docs/project-qa.md](./docs/project-qa.md)：项目、Supabase 和开发工作流问答
- [docs/sql-qa.md](./docs/sql-qa.md)：数据库和迁移问答
- [docs/prisma-syntax-guide.md](./docs/prisma-syntax-guide.md)：Prisma 入门
