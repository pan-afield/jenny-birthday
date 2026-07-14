# Project Onboarding Documentation Design

## Goal

Create two Chinese-language documents in the repository root that help a new developer first run the project and then understand its architecture.

## Documents

### `PROJECT_QUICKSTART.md`

Audience: developers seeing the repository for the first time.

The guide explains the project purpose, prerequisites, environment-file roles, local database and Next.js startup order, the access-token flow, manual claim reset, common npm commands, a focused directory tree, common change locations, and first-line troubleshooting. It favors copyable commands and links to deeper project documentation.

### `PROJECT_ARCHITECTURE.md`

Audience: developers who can run the project and want to understand its implementation.

The guide explains Server and Client Component boundaries, Server Actions, signed-cookie authentication, the experience state machine, atomic claim persistence, database environment boundaries, animation ownership, reward assets, feedback, testing, and safe extension paths.

## Content Rules

- Describe only behavior confirmed by the current repository.
- Never include real environment values, tokens, secrets, or database credentials.
- Use a curated tree instead of generated directories such as `node_modules` and `.next`.
- Use relative Markdown links so the documents work on GitHub and locally.
- Keep setup instructions in the quick-start guide and implementation reasoning in the architecture guide.
- Cross-link the two guides and existing requirement, Prisma, database, and Q&A documents.

## Verification

- Confirm every referenced path and npm script exists.
- Scan for accidentally included secret values and placeholders.
- Check Markdown structure, relative links, and whitespace with repository tools.
