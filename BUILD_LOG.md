# Build Log — Alcovia Assistant Tools

## Stage 1 — Project Foundation

**Date:** December 18, 2026

### Implementation
- Initialized a Node.js and TypeScript backend.
- Configured Express.js with structured API responses.
- Established a modular, service-oriented project structure.
- Configured Vitest and Supertest for automated testing.
- Added GitHub Actions for continuous integration.
- Added the original synthetic dataset without modification.

### Engineering Decisions
- Selected JSON-based in-memory storage instead of MongoDB to eliminate unnecessary infrastructure and simplify evaluation.
- Separated application creation from server startup to improve testability.
- Enabled strict TypeScript configuration.
- Selected Zod for request validation and tool schema generation.
- Selected Luxon for deterministic, timezone-aware scheduling.
- Excluded frontend development to focus on assignment requirements.

### Next Stage
Dataset analysis, entity definitions, normalization, repository implementation and deterministic clock configuration.

## Stage 2 — Dataset Analysis and Repository Implementation

**Date:** December 18, 2026

### Implementation

- Defined TypeScript entities matching the supplied dataset.
- Implemented an indexed, in-memory data repository.
- Implemented deterministic application time using meta.json.
- Added ID, name and date normalization utilities.
- Implemented timezone-aware datetime comparisons and session overlap detection.
- Implemented JSONL action logging with unique action identifiers.
- Added defensive copying to prevent accidental state mutations.
- Implemented dataset restoration and action log clearing.

### Data Findings

- 69 session records contain 68 unique sessions because S057 is duplicated.
- Progress entry L010 contains an inconsistent lowercase student ID.
- Several progress dates use DD/MM/YYYY instead of ISO format.
- Student names contain inconsistent whitespace and capitalization.
- Session timestamps use multiple timezone offsets.
- ST015 has no roadmap.
- ST013 has paused programme status.
- P004 is linked to multiple students, while ST008 has multiple linked parents.
- Some session records contain confidential internal notes.
- Several FAQ entries contain conflicting historical policies.

### Engineering Decisions

- Preserved original JSON files without modification.
- Normalized inconsistent records during repository initialization.
- Used Map-based indexing for efficient entity lookup.
- Preserved original session timestamps while comparing absolute instants.
- Deduplicated identical records and rejected conflicting duplicates.
- Used temporary action logs for isolated unit tests.
- Deferred authorization and business rules to the service layer.

### Testing

Added 36 tests covering normalization, deterministic time, repository behaviour, dataset anomalies and action logging.

### Next Stage

Centralized authorization, request validation, structured errors and privacy-safe response serializers.


## Stage 3 — Authorization, Validation and Privacy

### Implementation

- Implemented centralized application errors and consistent response envelopes.
- Defined Zod validation schemas for all eight tools.
- Implemented caller identity and role verification.
- Implemented relationship-based student and session authorization.
- Added centralized validation and authorization middleware.
- Implemented privacy-safe response serializers.
- Added structured error handling without exposing internal application details.

### Security Decisions

- Teens can access only their own student records.
- Parents can access only their verified linked children.
- Coaches can access only their assigned students.
- Parent and coach relationships are verified in both directions.
- Internal FAQs are restricted to coaches.
- Raw internal session notes are excluded from all tool responses.
- Explicit field allowlisting is used instead of blacklisting.
- Unexpected request fields and unsupported roles are rejected.
- Caller identity is trusted only within the authenticated-app boundary specified by the assignment.

### Testing

Added 45 tests covering authorization, role impersonation, argument validation, privacy-safe serialization, confidential notes and prompt-injection exposure.

### Next Stage

Implement the five read-only tools and integrate them with the centralized security layer.

## Stage 4 — Read-Only Tool Implementation

### Implementation

- Implemented list_students with authorized, case-insensitive name filtering.
- Implemented get_roadmap with missing-data handling.
- Implemented list_sessions with deterministic chronological filtering.
- Implemented get_progress with inclusive date ranges.
- Implemented search_faqs with keyword matching, synonym normalization and fuzzy search.
- Implemented latest-policy selection using FAQ update dates.
- Connected all five read-only tools to the Express API.
- Implemented centralized tool dispatch through the registry.

### Engineering Decisions

- Authorization is enforced before returning student information.
- Ambiguous student searches return all authorized matches.
- Session classification uses absolute timestamps rather than stored status alone.
- Future cancelled sessions are excluded from upcoming sessions.
- Missing roadmaps produce explicit not_found errors.
- FAQ audience restrictions are applied before relevance ranking.
- Superseded FAQ policies are excluded from search candidates.
- Unsupported FAQ queries are rejected rather than answered using an arbitrary match.
- Read-only calls do not create action log entries.

### Testing

Added 48 tests covering supplied sample contracts, HTTP authorization, privacy, session classification, progress filtering and FAQ relevance.

### Next Stage

Implement reschedule_session, escalate_to_coach and log_feedback with business-rule enforcement, concurrency protection and audit logging.



