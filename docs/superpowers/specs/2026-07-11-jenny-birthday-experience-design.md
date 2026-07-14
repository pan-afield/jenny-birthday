# Project Jenny v29.0 Experience Design

## Goal

Build the complete birthday surprise experience described in `requirementDocs.md`: a private system activation gate, a five-POD selection matrix, one secure random reward draw, and a persistent full-screen reward reveal for Jenny.

The implementation keeps the existing Next.js, Prisma, PostgreSQL, and Server Action stack. It completes the frontend experience and strengthens the existing backend where strict one-time behavior or authentication is not yet guaranteed.

## Confirmed Decisions

- Visual identity: Data Drift, using deep ink backgrounds, glacial cyan, mineral blue, and emerald signals.
- Reward presentation: immersive full-bleed image reveal.
- Access Token: stored only in `JENNY_ACCESS_TOKEN`; never bundled into client code or written into documentation.
- Session: successful activation creates a signed HTTP-only cookie.
- Reset: no web reset UI or public reset endpoint; testing resets happen manually through Prisma Studio.
- Reward assets: five user-provided images under `public/rewards/`.
- Feedback: restrained synthesized system sounds, a mute control, and light mobile vibration.
- Motion: GSAP for scene choreography and data-flow timelines; Framer Motion for component interactions and presence transitions.
- Visual brainstorming mockups live under `.superpowers/` and are not production assets.

## Experience State Machine

The root route is a single immersive experience rather than a set of navigable pages.

### 1. Gate

The first visit shows `Project_Jenny_v29.0` and the token field. Submission calls a Server Action. Invalid input returns an inline system error without exposing whether the configured secret exists.

On success, the server writes a signed HTTP-only cookie and the client enters initialization. The token never enters the browser bundle and is never stored in local storage.

### 2. Initialize

The gate dissolves into an approximately 2.8-second initialization sequence. Terminal lines, a progress trace, and the data field activate in visual-priority order. The sequence has a reduced-motion variant using short fades only.

### 3. Pods Matrix

Five stable POD controls are shown over the data field. Desktop uses five columns, tablet uses three columns, and narrow mobile uses two columns with the fifth POD centered. All PODs have equivalent odds; the clicked POD number is only recorded for presentation.

PODs breathe in sync while idle. Pointer hover or keyboard focus increases signal energy and edge flow without changing layout dimensions.

### 4. Confirmation

Selecting a POD opens an accessible confirmation dialog. Cancel returns to the matrix. Confirm disables every POD immediately, records the selected POD in UI state, triggers feedback, and begins decryption.

### 5. Decrypt

The client invokes the authenticated draw Server Action. Terminal messages appear in sequence while particles converge on the selected POD. No reward is fabricated client-side.

If the request fails, the experience returns to the matrix with an actionable system error. If another request already claimed the reward, the action returns the persisted result and the client proceeds to the reveal.

### 6. Final Reward

The viewport briefly resolves to black, then the selected reward image expands to fill the screen. Metadata, reward title, Chinese copy, POD number, claim time, and the permanent lock status aggregate into the lower image-safe region.

Returning behavior:

- Valid cookie plus claimed database state: render the final reward directly.
- Valid cookie plus unclaimed state: render the POD matrix directly.
- Missing or invalid cookie: render the Gate.
- A new browser must activate first; after activation, an existing persisted reward goes directly to Final Reward.

## Visual Identity

### Palette

- Background: `#071114`
- Deep panel: `#0B171A`
- Primary text: `#EAFBF6`
- Secondary text: `#8EA8A5`
- Cyan signal: `#38BDF8`
- Emerald signal: `#34D399`
- Error signal: a restrained warm red used only for failures

The interface is not a monochrome cyan dashboard. Warm highlights from the reward photography remain visible and provide contrast against the cool system layer.

### Typography

A technical display sans is paired with a true monospace for terminal and metadata. Chinese text falls back to the platform's native Chinese sans-serif. Display type is reserved for scene titles and reward codes; compact controls and dialogs use smaller, stable sizing.

### Background and Structure

The base layer combines a subtle grid, low-opacity noise, hairline structural rules, and a deterministic Canvas data field. It does not use decorative gradient orbs. Data flow is contextual: sparse at the Gate, active during initialization, calm in the matrix, convergent during decrypt, and absorbed into the reward image during reveal.

## Reward Assets

| Gift Code | Asset | Display Title |
| --- | --- | --- |
| `XINJIANG_FLIGHT` | `/rewards/xinjiang-flight.png` | `LOCATION_DECRYPTED: NORTHWEST_FLIGHT` |
| `WILD_CAMPING` | `/rewards/wild-camping.png` | `EVENT_DECRYPTED: WILDERNESS_ESCAPE` |
| `JELLYCAT` | `/rewards/soft-companion.png` | `ASSET_DECRYPTED: SOFT_COMPANION` |
| `BOTANICAL_TREE` | `/rewards/botanical-tree.png` | `ENVIRONMENT_DECRYPTED: GREEN_OASIS` |
| `LUXURY_SPA` | `/rewards/luxury-spa.png` | `SYSTEM_DECRYPTED: TOTAL_REBOOT` |

