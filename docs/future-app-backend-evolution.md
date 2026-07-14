# 未来 App 接入与后端演进指南

## 1. 文档目的

当前项目是一个完整的 Next.js 全栈应用。未来可能增加 App 客户端，因此需要提前记录后端能力如何复用，以及在什么条件下才值得引入 NestJS。

这是一份未来架构决策指南，不代表当前项目需要立即拆分服务，也不决定 App 使用 React Native、Flutter 或原生开发。

核心结论：

> 增加 App 不等于必须引入 NestJS。优先让 Next.js 通过标准 HTTP 接口复用现有业务模块；只有后端产生独立运行和治理需求时，才渐进引入 NestJS。

当前项目结构见 [项目架构原理](../PROJECT_ARCHITECTURE.md)，启动和开发方式见 [项目快速上手](../PROJECT_QUICKSTART.md)。

## 2. 当前架构基线

当前运行链路：

```text
浏览器
  → Next.js Server Component / Server Action
  → modules 业务模块
  → lib/db.ts
  → Prisma
  → PostgreSQL
```

主要模块：

- [modules/auth](../modules/auth)：访问 Token、签名 Cookie 和激活操作。
- [modules/rewards](../modules/rewards)：奖励目录、状态查询和原子抽奖。
- [modules/experience](../modules/experience)：页面状态机、反馈和重复请求控制。
- [lib/db.ts](../lib/db.ts)：共享 Prisma Client 和数据库连接。

该结构已经把业务能力从页面组件中分离。未来无论增加 Route Handler 还是迁移到 NestJS，都可以复用这些边界，而不必重新梳理全部页面代码。

## 3. App 接入的首选方案

### 3.1 先继续使用 Next.js 作为后端

App 不能直接调用 Next.js Server Action。Server Action 是 Next.js 页面和服务端之间的内部通信机制，不应当作为跨客户端公共协议。

首选做法是在 Next.js 中增加 Route Handler：

```text
Web 浏览器
  → Server Action ─┐
                   ├→ modules/rewards → Prisma → PostgreSQL
App
  → /api/v1/* ─────┘
```

例如未来可以增加：

```text
app/api/v1/auth/login/route.ts
app/api/v1/rewards/status/route.ts
app/api/v1/rewards/claim/route.ts
```

Route Handler 只负责：

- 解析 HTTP 请求。
- 校验身份和输入。
- 调用现有业务模块。
- 把领域结果转换为稳定的 JSON 响应。

抽奖规则、并发保护和数据库操作仍然保留在 `modules/rewards`，不能在 Route Handler 中复制一份。

### 3.2 这种方案适用的条件

满足以下情况时，继续使用 Next.js 通常更简单：

- 只有 Web 和一个 App 客户端。
- API 数量和业务复杂度有限。
- Web 与 App 由同一个团队维护。
- 后端不需要独立扩容或独立发布。
- 没有大量长时间运行的任务。
- 没有大规模 WebSocket 或消息消费需求。
- Next.js 的部署环境支持所需的请求时长和运行能力。

这种方案仍然是全栈架构，不需要为了提供 HTTP API 就引入第二个后端框架。

## 4. 何时认真评估 NestJS

代码文件变多、项目用户增加或出现 App，本身都不是充分理由。出现下面一种或多种需求时，NestJS 才可能带来明显收益。

### 4.1 多客户端和对外 API 治理

系统同时服务：

- Next.js Web。
- App。
- 管理后台。
- 小程序。
- 合作方或公开 API。

并且需要统一处理 API 版本、Swagger、限流、调用方鉴权、错误码和审计日志。

### 4.2 后端需要独立部署和扩容

API、WebSocket 或后台任务的负载与页面流量完全不同，需要单独增加实例、发布、回滚或设置资源限制。

### 4.3 复杂后台任务

系统出现大量：

- 队列消费。
- 定时任务。
- 失败重试。
- 邮件或推送通知。
- 第三方数据同步。
- 长时间运行的处理任务。

这些能力更适合常驻后端进程和独立 Worker，而不是依附于网页请求生命周期。

### 4.4 大规模实时连接

需要管理大量 WebSocket 连接、房间、订阅、在线状态、消息广播和断线恢复，并要求独立扩容实时服务。

