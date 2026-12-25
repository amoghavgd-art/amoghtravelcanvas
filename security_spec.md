# DriftCanvas Security Specification (Phase 0)

## Data Invariants
1. **Default Deny**: All unmatched paths are denied read and write access.
2. **Owner-Only PII Isolation (`/users/{userId}`)**: User profiles contain `email` and may only be read, created, or updated by `request.auth.uid == userId`. Blanket `list` on `/users` is denied.
3. **Itinerary Ownership (`/itineraries/{itineraryId}`)**: Every itinerary belongs strictly to `ownerId == request.auth.uid`. Only the owner can `get`, `list` (enforced via `resource.data.ownerId == request.auth.uid`), `create`, `update`, or `delete`.
4. **Verified Email for Writes**: All write operations require `request.auth.token.email_verified == true`.
5. **Immutable Identity & Timestamps**: `ownerId`, `uid`, and `createdAt` cannot change on update. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Strict Schema & Bounds**: Exact allowlisted keys on create (`hasAll` + `hasOnly`), action-based `affectedKeys().hasOnly(...)` on update, bounded string lengths, `chaosLevel` integer `0..100`, `stops` list size `<= 24` with type check on first element when non-empty.
7. **ID Poisoning Guard**: Every single-doc `get`, `create`, `update`, `delete` enforces `isValidId(id)` matching `^[a-zA-Z0-9_\-]+$` with length `<= 128`.

## Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/itineraries/trip_1`.
2. Authenticated create with `ownerId` spoofed to another user's UID.
3. Shadow create with extra ghost field `isAdmin: true`.
4. Shadow update injecting `role: "admin"` or `isVerified: true`.
5. Unverified email write (`email_verified: false`).
6. Cross-user `get` of `/users/{otherUid}` (PII leak attempt).
7. Unscoped `list` query on `/itineraries` without `where("ownerId", "==", uid)`.
8. Oversized ID poisoning (`/itineraries/${"a".repeat(200)}`).
9. Oversized `title` (`"x".repeat(500)`) exceeding `maxLength: 120`.
10. Invalid `chaosLevel` (`150` or `"high"`).
11. Unbounded `stops` array (`25` items > max `24`) or non-map first element.
12. Client-forged `createdAt` timestamp not equal to `request.time` or mutated `createdAt` / `ownerId` on update.
