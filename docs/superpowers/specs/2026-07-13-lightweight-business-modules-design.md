# 轻量业务模块拆分设计

## 目标

在不引入 NestJS、不拆分前后端、不改变部署方式的前提下，将当前 Next.js 全栈项目的业务代码按鉴权、奖励和体验三个功能模块聚合。

本次工作是结构重构，不改变页面、鉴权、抽奖、数据库或动画行为。

## 目标目录

```text
modules/
├── auth/
│   ├── actions.ts
│   ├── actions.test.ts
│   ├── auth.ts
│   └── auth.test.ts
├── rewards/
│   ├── actions.ts
│   ├── actions.test.ts
│   ├── rewards.ts
│   └── rewards.test.ts
└── experience/
    ├── experience-state.ts
    ├── experience-state.test.ts
    ├── feedback.ts
    ├── single-flight.ts
    └── single-flight.test.ts
```

`app` 保留 Next.js 页面、布局、客户端总控和场景组件。`lib/db.ts` 保留为跨业务模块共享的数据库基础设施。

## 文件迁移

| 当前文件 | 目标文件 |
| --- | --- |
| `app/actions/access.ts` | `modules/auth/actions.ts` |
| `app/actions/access.test.ts` | `modules/auth/actions.test.ts` |
| `lib/auth.ts` | `modules/auth/auth.ts` |
| `lib/auth.test.ts` | `modules/auth/auth.test.ts` |
| `app/actions/birthdays.ts` | `modules/rewards/actions.ts` |
| `app/actions/birthdays.test.ts` | `modules/rewards/actions.test.ts` |
| `lib/rewards.ts` | `modules/rewards/rewards.ts` |
| `lib/rewards.test.ts` | `modules/rewards/rewards.test.ts` |
| `lib/experience-state.ts` | `modules/experience/experience-state.ts` |
| `lib/experience-state.test.ts` | `modules/experience/experience-state.test.ts` |
| `lib/feedback.ts` | `modules/experience/feedback.ts` |
| `lib/single-flight.ts` | `modules/experience/single-flight.ts` |
| `lib/single-flight.test.ts` | `modules/experience/single-flight.test.ts` |

迁移后删除空的 `app/actions` 目录。`lib` 目录继续保存 `db.ts`，不增加转发兼容文件。

## 模块职责

### `modules/auth`

- 校验访问 Token。
- 创建、签名和验证授权 Cookie。
- 提供激活项目的 Server Action。
- 不依赖 React 组件或奖励模块。

### `modules/rewards`

- 定义奖励代码和展示目录。
- 查询 Jenny 的历史领取状态。
- 执行带数据库并发保护的一次性抽奖。
- 依赖 `modules/auth/auth.ts` 完成服务端授权。
- 依赖 `lib/db.ts` 访问 Prisma。

### `modules/experience`

- 定义客户端体验状态和事件。
- 提供纯 reducer、声音与震动反馈、单航班请求工具。
- 可以依赖奖励目录的类型和映射。
- 不访问 Cookie、Prisma 或数据库。

## 依赖方向

```text
app 页面与场景组件
  ├─ modules/auth
  ├─ modules/rewards
  └─ modules/experience
       └─ modules/rewards/rewards.ts

modules/rewards
  ├─ modules/auth/auth.ts
  └─ lib/db.ts
```

不创建模块级 `index.ts` 聚合文件。调用方使用明确文件路径，避免隐藏依赖和循环引用。

## 行为兼容

- Server Action 继续使用 `"use server"`。
- Server Component 和 Client Component 边界不变。
- 环境变量名称、Cookie 名称和 30 天有效期不变。
- Prisma schema、迁移和数据库数据不变。
- 抽奖随机算法、原子更新条件和返回类型不变。
- 页面场景、动画、声音、文案和样式不变。

## 文档更新

同步更新根目录的 `PROJECT_QUICKSTART.md` 与 `PROJECT_ARCHITECTURE.md`，使目录树、常见修改路径、架构依赖和测试位置指向 `modules`。

## 验证

1. 移动前运行完整测试，建立基线。
2. 每完成一个模块迁移，运行该模块聚焦测试。
3. 搜索旧的 `@/lib/auth`、`@/lib/rewards`、`@/lib/experience-state`、`@/lib/feedback`、`@/lib/single-flight` 和 `@/app/actions` 导入，结果必须为空。
4. 运行完整测试、变更文件类型检查、ESLint 和生产构建。
5. 检查项目文档中的旧路径和 Markdown 相对链接。
