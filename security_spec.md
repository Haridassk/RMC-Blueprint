# Concrete OEM Monthly Quality Dashboard — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity**: Every Firestore read and write requires an authenticated user with `request.auth.token.email_verified == true`.
2. **Ownership Integrity**: On `qc_entries` creation, `ownerId` MUST strictly equal `request.auth.uid`. On update, `ownerId`, `testType`, and `createdAt` are immutable.
3. **Plant & Date Constraints**: `plant` must belong to the 5 Concrete OEM plants (`Hoskote`, `Vishwanathapura`, `Sarjapura`, `Bagaluru`, `Madurai`). `date` must match `YYYY-MM-DD` and `month` must match `YYYY-MM`.
4. **Strict Key Allowlists**: Shadow fields (e.g., `isAdmin: true`, `approved: true`) are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **PII Isolation**: `qc_user_access` contains user email addresses and is readable ONLY by verified admins or the matching email owner—never by blanket `isSignedIn()`.
7. **Zero-Cost List Guard**: `allow list` never invokes `get()` or `exists()`, and always filters against `resource.data.ownerId == request.auth.uid` (or bootstrap admin email verified check).
8. **Bounded Arrays & Maps**: `qc_custom_formats.fields` is bounded to `1..15` elements with first-element map type validation; `qc_entries.data` is a map bounded to `<= 20` keys.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Write**: `auth = null`, creating `/qc_entries/e1` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `auth.token.email = "haridass.govt@gmail.com"`, `email_verified = false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: `auth.uid = "u1"`, payload `ownerId = "u2"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: valid `qc_entries` create + ghost key `isSuperAdmin: true` -> `PERMISSION_DENIED`.
5. **Immutable Owner Mutation**: update `qc_entries` changing `ownerId` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: create `qc_entries` with client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
7. **Invalid Plant Injection**: `plant = "UnknownPlant"` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: document ID containing invalid characters or length > 128 (`"bad/id..$"`) -> `PERMISSION_DENIED`.
9. **Oversized String DoW Attack**: `createdBy` length 500 chars (> 160 max) -> `PERMISSION_DENIED`.
10. **PII Blanket Read**: non-admin reading another user's `/qc_user_access/other_user` -> `PERMISSION_DENIED`.
11. **Privilege Escalation**: non-admin creating `/qc_admins/{ownUid}` or `/qc_user_access/{id}` with `role: "Super Admin"` -> `PERMISSION_DENIED`.
12. **Unbounded Array Poisoning**: creating `/qc_custom_formats/f1` with 25 fields (> 15 max) or non-map element -> `PERMISSION_DENIED`.
