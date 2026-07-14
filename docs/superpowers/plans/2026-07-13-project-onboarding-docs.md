# Project Onboarding Documentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create separate Chinese quick-start and architecture guides for new project contributors.

**Architecture:** The quick-start guide is task-oriented and links commands to concrete files. The architecture guide follows runtime data flow and explains ownership boundaries without duplicating operational instructions. Both use relative repository links and omit secrets.

**Tech Stack:** Markdown, Next.js 16, React 19, Prisma 7, PostgreSQL, Vitest

---

### Task 1: Quick-start guide

**Files:**
- Create: `PROJECT_QUICKSTART.md`

- [ ] **Step 1: Document prerequisites and startup**

Explain Node/NVM, dependency installation, `.env.development`, local Prisma startup, migrations, and `npm run dev`. Include the exact existing npm commands and state that the user runs long-lived processes in separate Cursor terminals.

- [ ] **Step 2: Document the curated directory tree**

Cover `app`, `app/actions`, `app/components`, `lib`, `prisma`, `public/rewards`, `scripts`, `docs`, tests, and root configuration files. Exclude generated directories and secret values.

- [ ] **Step 3: Document common workflows**

Cover access Token behavior, `npm run db:reset-claim`, common change locations, test/lint/build commands, and links to `PROJECT_ARCHITECTURE.md`, `requirementDocs.md`, and database guides.

### Task 2: Architecture guide

**Files:**
- Create: `PROJECT_ARCHITECTURE.md`

- [ ] **Step 1: Explain runtime boundaries**

Trace `app/page.tsx` through `BirthdayExperience`, the pure reducer, scene components, Server Actions, authentication helpers, and Prisma.

- [ ] **Step 2: Explain security and persistence**

Describe Token comparison, signed HttpOnly Cookie verification, Server Action authorization, the `UserState` model, atomic `updateMany` claim locking, and local versus remote database configuration.

- [ ] **Step 3: Explain presentation and extension boundaries**

Describe GSAP, Framer Motion, Canvas, sound/haptics, reward assets, tests, and exact files to change when adding a reward, scene, data field, or user model.

### Task 3: Documentation verification

**Files:**
- Verify: `PROJECT_QUICKSTART.md`
- Verify: `PROJECT_ARCHITECTURE.md`

- [ ] **Step 1: Verify referenced paths and scripts**

Extract inline paths and npm command names, then compare them with the filesystem and `package.json`. Expected: every referenced project path and command exists.

- [ ] **Step 2: Scan content safety and formatting**

Run placeholder, credential-pattern, broken relative-link, heading, and `git diff --check` scans. Expected: no secret values, unfinished sections, broken local links, or whitespace errors.