### 4.5 独立后端团队

后端由独立团队负责，并且需要统一的模块、依赖注入、守卫、拦截器、异常处理和发布规范。

### 4.6 后端成为独立产品能力

奖励、账户或订单能力不仅服务当前页面，还需要作为稳定平台供其他系统长期调用。

## 5. 两种目标架构对比

### 5.1 保持 Next.js 全栈

```text
Web ──Server Action──┐
                    ├→ Next.js modules → Prisma → PostgreSQL
App ──HTTP API───────┘
```

优点：

- 一个代码库和部署单元。
- 直接复用现有模块。
- 鉴权、类型和日志更容易统一。
- 开发和运维成本较低。

限制：

- Web 与 API 无法独立扩容和发布。
- 长期任务和实时服务受到部署环境限制。
- 客户端和团队继续增加后，API 治理压力会上升。

### 5.2 引入 NestJS

```text
Web ─┐
App ─┼→ NestJS API → 业务模块 → Prisma → PostgreSQL
其他 ┘

Next.js → 页面、服务端渲染、Web 交互
NestJS → 公共 API、鉴权、后台任务、实时能力
```

优点：

- 后端可独立扩容、发布和回滚。
- 多客户端共享统一 API。
- 更适合复杂 Worker、WebSocket 和团队协作规范。

成本：

- 增加一个服务和部署流水线。
- 需要跨服务鉴权、超时、重试和监控。
- 需要维护 API 契约和版本兼容。
- 本地调试需要同时运行更多进程。

## 6. API 契约

App 接入后，不能只共享 TypeScript 类型而忽略运行时数据。HTTP 输入必须在服务端进行实际校验。

建议为每个接口定义：

- 请求方法和路径。
- 请求字段和运行时校验规则。
- 成功响应结构。
- 标准错误码。
- 是否要求登录。
- 幂等规则。
- API 版本。

抽奖接口示例契约：

```text
POST /api/v1/rewards/claim

请求：
  podNumber: 1 到 5 的整数

响应：
  gift
  podNumber
  claimedAt
  isNewClaim

错误：
  UNAUTHORIZED
  INVALID_POD_NUMBER
  REWARD_STATE_INVALID
  SERVICE_UNAVAILABLE
```

业务模块返回领域结果，Route Handler 或 NestJS Controller 再把结果映射成 HTTP 状态和 JSON，避免业务代码依赖某个框架的响应对象。

## 7. Web Cookie 与 App 鉴权

当前 Web 使用签名 HttpOnly Cookie。它适合浏览器，但 App 一般需要令牌式会话。

未来需要明确：

- 登录接口如何验证用户。
- App 如何安全保存访问令牌和刷新令牌。
- 令牌过期与刷新规则。
- 设备注销和令牌撤销。
- Web Cookie 与 App 令牌如何映射到同一用户身份。
- 服务端如何在每次请求中获得可信用户标识。

不应让 App 直接提交 `username`，然后服务端按该用户名读写奖励。用户身份必须来自服务端验证过的会话或令牌。

如果最初只有一个私人 App，可以先由 Next.js Route Handler 签发并验证 App 会话；当身份系统需要被多个服务共享时，再考虑迁移到 NestJS 或独立鉴权服务。

## 8. 数据库所有权

业务表必须有明确的唯一写入方。

引入 NestJS 后，不建议长期保持：

```text
Next.js ──Prisma──┐
                  ├→ 同一批奖励表
NestJS ──Prisma───┘
```

这种结构会让业务规则、事务、迁移和审计责任分散。

当奖励业务迁移完成后，目标应为：

```text
Next.js ──HTTP──┐
App ─────HTTP───┼→ NestJS → Prisma → 奖励表
其他 ───HTTP────┘
```

需要同时确定：

- Prisma schema 放在哪个应用或共享包。
- 哪个服务生成和部署 migration。
- 哪个服务拥有奖励表写权限。
- 其他服务通过什么 API 读取数据。
- 迁移失败如何回滚。

在所有权切换完成前，旧入口只能作为受控的迁移兼容层，不能无限期保留双写。

## 9. 渐进迁移方案

### 阶段 0：继续模块化 Next.js

```text
Next.js → modules → Prisma
```

工作：

