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