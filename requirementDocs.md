# Birthday for Jenny v29.0 需求与架构文档

## 1. 项目概述

为 Jenny 设计一个专属生日惊喜网页。整体体验以“黑客系统激活 + 科技盲盒解密 + 最终奖励揭晓”为主线，用户通过专属访问 Key 进入系统，在 5 个科技盲盒中任选其一，系统通过后端真随机逻辑抽出唯一礼物，并永久锁定结果。

核心目标：

- 营造高科技、仪式感、专属感的生日惊喜体验。
- 保证抽奖结果后端生成、不可重复抽取、状态可持久化。
- 适配移动端、平板和桌面端，尤其是 iPhone / iPad 使用场景。

## 2. 设计风格指南

### 2.1 色彩系统

| 用途 | 色值 | 说明 |
| --- | --- | --- |
| 背景色 | `#0B0F19` / `#000000` | 极深灰与纯黑，作为系统底色 |
| 主文字 | `#FFFFFF` | 用于标题、关键状态、中奖信息 |
| 辅助文字 | `#94A3B8` | 用于说明文字、次级信息 |
| 霓虹点缀 | `#38BDF8` / `#34D399` | 赛博蓝或极光绿，用于呼吸灯、激活态、流光边框 |

### 2.2 字体

- 正文与代码感文本：等宽字体，例如 `JetBrains Mono` 或 `Fira Code`。
- 大标题与结果展示：无衬线字体，例如 `Inter`。
- 整体气质：极客、精准、科技仪式感。

### 2.3 视觉元素

- 网格背景：使用 CSS `background-image` 绘制微光科技网格。
- 流光边框：用于盲盒卡片 hover 与激活状态。
- 粒子 / 噪声：弱化处理，增强深色背景层次。
- 进度条：用于初始化和解密阶段。
- Terminal Log：用于加载、抽取、揭晓阶段的状态反馈。
- Glassmorphism：用于盲盒科技舱体卡片，结合半透明暗色和 `backdrop-blur`。

## 3. 核心用户流程

1. 用户访问根路由。
2. 输入专属 Access Token，激活 `Project_Jenny_v29.0`。
3. 验证成功后播放初始化 Loading 动画。
4. 进入盲盒矩阵页面，展示 5 个科技盲盒。
5. 用户点击任一盲盒。
6. 弹出二次确认，避免误触。
7. 调用后端 Server Action，执行真随机抽奖。
8. 系统扣除唯一抽奖资格，并将结果写入数据库。
9. 页面进入奖励揭晓状态。
10. 之后再次访问时，直接展示已锁定的最终结果页。

## 4. 功能模块

### 4.1 登录 / 激活页：The Gate

页面表现：

- 屏幕中央展示一个极简输入框。
- 输入框提示文案：

```text
Enter Access Token to Initialize Project_Jenny_v29.0...
```

校验逻辑：

- 密码可在前端硬编码，或通过环境变量校验。
- 由于是单人专属项目，安全等级以实用为主。

交互流程：

- 验证成功后，输入框淡出。
- 触发全屏黑客帝国式 / 代码滚动 Loading 动画。
- 动画结束后跳转或状态切换至主会场。

### 4.2 盲盒主会场：The Pods Matrix

页面表现：

- 背景为微光科技网格。
- 展示 5 个盲盒。
- 布局可采用桌面端横向排列，移动端改为 `2 + 3` 或单列自适应。
- 每个盲盒为暗色半透明科技舱体卡片。
- 每个盲盒顶部显示单色发光编号：

```text
POD_01
POD_02
POD_03
POD_04
POD_05
```

动效要求：

- 未抽取前，所有卡片保持微弱同步呼吸状态。
- 鼠标悬停时，卡片边缘出现幽蓝色流光。
- 悬停时卡片产生轻微上浮位移。
- 可使用 Framer Motion 实现 hover、呼吸、翻转或解密动画。

### 4.3 后端真随机抽奖：The Oracle

触发方式：

- 用户点击任意 POD，并完成二次确认后，触发 Server Action。

防重入逻辑：

- Server Action 首先查询数据库中的全局状态。
- 如果已有中奖记录，直接拒绝重复抽取，并返回原有结果。
- 如果尚未抽取，则继续执行随机逻辑。

随机逻辑：

- 准备 5 个礼物代码：

```ts
const gifts = [
  "XINJIANG_FLIGHT",
  "WILD_CAMPING",
  "JELLYCAT",
  "BOTANICAL_TREE",
  "LUXURY_SPA",
];
```

- 使用加密安全随机数生成 `0-4` 的随机索引。
- 可使用 Node.js `crypto.getRandomValues()` 或同等安全随机能力。

落库内容：

