# Jenny Birthday 项目架构原理

这份文档解释项目为什么这样组织，以及一次页面请求如何穿过鉴权、状态机、服务端抽奖、数据库和奖励展示。

如果你还没有成功启动项目，请先阅读 [PROJECT_QUICKSTART.md](./PROJECT_QUICKSTART.md)。产品需求与视觉目标见 [requirementDocs.md](./requirementDocs.md)。

## 1. 架构总览

项目把职责分成四层：

```text
浏览器 UI
  └─ BirthdayExperience + 场景组件
       └─ modules 业务模块
            ├─ 鉴权与签名 Cookie
            ├─ 体验状态机
            └─ 奖励 Server Actions
                 └─ lib/db → Prisma → PostgreSQL UserState
```

- `app/page.tsx` 在服务端恢复授权和历史领取结果。
- `app/birthday-experience.tsx` 在浏览器中管理当前场景。
- `app/components` 负责每个场景的展示和局部交互。
- `modules/auth`、`modules/rewards` 和 `modules/experience` 按业务能力聚合逻辑和测试。
- `lib/db.ts` 保存跨模块共享的数据库基础设施。
- `prisma` 定义持久化模型和迁移历史。

## 2. Server Component 与 Client Component 边界

### 2.1 服务端入口

[app/page.tsx](./app/page.tsx) 是 async Server Component。每次请求都会：

1. 调用 `isAuthorized()` 校验签名 Cookie。
2. 已授权时调用 `getJennyStatus()` 读取历史领取结果。
3. 把 `initialAuthorized`、`initialClaim` 和可能的错误传给客户端总控。

页面声明了 `dynamic = "force-dynamic"`，因为授权 Cookie 和数据库状态都依赖当前请求，不能静态缓存成所有用户共享的页面。

### 2.2 客户端总控

[app/birthday-experience.tsx](./app/birthday-experience.tsx) 带有 `"use client"`，负责：

- 用 `useReducer` 驱动体验状态机。
- 根据场景渲染 Gate、初始化、POD、弹窗、解密或奖励。
- 保存静音偏好。
- 把组件事件转换为状态机事件。

它不直接访问数据库。任何需要服务端权限或持久化的操作都通过 Server Action 完成。

## 3. 体验状态机

纯状态机位于 [modules/experience/experience-state.ts](./modules/experience/experience-state.ts)。主要场景为：

```text
gate
  └─ ACTIVATION_SUCCEEDED → initialize 或 reward
initialize
  └─ INITIALIZATION_COMPLETE → pods
pods
  └─ POD_SELECTED → confirm
confirm
  ├─ DRAW_CANCELLED → pods
  └─ DRAW_CONFIRMED → decrypt
decrypt
  ├─ DRAW_SUCCEEDED → reward
  └─ DRAW_FAILED → pods
reward
```

状态机是纯函数，不操作 DOM、Cookie 或数据库，因此可以在 [modules/experience/experience-state.test.ts](./modules/experience/experience-state.test.ts) 中直接验证每个转移。

已有历史奖励的用户不会重新播放完整选择流程。服务端把领取快照传入后，初始状态会直接变为 `reward`。

## 4. Token 与签名 Cookie

### 4.1 首次激活

[app/components/gate.tsx](./app/components/gate.tsx) 收集 Access Token，并调用 [modules/auth/actions.ts](./modules/auth/actions.ts) 中的 `activateProject()`。

服务端读取：

- `JENNY_ACCESS_TOKEN`：预期的访问 Token
- `JENNY_SESSION_SECRET`：签名 Session 的密钥

真实值只存在于环境变量中，不进入客户端 bundle。

### 4.2 Token 比较

[modules/auth/auth.ts](./modules/auth/auth.ts) 先对候选值和预期值做 SHA-256 摘要，再使用 `timingSafeEqual` 比较。这样比较过程不会因字符串在哪个位置不同而明显改变耗时。

### 4.3 Session Cookie

Token 正确后，服务端创建包含版本号和到期时间的 payload，并使用 HMAC-SHA256 签名。Cookie：

- 名称为 `jenny_project_session`
- 有效期 30 天
- `HttpOnly`，客户端 JavaScript 不能读取
- `SameSite=Lax`
- 生产环境启用 `Secure`

后续请求通过 `verifySessionToken()` 检查签名和到期时间。修改 Cookie 内容、使用错误密钥或超过有效期都会失败。

