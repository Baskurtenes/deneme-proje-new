# CLAUDE.md

## Fast Authentication Implementation Workflow

For authentication/security work in this repository:

- First inspect the existing codebase before changing anything.
- Implement the required authentication features completely before teaching them to me.
- Prefer the simplest beginner-friendly NestJS implementation that works correctly.
- Do not introduce unnecessary abstractions, patterns, libraries, or complicated architecture.
- Preserve the existing project structure and coding style when reasonable.
- Fix existing code only where necessary for authentication to work correctly.
- Do not refactor unrelated CRUD or relation code.

The implementation target is:

1. Authentication basics
   - password field
   - bcrypt hash on user creation/update when needed
   - bcrypt compare on login
   - LoginDto
   - AuthenticationModule
   - AuthenticationController
   - AuthenticationService
   - JWT generation
   - simple accessToken response

2. JWT protection
   - verify JWT
   - JwtAuthGuard or equivalent simple guard
   - protect application endpoints
   - keep login/public endpoints accessible
   - attach authenticated payload/user information to request.user

3. Current User
   - create a simple CurrentUser decorator
   - stop accepting authorId from the client for actions that should belong to the logged-in user
   - use authenticated user identity where appropriate

4. Authorization / Roles
   - USER / ADMIN roles
   - role field on User
   - include role in JWT payload
   - Roles decorator
   - RolesGuard
   - demonstrate protected/admin-only endpoint behavior
   - handle 401 vs 403 correctly

Implementation preferences:
- Prefer Bearer access tokens and returning accessToken from login unless the existing codebase already clearly uses another approach.
- Keep DTOs, interfaces, guards and decorators small and understandable.
- Use clear file/folder names.
- Do not commit or push unless I explicitly ask.
- After implementation, run appropriate build/lint/tests or inspect compile errors and fix authentication-related problems.

## Teaching After Implementation

After all authentication implementation is complete:

- Stop modifying code unless I explicitly request a change.
- Teach me what was implemented file by file.
- Start from the overall authentication flow.
- Then explain files in a logical order.
- Explain for a beginner using simple Turkish while keeping technical terms in English.
- Focus on what each important piece does and why it exists.
- Show how data flows at runtime.
- Do not over-explain minor syntax.
- Do not explain the next file until I say "tamam".
- Correct misunderstandings directly.
