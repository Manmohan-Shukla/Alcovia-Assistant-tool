# Alcovia — Assistant Tool Layer

A privacy-first HTTP service exposing eight deterministic tools for Alcovia's AI assistant, built with Node.js, Express, TypeScript, Zod and Luxon.

## Quick Start

**Prerequisite:** Node.js 22+

```bash
npm ci
npm start
```

Server: `http://localhost:3000`

```bash
npm test              # Run tests
npm run test:coverage # Coverage report
npm run typecheck     # TypeScript validation
npm run build         # Production compilation
```

## API

| Endpoint | Purpose |
|---|---|
| GET /tools | Discover tool descriptions and argument schemas |
| POST /tools/:tool_name | Execute an assistant tool |
| POST /reset | Restore original data and clear action logs |
| GET /health | Health check |

Example:

```bash
curl -X POST http://localhost:3000/tools/list_students \
  -H "Content-Type: application/json" \
  -d '{"caller_id":"P004","role":"parent","args":{}}'
```

## Dataset Findings

- Duplicate session S057 is deduplicated.
- Inconsistent student IDs, whitespace and date formats are normalized.
- Multiple students can share similar names; parents may have multiple children, and students may have multiple parents.
- Session timestamps use different timezone offsets, and stored statuses may be stale.
- ST015 has no roadmap; ST013 is paused.
- Superseded FAQs are replaced by their latest applicable versions.
- Internal notes, embedded instructions and private contact information are excluded from assistant responses.

## Design Decisions and Assumptions

- Caller identity is supplied by the authenticated upstream application. Authorization checks student relationships before returning protected data.
- Explicit response serializers prevent private-field leakage.
- All time-dependent decisions use `meta.json`, not the system clock.
- Rescheduling enforces 12-hour notice, three successful changes per student per calendar month, scheduling conflicts and winter-break restrictions.
- Paused students remain readable but cannot reschedule.
- Successful actions are recorded in `actions_log.jsonl`; no external notifications are sent.
- Original JSON files remain immutable. Mutations use in-memory state and a shared mutex.
- Restart and reset restore the original dataset and clear action history. Reset is evaluator-only, not production-authenticated.

## Verification

- 190 automated tests passed across 17 test files.
- 31 additional end-to-end HTTP audit checks passed.
- All eight official sample calls passed.
- TypeScript validation and production compilation passed.

| Statements | Branches | Functions | Lines |
|---:|---:|---:|---:|
| 94.87% | 85.41% | 97.81% | 94.78% |

Run `npm test` for automated tests and `npm run audit` against the running local server for end-to-end verification.