## Stage 5 — Action Tools and Business Rules

### Implementation

- Implemented reschedule_session, escalate_to_coach and log_feedback.
- Centralized scheduling policies based on the latest supplied FAQs.
- Implemented minimum notice and monthly rescheduling limits.
- Implemented timezone-aware winter break restrictions.
- Added student and mentor scheduling conflict detection.
- Added unique task and feedback identifiers.
- Implemented serialized mutations using a mutex.
- Connected all eight tools to the centralized tool registry.

### Engineering Decisions

- All action tools enforce resource authorization before execution.
- Rescheduling limits are counted per student across authorized callers.
- Only successful rescheduling actions consume the monthly quota.
- Past, cancelled and completed sessions cannot be rescheduled.
- Paused students cannot reschedule sessions but can submit feedback or request coach assistance.
- Scheduling conflict errors do not reveal other students' information.
- Action logging occurs before committing the validated session mutation.
- Escalations are assigned using verified coach relationships.
- No external messages or notifications are sent.

### Testing

Added tests for successful actions, unauthorized mutations, invalid scheduling dates, notice boundaries, monthly limits, booking conflicts, unique identifiers and concurrency protection.

### Next Stage

Implement GET /tools, model-oriented tool descriptions, JSON argument schemas and POST /reset.


## Stage 6 — Tool Discovery, Reset and State Consistency

### Implementation

- Implemented GET /tools for discovering all eight assistant tools.
- Created model-oriented tool descriptions with usage guidance and ambiguity handling.
- Generated JSON argument schemas directly from Zod validation schemas.
- Added argument-level descriptions, required fields and validation constraints.
- Implemented POST /reset to restore the original dataset and clear action logs.
- Integrated reset with the shared mutation mutex.
- Resolved inconsistent session and action-log state across server restarts.

### Engineering Decisions

- Zod schemas serve as the single source of truth for argument validation and tool discovery.
- Read-only and state-changing operations are explicitly distinguished in tool descriptions.
- Administrative endpoints are excluded from assistant tool discovery.
- The application uses ephemeral state to maintain deterministic evaluation behaviour.
- Server restarts restore the original dataset and clear previous action records.
- Original JSON files remain immutable.
- Integration tests use independent repositories and temporary action logs.

### Testing

Added 21 integration tests covering:

- Tool discovery and schema contracts.
- Required and optional arguments.
- Administrative endpoint exclusion.
- Session restoration.
- Action log cleanup.
- Repeated resets.
- Original dataset preservation.
- Monthly rescheduling allowance restoration.

### Known Limitations

- Application state is not persisted across server restarts.
- Reset is intended for the assignment evaluator and is not production-authenticated.
- Filesystem and in-memory mutations are serialized but are not crash-atomic transactions.
- Custom Zod refinements remain runtime validation constraints.

### Next Stage

Comprehensive testing, privacy auditing, sample-call verification, coverage analysis and final debugging.

## Stage 7 — Comprehensive Testing and Verification

### Verification Results

Successfully executed:

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:coverage`

### Test Results

- Test files: 17 passed out of 17
- Total tests: 190 passed out of 190
- Failed tests: 0
- Test execution duration: 2.19 seconds
- TypeScript validation: Passed
- Production compilation: Passed

### Code Coverage

| Metric | Coverage |
|---|---:|
| Statements | 94.87% |
| Branches | 85.41% |
| Functions | 97.81% |
| Lines | 94.78% |

### Verified Areas

- Role-based authorization and student-level access control.
- Response serialization and private-field exclusion.
- Dataset normalization and duplicate handling.
- Read-only assistant tools.
- Action tools and successful-action logging.
- Rescheduling constraints and monthly limits.
- FAQ relevance, policy precedence and audience restrictions.
- Tool discovery and JSON Schema generation.
- Reset behaviour and original dataset preservation.
- Mutation serialization using a mutex.
- Supplied read-only sample calls.

### Remaining Limitations

Some defensive error-handling branches remain uncovered. Passing the local test suite does not guarantee passing every external evaluator test.

### Outcome

The application successfully passed local compilation, testing and coverage verification. The project is ready for final documentation and submission preparation.


## Final End-to-End Audit

**Date:** 18 December 2026

Implemented a standalone HTTP audit script at `scripts/final-audit.mjs` to validate the running service independently of the existing Vitest integration suite.

### Results

- HTTP audit checks: 31/31 passed.
- Official sample calls: 8/8 passed.
- Automated tests: 190/190 passed.
- Combined test and audit executions: 221 passed.
- Observed failures: 0.

### Verified Behaviour

- All eight official tool response contracts.
- Unauthorized access rejection.
- Caller identity and role validation.
- Private-field exclusion.
- Current FAQ policy selection.
- Successful-action logging.
- Rejected-action isolation.
- Session mutation visibility.
- Tool discovery.
- Dataset reset and action log cleanup.

### Limitations

Local test success does not guarantee hidden evaluator performance. Coverage does not establish the absence of all security vulnerabilities.