- 保持业务逻辑在 `modules` 中。
- 为 App 增加版本化 Route Handler。
- 建立 API 契约和端到端测试。

回滚：删除或关闭 App 路由，不影响现有 Web Server Action。

### 阶段 1：建立 NestJS 骨架

只建立配置、健康检查、日志、验证、错误格式和部署流程，不迁移写业务。

工作：

- 创建 NestJS 应用。
- 增加环境变量校验。
- 增加健康检查和请求标识。
- 建立 API 契约测试。

回滚：停止 NestJS 服务，流量仍由 Next.js 处理。

### 阶段 2：迁移只读奖励查询

先迁移领取状态查询，让 Next.js 和 App 调用 NestJS 只读接口。

验证：

- 新旧查询结果一致。
- 未授权请求被拒绝。
- 不存在记录和无效记录处理一致。

回滚：Next.js 切回原有模块查询。

### 阶段 3：迁移原子抽奖写操作

在 NestJS 中实现与当前 [奖励操作](../modules/rewards/actions.ts) 相同的校验、随机选择和原子条件更新。

验证：

- 并发请求只能产生一个结果。
- 历史领取结果保持不变。
- App 与 Web 得到相同响应契约。
- 数据库失败不会产生部分状态。

切换后，Next.js 的 Server Action 只调用 NestJS，不再直接写奖励表。

回滚：必须在迁移窗口内保留经过验证的旧调用路径，并确保任意时刻只有一个写入方接收流量。

### 阶段 4：转移数据库和迁移所有权

NestJS 接管奖励表的 Prisma Client、migration 和部署流程。Next.js 删除奖励表的直接数据库依赖。

验证：

- 部署流程只执行一次迁移。
- Next.js 运行凭据不再拥有奖励表写权限。
- 监控可以定位失败发生在哪个服务。

### 阶段 5：按需求迁移鉴权

只有当 Web、App 和其他服务确实需要统一身份平台时，才迁移鉴权。不要把鉴权迁移和抽奖写入迁移放在同一次发布中。

## 10. 引入 NestJS 后的基础能力

正式后端至少需要：

- 环境变量验证。
- 全局输入校验。
- 统一错误结构。
- API 版本管理。
- 身份 Guard 和权限检查。
- 请求标识与结构化日志。
- 健康检查。
- 限流和防重放策略。
- 超时、重试和熔断边界。
- Swagger 或等价 API 文档。
- 单元、集成、契约和端到端测试。
- 独立部署、监控、告警和回滚能力。

如果这些能力的建设成本明显高于当前业务收益，应继续使用 Next.js 全栈方案。

## 11. 决策检查清单

### 继续使用当前 Next.js Server Action

- [ ] 只有 Web 使用该能力。
- [ ] 不需要稳定公开 HTTP API。
- [ ] 后端不需要独立扩容或发布。
- [ ] 没有复杂常驻任务或实时连接。

### 增加 Next.js Route Handler

- [ ] App 或其他客户端需要 HTTP API。
- [ ] 业务仍由同一个团队维护。
- [ ] API 可以和 Web 一起部署、扩容和回滚。
- [ ] 现有 `modules` 能被 Server Action 和 Route Handler 共同复用。
- [ ] 已定义版本化契约、鉴权和运行时输入校验。

### 评估引入 NestJS

- [ ] 多个客户端或第三方共享大量后端能力。
- [ ] 后端需要独立部署、扩容或发布周期。
- [ ] 存在复杂队列、定时任务或长期 Worker。
- [ ] 存在大规模 WebSocket 或实时网关。
- [ ] 有独立后端团队和统一治理要求。
- [ ] API 已成为独立产品能力。
- [ ] 团队愿意承担第二个服务的开发和运维成本。

只有“评估引入 NestJS”中出现多个明确、持续的业务需求时，才应启动迁移设计。

## 12. 当前决策

当前继续保持：

```text
Next.js 全栈应用
  → modules/auth
  → modules/rewards
  → modules/experience
  → lib/db.ts
  → Prisma / PostgreSQL
```

未来开始 App 项目时，第一步是设计 App 所需的版本化 HTTP 契约，并使用 Next.js Route Handler 复用现有模块。只有当本文列出的独立后端需求真实出现后，再按照渐进迁移阶段引入 NestJS。