The original PNG files remain available. Production implementation creates optimized WebP siblings and uses `next/image` with responsive sizes. The active reward is clearly inspectable and is not hidden behind heavy blur or an opaque overlay.

## Motion Architecture

HyperFrames principles guide the runtime UI, but the HyperFrames video-composition runtime is not embedded in the application.

### GSAP Responsibilities

- Gate entrance and successful activation timeline
- Initialization terminal/progress choreography
- Canvas data-field intensity transitions
- POD matrix scene entrance and selected-POD convergence
- Decrypt terminal sequence
- Full-screen reward reveal and final metadata aggregation

Each scene is laid out at its final visible state before animation is added. Timelines use varied durations, directions, and easing according to hierarchy. Timelines are scoped and killed during React cleanup.

### Framer Motion Responsibilities

- POD hover, focus, and press feedback
- Confirmation dialog presence and focus-safe visual transition
- Error/status message presence
- Mute control feedback
- Small component state transitions

GSAP owns scene containers; Framer Motion owns designated inner interaction elements. They do not animate the same property on the same element.

### Accessibility

- `prefers-reduced-motion` removes continuous drift, parallax, convergence, glitch, and large scale changes.
- Reduced motion preserves state clarity with short opacity transitions.
- No rapid flashes or high-frequency full-screen brightness changes.
- Keyboard focus is visible and has the same information as hover.
- Dialog focus is trapped, Escape cancels, and focus returns to the originating POD.

## Sound and Haptics

Web Audio API synthesizes short activation, initialization-complete, confirm, and reveal cues after the first user gesture. No background music autoplays. A persistent icon control toggles sound and exposes an accessible label and tooltip.

Supported mobile browsers receive a single light vibration on confirm and a distinct short pattern on reveal. Unsupported browsers silently skip vibration.

## Authentication Design

`JENNY_ACCESS_TOKEN` is compared on the server with a timing-safe comparison. A separate random `JENNY_SESSION_SECRET` signs the authorization cookie so the low-entropy human-readable token is not used directly as a reusable cookie verifier.

Cookie properties:

- HTTP-only
- SameSite Lax
- Secure in production
- Root path
- Thirty-day lifetime

Every state read and draw action calls the same server-side authorization assertion. The UI gate is not treated as the security boundary.

## Atomic Draw Design

The existing action is strengthened to guarantee one persisted outcome under concurrent requests:

1. `username` becomes unique in Prisma schema.
2. State initialization uses `upsert` on `username`.
3. The server generates a cryptographically secure reward candidate.
4. A conditional atomic update writes it only where `isClaimed = false`.
5. If the update count is zero, another request won the race; the action reads and returns the already persisted reward.
6. The client never receives a second candidate as the effective result.

The database stores only the gift code, claim time, selected POD number, and claimed state. Display content remains a typed application mapping.

## Component Boundaries

- `app/page.tsx`: server entry, cookie validation, initial persisted-state lookup
- `app/birthday-experience.tsx`: client state machine and scene orchestration
- `app/actions/access.ts`: token validation and cookie creation
- `app/actions/birthdays.ts`: authenticated status read and atomic draw
- `app/components/gate.tsx`: activation interface
- `app/components/initialization.tsx`: terminal and progress scene
- `app/components/pod-matrix.tsx`: responsive five-POD selection
- `app/components/confirm-dialog.tsx`: accessible confirmation
- `app/components/decrypt-sequence.tsx`: request-bound terminal state
- `app/components/reward-reveal.tsx`: full-bleed persisted result
- `app/components/data-field.tsx`: deterministic Canvas data field
- `lib/auth.ts`: cookie signing, verification, and authorization assertion
- `lib/rewards.ts`: gift-code type, copy, and asset mapping
- `lib/feedback.ts`: client-only sound and vibration helpers

Shared visual tokens and stable layout rules live in the existing global stylesheet plus a focused experience stylesheet. Components do not create nested decorative cards.

## Error Handling

- Invalid token: inline Gate error; no cookie.
- Missing server secret: generic unavailable state for users and server-side diagnostic log.
- Database unavailable: matrix remains recoverable; no fake claim result.
- Unknown persisted gift code: explicit safe error state with no undefined image path.
- Repeated click: client lock prevents extra calls; server atomic update remains authoritative.
- Returning persisted result: normalized serialized dates and nullable POD handling.

## Verification

Functional acceptance covers:

- Correct and incorrect activation
- Cookie persistence and new-browser behavior
- First draw, cancellation, rapid double click, and concurrent draw attempts
- Historical result recovery
- All five gift-code mappings
- Database unavailable and unknown-code states
- Sound mute and supported vibration behavior
- Keyboard dialog workflow and visible focus
- Reduced-motion behavior
- iPhone, iPad, desktop, and wide desktop layout

Engineering checks include diff-scope TypeScript validation, ESLint, production build, Prisma validation/migration checks, and browser screenshots at representative mobile, tablet, and desktop viewports. The user runs long-lived local project servers from Cursor; implementation verification reuses an existing server or asks the user to start it explicitly.
