# 未来 App 与后端演进文档实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 生成一份中文架构决策文档，指导项目未来增加 App 客户端时选择继续使用 Next.js 或渐进引入 NestJS。

**Architecture:** 文档先描述当前模块化 Next.js 全栈基线，再分别给出 App 直接接入 Next.js 和引入 NestJS 的目标架构，最后用触发条件、迁移阶段和检查清单支持未来决策。内容只引用当前存在的目录和文件，不包含凭据或未确定的 App 技术选型。

**Tech Stack:** Markdown、Next.js、NestJS 架构概念、HTTP API、Prisma、PostgreSQL

---

### Task 1: 编写架构决策正文

**Files:**
- Create: `docs/future-app-backend-evolution.md`

- [ ] **Step 1: 记录当前基线与首选方案**

说明当前 `app → modules → lib/db → Prisma` 架构，并明确未来增加 App 时优先通过 Next.js Route Handler 暴露 HTTP API，复用 `modules/auth` 和 `modules/rewards`，而不是立即引入 NestJS。

- [ ] **Step 2: 定义 NestJS 触发条件**

覆盖多客户端 API 治理、独立部署扩容、复杂队列与定时任务、大规模实时连接、独立后端团队和对外开放 API；明确代码量增加本身不是触发条件。

- [ ] **Step 3: 定义接口、鉴权和数据库边界**

对比浏览器 Cookie 与 App 令牌，说明共享 API 契约、版本、运行时校验、数据库唯一写入方和迁移所有权。

- [ ] **Step 4: 给出渐进迁移阶段**

按只读查询、NestJS 奖励服务、写操作切换、删除 Next.js 直接写库、最后迁移鉴权的顺序说明，并为每阶段列出验证和回滚要求。

- [ ] **Step 5: 增加决策检查清单**

使用可勾选列表帮助未来开发者判断继续使用 Next.js、增加 Route Handler 或引入 NestJS。

### Task 2: 验证文档

**Files:**
- Verify: `docs/future-app-backend-evolution.md`

- [ ] **Step 1: 验证相对链接**

解析 Markdown 中的 `./` 和 `../` 文件链接，确认目标都存在。

- [ ] **Step 2: 扫描安全和完整性**

检查占位符、连接串、Token 或 Secret 赋值、矛盾结论和 Git 空白错误。预期无匹配或格式错误。
