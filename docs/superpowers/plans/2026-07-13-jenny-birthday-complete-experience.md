# Project Jenny Complete Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the complete authenticated, one-time birthday POD experience from Gate activation through persistent full-screen reward reveal.

**Architecture:** Keep `app/page.tsx` as an async server entry that determines authorization and persisted reward state, then hand a serializable snapshot to a client-side experience state machine. Server Actions own token activation and the atomic Prisma draw; GSAP owns scene timelines, Framer Motion owns local interactions, and reward content lives in a typed mapping.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Prisma 7/PostgreSQL, Tailwind CSS 4, GSAP, Framer Motion, Lucide React, Web Audio API, Canvas 2D, Vitest, Sharp

---

### Task 1: Tooling, secrets, and generated asset policy

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `.gitignore`
- Modify (ignored local file): `.env.development`
- Create: `scripts/optimize-rewards.mjs`
- Create: `public/rewards/xinjiang-flight.webp`
- Create: `public/rewards/wild-camping.webp`
- Create: `public/rewards/soft-companion.webp`
- Create: `public/rewards/botanical-tree.webp`
- Create: `public/rewards/luxury-spa.webp`

- [ ] Install runtime and test dependencies:

```bash
npm install gsap framer-motion lucide-react
npm install --save-dev vitest sharp
```

- [ ] Add scripts:

```json
"test": "vitest run",
"test:watch": "vitest",
"typecheck": "tsc --noEmit",
"assets:rewards": "node scripts/optimize-rewards.mjs"
```

- [ ] Add `.superpowers/` to `.gitignore`; preserve all existing ignore rules.

- [ ] Add `JENNY_ACCESS_TOKEN` and a newly generated 32-byte `JENNY_SESSION_SECRET` to `.env.development`. Never print either value and never write them to tracked files.

- [ ] Implement `scripts/optimize-rewards.mjs` with `sharp`, reading the five known PNG inputs and writing same-name WebP siblings at quality 84 without resizing.

- [ ] Run:

```bash
npm run assets:rewards
```

Expected: five WebP files exist, each is smaller than its PNG source, and each keeps `1672x941` dimensions.

### Task 2: Typed reward catalog

**Files:**
- Create: `lib/rewards.test.ts`
- Create: `lib/rewards.ts`

- [ ] Write failing tests asserting all five codes, exact display titles, copy, and `/rewards/*.webp` paths.

```ts
import { describe, expect, it } from 'vitest';
import { GIFT_CODES, getReward } from './rewards';

describe('reward catalog', () => {
  it('maps every database code to complete display content', () => {
    expect(GIFT_CODES).toHaveLength(5);
    for (const code of GIFT_CODES) {
      const reward = getReward(code);
      expect(reward.code).toBe(code);
      expect(reward.title).toContain('_DECRYPTED:');
      expect(reward.description.length).toBeGreaterThan(20);
      expect(reward.image).toMatch(/^\/rewards\/.+\.webp$/);
    }
  });

  it('rejects unknown persisted codes', () => {
    expect(() => getReward('UNKNOWN')).toThrow('Unknown reward code');
  });
});
```

- [ ] Run `npx vitest run lib/rewards.test.ts` and confirm failure because the module does not exist.

- [ ] Implement `GIFT_CODES`, `GiftCode`, `Reward`, `isGiftCode`, and `getReward` with the exact copy from `requirementDocs.md`.

- [ ] Re-run the focused test and confirm both tests pass.

### Task 3: Signed session authentication

**Files:**
- Create: `lib/auth.test.ts`
- Create: `lib/auth.ts`
- Create: `app/actions/access.ts`

- [ ] Write failing pure-function tests for timing-safe token comparison, cookie signature creation, valid verification, invalid signature rejection, and expired payload rejection.

- [ ] Implement pure helpers in `lib/auth.ts` using Node `crypto` HMAC SHA-256. The cookie payload contains only version and expiry; signing uses `JENNY_SESSION_SECRET`.

- [ ] Implement Next wrappers in `lib/auth.ts`:
  - `isAuthorized()` reads `cookies()` and verifies the cookie.
  - `assertAuthorized()` throws a generic authorization error.
  - `setAuthorizedCookie()` writes an HTTP-only, SameSite Lax, production-secure, 30-day cookie.

- [ ] Implement `activateProject(token: string)` in `app/actions/access.ts`. It validates non-empty input, compares against `JENNY_ACCESS_TOKEN` with the pure timing-safe helper, sets the cookie on success, and returns a discriminated result:

```ts
type ActivationResult =
  | { ok: true }
  | { ok: false; reason: 'INVALID_TOKEN' | 'UNAVAILABLE' };
```

- [ ] Run `npx vitest run lib/auth.test.ts` and confirm all authentication helper tests pass.

