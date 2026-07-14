# Local Prisma Scripts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add explicit foreground start and graceful stop npm scripts for the existing local Prisma Dev database, document them, and stop the currently detached database process.

**Architecture:** Keep the existing Prisma Dev server name `default` so its persisted local data remains available. Pin the Prisma control, PostgreSQL, and shadow database ports to `51213`, `51214`, and `51215`, matching `.env.development`, while running the normal start command in the Cursor terminal foreground.

**Tech Stack:** npm scripts, Prisma 7.8 Prisma Dev, Markdown documentation, macOS process/port inspection

---

### Task 1: Add local database lifecycle scripts

**Files:**
- Modify: `package.json`

- [x] **Step 1: Verify the scripts do not yet exist**

Run:

```bash
node -e "const p=require('./package.json'); if (p.scripts['db:start:local'] || p.scripts['db:stop:local']) process.exit(0); process.exit(1)"
```

Expected: exit code `1` because neither script exists yet.

- [x] **Step 2: Add the scripts**

Add these entries to `scripts` immediately after `dev`:

```json
"db:start:local": "prisma dev --name default --port 51213 --db-port 51214 --shadow-db-port 51215",
"db:stop:local": "prisma dev stop default",
```

- [x] **Step 3: Validate package JSON and exact command values**

Run:

```bash
node -e "const p=require('./package.json'); if (p.scripts['db:start:local'] !== 'prisma dev --name default --port 51213 --db-port 51214 --shadow-db-port 51215') process.exit(1); if (p.scripts['db:stop:local'] !== 'prisma dev stop default') process.exit(1)"
```

Expected: exit code `0`.

### Task 2: Update the database workflow documentation

**Files:**
- Modify: `docs/sql-qa.md`

- [x] **Step 1: Replace the detached startup instructions**

Document this foreground command:

```bash
npm run db:start:local
```

Explain that it keeps the Cursor terminal occupied, uses PostgreSQL port `51214`, and stops with `Ctrl+C`.

- [x] **Step 2: Document the fallback stop command**

Add:

```bash
npm run db:stop:local
```

Explain that it gracefully stops a detached or otherwise hidden `default` Prisma Dev process.

- [x] **Step 3: Remove obsolete Node 24 and `--detach` guidance**

The installed Node `20.20.2` successfully runs `npx prisma dev ls`, so the project documentation should use the normal npm scripts without a machine-specific Codex runtime path.

### Task 3: Stop and verify the current local database

**Files:**
- No file changes

- [x] **Step 1: Stop the current database through Prisma**

Run interactively:

```bash
npm run db:stop:local
```

Confirm Prisma's prompt with `i will interrupt sessions`.

- [x] **Step 2: Verify all Prisma Dev ports are released**

Run:

```bash
lsof -nP -iTCP:51213 -sTCP:LISTEN
lsof -nP -iTCP:51214 -sTCP:LISTEN
lsof -nP -iTCP:51215 -sTCP:LISTEN
```

Expected: no listeners on all three ports.

- [x] **Step 3: Verify the Next development server was not stopped**

Run:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
```

Expected: the existing Next.js process is still listening on port `3000`.

- [x] **Step 4: Check file integrity**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('package.json', 'utf8'))"
git diff --check -- package.json docs/sql-qa.md
```

Expected: both commands exit with code `0`.