- 中奖礼物代码。
- 抽奖时间。
- 用户点击的盲盒编号。
- 全局抽奖状态 `LOCKED`。

### 4.4 揭晓与结果锁定页：The Final Reward

揭晓流程：

- 抽取成功后，页面进入全黑状态。
- Terminal 文字逐行闪烁出现。
- 示例文案：

```text
[SUCCESS] Pod fully decrypted.
[INFO] Deploying assets for Jenny...
```

最终展示：

- 屏幕中央浮现中奖奖品卡片。
- 中奖卡片需要具有较强视觉冲击力。
- 页面下方展示系统锁定状态：

```text
SYSTEMSTATUS: COMPLETED. RE-SPECIFICATION DISABLED.
```

## 5. 奖品池

| 礼物代码 | 展示标题 | 展示文案 |
| --- | --- | --- |
| `XINJIANG_FLIGHT` | `LOCATION_DECRYPTED: NORTHWEST_FLIGHT` | 航线已锁定：向西北飞行 3000 公里。在这个夏天，陪你去看赛里木湖的蓝。 |
| `WILD_CAMPING` | `EVENT_DECRYPTED: WILDERNESS_ESCAPE` | 逃离数字矩阵。周末目的地已载入，去山野间搭建属于我们的临时坐标。 |
| `JELLYCAT` | `ASSET_DECRYPTED: SOFT_COMPANION` | 捕获一只来自多巴胺星系的实体治愈生物。代码会报错，但小肥马 / 咖啡包永远治愈。 |
| `BOTANICAL_TREE` | `ENVIRONMENT_DECRYPTED: GREEN_OASIS` | 空间美学补丁已加载。将一抹永不褪色的自然绿意，写入你的起居室秩序。 |
| `LUXURY_SPA` | `SYSTEM_DECRYPTED: TOTAL_REBOOT` | 触发全身重启机制。高压代码中断，去享受一场隔绝喧嚣的顶级悦己仪式。 |

## 6. 数据库 Schema 设计

当前需求只需要一张全局用户状态表。奖品池可以写死在代码中，也可以后续拆成独立表。

```prisma
model UserState {
  id          String    @id @default(uuid())
  username    String    @unique @default("Jenny")
  isClaimed   Boolean   @default(false)
  claimedGift String?
  claimedAt   DateTime?
  podNumber   Int?
}
```

字段说明：

- `username`：固定为 `Jenny`。
- `isClaimed`：是否已经抽取过。
- `claimedGift`：抽中的礼物代码，例如 `XINJIANG_FLIGHT`。
- `claimedAt`：抽取时间。
- `podNumber`：抽奖时点击的盲盒编号，用于前端结果展示对齐。

## 7. 开发实施路线图

### Phase 1：数据库与状态锁定

- 初始化 Prisma / MongoDB 数据库。
- 跑通核心 Server Action。
- 确保多次请求不会重复生成结果。
- 确保抽奖状态能被持久化并精准锁定。

### Phase 2：科技感基础 UI

- 使用 Tailwind 搭建全黑底色与科技网格背景。
- 制作 5 个盲盒 Glassmorphism 卡片。
- 完成桌面端、平板端和移动端基础响应式布局。

### Phase 3：动效与灵魂注入

- 使用 Framer Motion 实现盲盒 hover 流光。
- 实现盲盒呼吸状态。
- 实现抽奖时的 Loading 遮罩层。
- 实现 Terminal 打印代码效果。
- 实现奖励揭晓过渡动画。

### Phase 4：部署与测试

- 部署到 Vercel。
- 在 PC、iPad、iPhone 多端测试。
- 验证首次抽奖、重复访问、重复点击、防重入、移动端布局等关键场景。

## 8. 已确认实施决策

- Access Token 只保存在服务端环境变量 `JENNY_ACCESS_TOKEN` 中，不进入客户端代码；成功激活后写入由 `JENNY_SESSION_SECRET` 签名的 HTTP-only Cookie。
- 数据库使用 PostgreSQL，开发环境连接本地 Prisma Dev，线上环境连接 Supabase PostgreSQL。
- 不提供网页重置入口；测试时通过 Prisma Studio 手动清理 `UserState` 数据。
- 五个奖品均使用独立图片，原始 PNG 保留，页面使用优化后的 WebP 与 `next/image`。
- 使用 Web Audio API 提供轻量系统提示音，支持静音；移动端在支持时提供轻量震动反馈。
- 视觉采用“流体数据式”方向；GSAP 负责场景编排与揭晓，Framer Motion 负责 POD、弹窗和局部交互。
- 最终结果使用沉浸式全屏图片揭晓；再次访问时，已授权用户直接进入已锁定的结果页。