### Task 4: Atomic one-time draw

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20260713000000_unique_user_state_username/migration.sql`
- Create: `app/actions/birthdays.test.ts`
- Modify: `app/actions/birthdays.ts`

- [ ] Add `@unique` to `UserState.username` and create a migration that adds the unique index without dropping reward data.

- [ ] Write mocked-action tests covering invalid POD, existing claim, successful conditional claim, and concurrent-loss fallback to the persisted winner.

- [ ] Replace `findFirst/create/update` with:
  1. `assertAuthorized()`
  2. `userState.upsert({ where: { username: 'Jenny' } })`
  3. early persisted-result normalization
  4. `crypto.randomInt(0, GIFT_CODES.length)`
  5. `updateMany({ where: { id, isClaimed: false }, data: { isClaimed: true, claimedGift: candidate, podNumber, claimedAt } })`
  6. read-after-loss when `count === 0`

- [ ] Return a stable serializable shape:

```ts
type DrawResult = {
  ok: true;
  isNewClaim: boolean;
  gift: GiftCode;
  podNumber: number | null;
  claimedAt: string;
};
```

- [ ] Make `getJennyStatus()` authenticated and return `null` or the same normalized persisted result shape.

- [ ] Run focused action tests, `npx prisma validate`, and the local migration against `.env.development` only.

### Task 5: Pure client experience state machine

**Files:**
- Create: `lib/experience-state.test.ts`
- Create: `lib/experience-state.ts`

- [ ] Write failing reducer tests for Gate -> Initialize -> Pods, Pods -> Confirm -> Decrypt -> Reward, cancel, recoverable draw error, and direct returning Reward state.

- [ ] Implement discriminated states and events so impossible combinations cannot be represented. Reward state always contains a validated `Reward` and normalized draw metadata.

- [ ] Run `npx vitest run lib/experience-state.test.ts` and confirm transitions pass.

### Task 6: Server entry and client shell

**Files:**
- Modify: `app/page.tsx`
- Create: `app/birthday-experience.tsx`
- Create: `app/birthday-experience.module.css`

- [ ] Read the bundled Next.js 16 docs for Server Actions, `cookies()`, `use client`, images, and fonts before editing.

- [ ] Convert `app/page.tsx` to an async Server Component. Call `isAuthorized()` first; only call `getJennyStatus()` when authorized. Map unknown reward codes to a safe initial error instead of throwing the route.

- [ ] Implement `BirthdayExperience` as the client state-machine owner. It accepts only serializable initial authorization, reward, and error props.

- [ ] Add a persistent system frame with project/version metadata, connection status, and an icon-only sound toggle with tooltip and accessible label.

- [ ] Keep scene containers at stable viewport dimensions so loading text, hover, and result metadata do not shift the layout.

### Task 7: Gate, initialization, and data field

**Files:**
- Create: `app/components/data-field.tsx`
- Create: `app/components/gate.tsx`
- Create: `app/components/initialization.tsx`
- Create: `lib/feedback.ts`

- [ ] Implement a deterministic Canvas data field with fixed seeded points, device-pixel-ratio scaling, resize cleanup, state-driven intensity, and reduced-motion suspension.

- [ ] Implement Gate form submission with `activateProject`, pending state, invalid-token error, password visibility control, and no client-side secret.

- [ ] Implement the 2.8-second GSAP initialization timeline. Use varied easing and overlapping entrances, then dispatch `INITIALIZATION_COMPLETE`.

- [ ] Implement Web Audio cues and vibration helpers that no-op safely outside supported browsers. Persist mute preference only, never authentication data.

### Task 8: POD matrix, confirmation, and decrypt sequence

**Files:**
- Create: `app/components/pod-matrix.tsx`
- Create: `app/components/confirm-dialog.tsx`
- Create: `app/components/decrypt-sequence.tsx`

- [ ] Build five semantic button PODs with stable responsive grid tracks, tabular numbering, visible focus, synchronized idle breathing, and Framer Motion hover/tap feedback.

- [ ] Implement an accessible confirmation dialog using native dialog semantics, initial focus, Escape cancel, backdrop click cancel, and focus restoration.

- [ ] On confirm, lock every POD before invoking `decryptPod`. Run sound/haptic feedback once.

- [ ] Implement decrypt terminal lines and GSAP convergence. On success validate the returned gift code before entering Reward. On failure return to Pods with a recoverable error.

### Task 9: Full-bleed reward reveal

**Files:**
- Create: `app/components/reward-reveal.tsx`

- [ ] Render the selected reward through `next/image` with `fill`, `sizes="100vw"`, correct priority behavior, and an overlay that preserves image inspectability.

- [ ] Animate a brief black resolve, image scale/opacity entrance, data-line convergence, then title, Chinese copy, POD, timestamp, and lock status in hierarchy order.

- [ ] Format `claimedAt` with an explicit Chinese locale and Asia/Shanghai timezone to avoid server/client mismatch.

- [ ] Ensure long titles wrap within viewport on 320px mobile without font size tied to viewport width.

### Task 10: Global identity, responsive polish, and verification

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`
- Modify: `requirementDocs.md`
- Modify: `docs/project-qa.md`

- [ ] Replace starter metadata and fonts with Project Jenny metadata, a technical display sans, and a mono font loaded through `next/font`.

- [ ] Replace starter CSS variables with the confirmed Data Drift palette, full-height background, selection/focus styles, reduced-motion rules, and mobile safe-area support.

- [ ] Update the requirements document's pending decisions with the confirmed token, reset, image, sound, and motion choices without storing secret values.

- [ ] Add a concise implementation/workflow entry to `docs/project-qa.md`.

- [ ] Run fresh verification:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npx prisma validate
git diff --check
```

- [ ] Reuse an already running user-started server for browser QA. If no server is running, ask the user to run `npm run db:start:local` and `npm run dev` in Cursor.

- [ ] Capture and inspect screenshots at `390x844`, `768x1024`, `1440x900`, and a wide desktop viewport. Verify no overlap, nonblank Canvas, readable reward copy, working keyboard flow, correct reduced-motion behavior, and no console errors.

- [ ] Do not commit, push, deploy, reset data, or start long-running project servers unless the user explicitly requests those actions.
