# 全流程中文科技叙事文案实施计划

**目标：** 将用户需要理解的全流程文案改为中文，仅保留品牌、版本、POD 编号、ACCESS TOKEN 和短状态码。

**架构：** 内部事件、错误码和奖励代码保持稳定；新增纯错误映射函数供展示层使用。各场景组件只替换可见文案和无障碍标签，奖励目录更新中文标题，必要时仅调整文字换行。

## 任务 1：错误码中文映射

**文件：**

- 新增 `modules/experience/messages.ts`
- 新增 `modules/experience/messages.test.ts`
- 修改 `app/components/gate.tsx`
- 修改 `app/components/pod-matrix.tsx`

步骤：

1. 先写失败测试，覆盖五个已知错误码和未知错误回退。
2. 运行 `npm test -- modules/experience/messages.test.ts` 确认模块缺失导致失败。
3. 实现 `getExperienceErrorMessage(code)` 纯函数。
4. Gate 和 POD 展示前调用映射函数，内部错误码传递不变。
5. 重跑聚焦测试确认通过。

## 任务 2：奖励中文标题

**文件：**

- 修改 `modules/rewards/rewards.test.ts`
- 修改 `modules/rewards/rewards.ts`

步骤：

1. 先把严格奖励快照期望改为规格中的五个中文标题。
2. 运行奖励测试确认旧英文标题导致失败。
3. 只更新 `Reward.title`，奖励代码、描述、图片和预览信息不变。
4. 重跑奖励测试确认通过。

## 任务 3：全局、Gate 和初始化中文化

**文件：**

- 修改 `app/birthday-experience.tsx`
- 修改 `app/components/gate.tsx`
- 修改 `app/components/initialization.tsx`

步骤：

1. 替换头部连接、声音按钮和页脚文案。
2. 替换 Gate 标签、输入占位、按钮状态、默认状态和无障碍标签。
3. 替换初始化标题、四条日志和进度标签。
4. 保留 PROJECT_JENNY、v29.0、ACCESS TOKEN 和状态码。

## 任务 4：POD、确认和解密中文化

**文件：**

- 修改 `app/components/pod-matrix.tsx`
- 修改 `app/components/confirm-dialog.tsx`
- 修改 `app/components/decrypt-sequence.tsx`

步骤：

1. 替换 POD 页标题、数量、内容、状态、规则和无障碍标签。
2. 替换确认弹窗标签、标题、按钮和关闭按钮标签。
3. 替换解密页标签、标题、四条日志和已选 POD 标签。
4. 内部错误码继续使用现有英文稳定值。

## 任务 5：奖励结果中文化与完整验证

**文件：**

- 修改 `app/components/reward-reveal.tsx`
- 必要时修改 `app/birthday-experience.module.css`

步骤：

1. 替换成功标签、历史记录和系统状态。
2. 搜索组件中残留的英文主文案，只允许规格保留项和内部代码。
3. 运行 `npm test && npm run typecheck && npm run lint && npm run build`。
4. 运行 `git diff --check`。
5. 复用用户运行的 `localhost:3000` 检查 Gate、POD、弹窗和已有奖励页；首次解密流程需要本地领取状态允许时验证，不自动清理数据库。
