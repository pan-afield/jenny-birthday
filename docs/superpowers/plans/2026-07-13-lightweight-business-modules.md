# 轻量业务模块拆分实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在保持 Next.js 全栈运行方式和全部现有行为不变的前提下，将鉴权、奖励和体验逻辑迁移到三个功能模块。

**Architecture:** `app` 继续拥有页面与场景组件，`modules` 按业务能力聚合普通逻辑和 Server Actions，`lib/db.ts` 保留为共享数据库基础设施。迁移采用一次一个模块的顺序，每一步用现有测试和 TypeScript 导入解析验证。

**Tech Stack:** Next.js 16、React 19、TypeScript、Prisma 7、Vitest

---

### Task 1: 建立重构基线

**Files:**
- Verify: `app/actions/*.ts`
- Verify: `lib/*.ts`
- Verify: `app/components/*.tsx`

- [ ] **Step 1: 运行完整测试**

Run: `npm test`

Expected: 当前完整测试全部通过，作为纯结构迁移的行为基线。

- [ ] **Step 2: 记录旧路径引用**

Run: `rg -n '@/app/actions|@/lib/(auth|rewards|experience-state|feedback|single-flight)' app lib`

Expected: 输出所有需要随文件迁移更新的导入位置。

### Task 2: 迁移鉴权模块

**Files:**
- Move: `app/actions/access.ts` → `modules/auth/actions.ts`
- Move: `app/actions/access.test.ts` → `modules/auth/actions.test.ts`
- Move: `lib/auth.ts` → `modules/auth/auth.ts`
- Move: `lib/auth.test.ts` → `modules/auth/auth.test.ts`
- Modify: `app/page.tsx`
- Modify: `app/components/gate.tsx`
- Modify: `modules/rewards/actions.ts` after Task 3

- [ ] **Step 1: 移动鉴权实现和测试**

保持所有导出函数、类型、Cookie 配置和测试断言不变，只改变文件位置。

- [ ] **Step 2: 更新鉴权导入**

将 `@/lib/auth` 改为 `@/modules/auth/auth`，将 `@/app/actions/access` 改为 `@/modules/auth/actions`。模块内部测试继续使用相对导入。

- [ ] **Step 3: 验证鉴权模块**

Run: `npm test -- modules/auth/auth.test.ts modules/auth/actions.test.ts`

Expected: 鉴权聚焦测试全部通过。

### Task 3: 迁移奖励模块

**Files:**
- Move: `app/actions/birthdays.ts` → `modules/rewards/actions.ts`
- Move: `app/actions/birthdays.test.ts` → `modules/rewards/actions.test.ts`
- Move: `lib/rewards.ts` → `modules/rewards/rewards.ts`
- Move: `lib/rewards.test.ts` → `modules/rewards/rewards.test.ts`
- Modify: `app/page.tsx`
- Modify: `app/components/gate.tsx`
- Modify: `app/components/decrypt-sequence.tsx`
- Modify: `app/components/reward-reveal.tsx`
- Modify: `modules/experience/experience-state.ts` after Task 4

- [ ] **Step 1: 移动奖励实现和测试**

保持奖励代码、随机算法、原子 `updateMany` 条件、返回类型和测试断言不变。

- [ ] **Step 2: 更新奖励模块依赖**

`modules/rewards/actions.ts` 从 `@/modules/auth/auth` 导入授权函数，从 `@/lib/db` 导入 Prisma，从同目录 `./rewards` 导入奖励目录。

- [ ] **Step 3: 更新页面和组件导入**

将旧 Action 和奖励类型导入改为 `@/modules/rewards/actions` 与 `@/modules/rewards/rewards`。

- [ ] **Step 4: 验证奖励模块**

Run: `npm test -- modules/rewards/rewards.test.ts modules/rewards/actions.test.ts`

Expected: 奖励聚焦测试全部通过。

### Task 4: 迁移体验模块

**Files:**
- Move: `lib/experience-state.ts` → `modules/experience/experience-state.ts`
- Move: `lib/experience-state.test.ts` → `modules/experience/experience-state.test.ts`
- Move: `lib/feedback.ts` → `modules/experience/feedback.ts`
- Move: `lib/single-flight.ts` → `modules/experience/single-flight.ts`
- Move: `lib/single-flight.test.ts` → `modules/experience/single-flight.test.ts`
- Modify: `app/birthday-experience.tsx`
- Modify: `app/components/gate.tsx`
- Modify: `app/components/initialization.tsx`
- Modify: `app/components/decrypt-sequence.tsx`
- Modify: `app/components/reward-reveal.tsx`

- [ ] **Step 1: 移动体验实现和测试**

保持 reducer、反馈行为、单航班语义和测试断言不变。

- [ ] **Step 2: 更新模块内部依赖**

`experience-state.ts` 从 `@/modules/rewards/rewards` 导入奖励类型和映射；其余体验文件不依赖数据库或鉴权模块。

- [ ] **Step 3: 更新组件导入**

将状态、反馈和单航班导入分别改为 `@/modules/experience/experience-state`、`feedback` 和 `single-flight`。

- [ ] **Step 4: 验证体验模块**

Run: `npm test -- modules/experience/experience-state.test.ts modules/experience/single-flight.test.ts`

Expected: 体验聚焦测试全部通过。

### Task 5: 更新中文项目说明书

**Files:**
- Modify: `PROJECT_QUICKSTART.md`
- Modify: `PROJECT_ARCHITECTURE.md`

- [ ] **Step 1: 更新目录树和常见修改入口**

快速上手文档增加 `modules/auth`、`modules/rewards`、`modules/experience`，并将旧的 `app/actions` 和相关 `lib` 文件链接替换为新路径。

- [ ] **Step 2: 更新架构依赖和测试路径**

架构文档明确 `app → modules → lib/db` 的依赖方向，并更新鉴权、奖励、状态机、反馈和测试链接。

- [ ] **Step 3: 验证文档链接**

检查两份 Markdown 中每个 `./` 相对链接在文件系统中存在。

### Task 6: 完整验证

**Files:**
- Verify: `modules/**/*.ts`
- Verify: `app/**/*.ts`
- Verify: `app/**/*.tsx`
- Verify: `PROJECT_QUICKSTART.md`
- Verify: `PROJECT_ARCHITECTURE.md`

- [ ] **Step 1: 确认旧导入清零**

Run: `rg -n '@/app/actions|@/lib/(auth|rewards|experience-state|feedback|single-flight)' app modules lib`

Expected: 无匹配结果。

- [ ] **Step 2: 运行完整工程验证**

Run: `npm test && npm run typecheck && npm run lint && npm run build`

Expected: 测试、类型检查、ESLint 和生产构建全部通过。

- [ ] **Step 3: 检查差异和目录**

Run: `git diff --check && find modules -maxdepth 2 -type f | sort`

Expected: 无空白错误，输出与规格中的三个模块目录一致。