### 4.4 服务端接口保护

[modules/rewards/actions.ts](./modules/rewards/actions.ts) 中的 `decryptPod()` 和 `getJennyStatus()` 都先调用 `assertAuthorized()`。Gate 只是用户界面，真正安全边界在服务端；绕过页面直接调用 Action 仍然需要有效 Cookie。

## 5. 一次性抽奖与并发保护

### 5.1 数据模型

[prisma/schema.prisma](./prisma/schema.prisma) 中的 `UserState` 保存：

- `username`：唯一用户标识
- `isClaimed`：是否已领取
- `claimedGift`：奖励代码
- `claimedAt`：领取时间
- `podNumber`：用户选择的 POD

`username` 有唯一约束，避免同一个 Jenny 出现多条互相冲突的状态。

### 5.2 抽奖步骤

`decryptPod(podNumber)` 的执行顺序是：

1. 检查签名 Cookie。
2. 校验 POD 必须是 1 到 5 的整数。
3. `upsert` 确保 Jenny 状态行存在。
4. 若已有有效领取结果，直接返回历史结果。
5. 使用 Node `crypto.randomInt` 选择候选奖励。
6. 使用带 `isClaimed: false` 条件的 `updateMany` 写入结果。

第 6 步是并发保护核心。即使两个请求几乎同时到达，只有第一个请求能把未领取状态更新为已领取；后一个请求的更新数量为 0，然后读取数据库中已经确定的赢家。

这比“先查询、再普通更新”更可靠，因为普通的读后写会在并发时让两个请求都以为自己是第一个。

### 5.3 前端重复请求保护

[modules/experience/single-flight.ts](./modules/experience/single-flight.ts) 合并相同 key 的进行中 Promise。[app/components/decrypt-sequence.tsx](./app/components/decrypt-sequence.tsx) 使用它避免 React 开发模式 Effect 重放造成重复 Server Action 请求。

前端保护改善体验，数据库条件更新才是最终一致性保障。

## 6. 数据库连接和环境边界

[lib/db.ts](./lib/db.ts) 创建 Prisma Client，并通过 `@prisma/adapter-pg` 连接 PostgreSQL。[prisma.config.ts](./prisma.config.ts) 为 Prisma CLI 提供主连接、直连和影子数据库配置。

本地开发主要读取 `.env.development`：

- 主数据库用于应用数据和本地迁移。
- 独立影子数据库供 `prisma migrate dev` 重放迁移。
- Token 和 Session Secret 只用于本地开发环境。

远程环境使用单独配置。不要为了方便把线上连接复制进 `.env.development` 后继续运行本地重置命令。

[scripts/reset-claim.mjs](./scripts/reset-claim.mjs) 会解析数据库主机，只允许回环地址后才建立连接。

完整数据库工作流见 [docs/sql-qa.md](./docs/sql-qa.md) 和 [docs/prisma-syntax-guide.md](./docs/prisma-syntax-guide.md)。

## 7. 场景组件职责

| 组件 | 职责 |
| --- | --- |
| [gate.tsx](./app/components/gate.tsx) | Token 输入、激活请求、历史结果恢复 |
| [initialization.tsx](./app/components/initialization.tsx) | 系统初始化过场 |
| [pod-matrix.tsx](./app/components/pod-matrix.tsx) | 五个 POD 的布局、选择和键盘语义 |
| [confirm-dialog.tsx](./app/components/confirm-dialog.tsx) | 不可逆操作确认、取消和焦点处理 |
| [decrypt-sequence.tsx](./app/components/decrypt-sequence.tsx) | 解密时间线和单航班抽奖请求 |
| [reward-reveal.tsx](./app/components/reward-reveal.tsx) | 全屏奖励图片、元数据和揭晓反馈 |
| [data-field.tsx](./app/components/data-field.tsx) | Canvas 数据场背景 |

每个组件通过 props 接收状态和回调，不直接决定整个流程跳转。场景切换由 `BirthdayExperience` 和 reducer 统一控制。

## 8. 动效职责划分

### GSAP

GSAP 负责有明确时间线的场景动画，例如：

- Gate 退出
- 初始化序列
- POD 入场
- 解密阶段
- 奖励揭晓

场景卸载时需要撤销 GSAP context，避免动画残留。

