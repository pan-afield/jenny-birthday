# 密钥页奖品预览改版实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Gate 密钥页增加电影感奖品图片轮播和半公开类别线索，同时保持现有鉴权行为、响应式能力和可访问性。

**Architecture:** 奖励目录提供预览类别与线索，纯预览策略模块定义轮播间隔和索引规则，`RewardPreview` 客户端组件负责定时器、图片与缩略图，`Gate` 继续独占 Token 和授权逻辑。预览状态不进入全局体验 reducer，也不访问服务端或数据库。

**Tech Stack:** Next.js 16、React 19、TypeScript、next/image、Framer Motion、CSS Modules、Vitest

---

### Task 1: 阅读 Next.js 图片规范并建立测试基线

**Files:**
- Read: `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`
- Verify: `modules/rewards/rewards.test.ts`
- Verify: `modules/experience/*.test.ts`

- [ ] **Step 1: 阅读当前版本图片组件文档**

确认 `fill`、`sizes`、`quality`、`priority` 或其替代 API，以及本地静态图片的限制，避免使用过时属性。

- [ ] **Step 2: 运行当前完整测试**

Run: `npm test`

Expected: 改造前测试全部通过。

### Task 2: 增加奖品预览元数据

**Files:**
- Modify: `modules/rewards/rewards.ts`
- Modify: `modules/rewards/rewards.test.ts`

- [ ] **Step 1: 写失败测试**

断言每个奖励都有非空 `previewCategory` 和 `previewClue`，且预览线索不等于最终 `description`。

- [ ] **Step 2: 验证测试失败**

Run: `npm test -- modules/rewards/rewards.test.ts`

Expected: FAIL，因为 `Reward` 尚未包含预览字段。

- [ ] **Step 3: 添加最小预览配置**

给 `Reward` 增加 `previewCategory` 与 `previewClue`，按设计规格填写五个奖励值，不修改代码、标题、最终描述和图片路径。

- [ ] **Step 4: 验证测试通过**

Run: `npm test -- modules/rewards/rewards.test.ts`

Expected: PASS。

### Task 3: 实现可测试的轮播策略

**Files:**
- Create: `modules/experience/reward-preview.ts`
- Create: `modules/experience/reward-preview.test.ts`

- [ ] **Step 1: 写失败测试**

覆盖当前索引递增、末项回到首项、少于两个奖品不轮播、减弱动效关闭轮播、输入聚焦或点击暂停时关闭轮播，并断言自动轮播为 4000ms、点击暂停为 8000ms。

- [ ] **Step 2: 验证测试失败**

Run: `npm test -- modules/experience/reward-preview.test.ts`

Expected: FAIL，因为策略模块尚不存在。

- [ ] **Step 3: 实现纯策略函数**

导出 `PREVIEW_AUTOPLAY_MS`、`PREVIEW_INTERACTION_PAUSE_MS`、`getNextPreviewIndex(current, itemCount)` 和 `shouldAutoRotate({ itemCount, reducedMotion, externallyPaused, interactionPaused })`。

- [ ] **Step 4: 验证测试通过**

Run: `npm test -- modules/experience/reward-preview.test.ts`

Expected: PASS。

### Task 4: 构建轮播组件并接入 Gate

**Files:**
- Create: `app/components/reward-preview.tsx`
- Modify: `app/components/gate.tsx`

- [ ] **Step 1: 创建 `RewardPreview`**

组件接收奖励数组、外部暂停状态和表单 children。使用当前奖励的 `image`、`previewCategory` 和 `previewClue` 渲染背景与类别，使用五个语义按钮渲染缩略图，并通过 `aria-pressed` 标记当前项。

- [ ] **Step 2: 接入自动与手动切换**

使用策略模块和 `useReducedMotion`。自动轮播每 4 秒推进；点击缩略图立即切换并暂停 8 秒；卸载时清理全部定时器。

- [ ] **Step 3: 保持表单优先**

`Gate` 将现有密钥面板作为 children 传入，并通过表单的 `onFocusCapture` 和 `onBlurCapture` 控制外部暂停。表单 DOM 顺序必须早于缩略图按钮。

- [ ] **Step 4: 保持鉴权行为**

不修改 `submit`、Token 显隐、错误映射和授权成功回调。聚焦测试继续使用现有鉴权单元测试，交互由浏览器验证。

### Task 5: 实现桌面和手机视觉

**Files:**
- Modify: `app/birthday-experience.module.css`

- [ ] **Step 1: 实现全屏背景与固定面板**

添加稳定的背景图层、遮罩、预览进度、类别线索、固定 Gate 面板和缩略图布局；图片切换只使用透明度，不改变表单尺寸和位置。

- [ ] **Step 2: 实现响应式布局**

桌面将面板置于左下、缩略图置于右下；手机将面板置于底部缩略图上方，五个缩略图等宽且不产生横向滚动；输入字号至少 16px。

- [ ] **Step 3: 实现减弱动效样式**

在 `prefers-reduced-motion` 下移除图片切换动画和非必要过渡。

### Task 6: 完整验证和浏览器检查

**Files:**
- Verify: `modules/rewards/rewards.ts`
- Verify: `modules/experience/reward-preview.ts`
- Verify: `app/components/reward-preview.tsx`
- Verify: `app/components/gate.tsx`
- Verify: `app/birthday-experience.module.css`

- [ ] **Step 1: 运行工程验证**

Run: `npm test && npm run typecheck && npm run lint && npm run build`

Expected: 测试、类型、Lint 和生产构建全部通过。

- [ ] **Step 2: 检查差异**

Run: `git diff --check`

Expected: 无空白错误，鉴权和数据库文件无行为修改。

- [ ] **Step 3: 浏览器验证**

复用用户已运行的开发服务；若没有运行，按项目规则请用户在 Cursor 执行 `npm run dev`。检查桌面、平板、手机、自动轮播、缩略图、输入聚焦暂停、减弱动效、键盘顺序、控制台和图片加载，不启动或停止项目服务器。