### Framer Motion

Framer Motion 负责局部组件交互，例如 POD、按钮和确认弹窗的出现、悬停或轻量状态变化。

### Canvas

Canvas 只负责背景数据场，不承载按钮、文字或业务状态。交互内容仍由真实 DOM 提供，保证可访问性和稳定布局。

三套系统不要同时控制同一个元素的同一个 transform。组件在使用 Motion 接管后，应释放 GSAP 对 transform 的控制。

## 9. 奖励、图片和反馈

[modules/rewards/rewards.ts](./modules/rewards/rewards.ts) 是奖励目录的单一来源，保存奖励代码、标题、描述和图片路径。数据库只存稳定的奖励代码，不存展示文案。

图片位于 [public/rewards](./public/rewards)：

- PNG 是原始资源。
- WebP 是页面使用的优化版本。
- `npm run assets:rewards` 调用 [scripts/optimize-rewards.mjs](./scripts/optimize-rewards.mjs) 重新生成 WebP。

[modules/experience/feedback.ts](./modules/experience/feedback.ts) 负责声音和震动提示。静音偏好保存在浏览器 `localStorage`；它不属于安全状态，也不需要写数据库。

## 10. 测试架构

项目使用 Vitest，测试与实现放在相邻目录：

- `modules/auth/auth.test.ts`：Token、签名和过期校验
- `modules/auth/actions.test.ts`：激活 Action
- `modules/rewards/rewards.test.ts`：奖励目录完整性
- `modules/rewards/actions.test.ts`：抽奖和并发结果
- `modules/experience/experience-state.test.ts`：状态机转移
- `modules/experience/single-flight.test.ts`：并发请求合并与失败重试
- `scripts/reset-claim.test.ts`：本地重置安全边界
- `next.config.test.ts`：Next 图片质量配置

纯逻辑尽量从 React 组件和数据库连接中分离，使大部分风险可以快速、确定地测试。浏览器测试仍用于验证焦点、弹窗、动画、响应式布局和控制台。

## 11. 如何安全扩展

### 增加一个奖励

1. 把原图加入 `public/rewards`。
2. 更新 `scripts/optimize-rewards.mjs` 的资源名称。
3. 运行 `npm run assets:rewards`。
4. 在 `modules/rewards/rewards.ts` 增加奖励代码和展示信息。
5. 更新 `modules/rewards/rewards.test.ts`。

数据库字段不需要变化，因为它保存的是字符串奖励代码。

### 增加一个场景

1. 在 `ExperienceState` 中增加场景类型。
2. 在 `ExperienceEvent` 中增加进入或离开事件。
3. 先为 reducer 增加状态转移测试。
4. 新建职责单一的场景组件。
5. 在 `BirthdayExperience` 中接入渲染和回调。

不要把跨场景跳转逻辑散落在多个组件中。

### 支持多个用户

当前领域常量以 Jenny 为唯一用户。扩展为多用户不是简单增加前端输入框，需要同时重新设计：

- 用户身份来源
- Session payload 中的用户标识
- Server Action 的用户解析
- `UserState.username` 的创建和查询方式
- 管理和重置权限

不要接受客户端直接传入的任意用户名并据此读写奖励，这会破坏服务端授权边界。

### 修改数据库字段

1. 修改 `prisma/schema.prisma`。
2. 更新依赖该字段的领域类型和 Action。
3. 增加或更新测试。
4. 使用 `npm run db:migrate:dev` 生成并验证迁移。
5. 上线时只部署已经审查过的迁移。

## 12. 设计原则速记

- UI 可以隐藏入口，但服务端必须独立鉴权。
- 前端可以减少重复请求，但数据库必须解决并发一致性。
- 状态机负责流程，场景组件负责展示。
- 数据库存稳定代码，展示层映射标题、描述和图片。
- 本地和远程数据库使用独立环境配置。
- 动效系统各自拥有明确的元素和属性。
- 一次性领取测试只重置领取字段，不删库。

继续查阅：

- [PROJECT_QUICKSTART.md](./PROJECT_QUICKSTART.md)
- [requirementDocs.md](./requirementDocs.md)
- [docs/project-qa.md](./docs/project-qa.md)
- [docs/sql-qa.md](./docs/sql-qa.md)
- [docs/prisma-syntax-guide.md](./docs/prisma-syntax-guide.md)
