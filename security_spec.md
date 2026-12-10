# Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Every unmatched path under `/databases/{database}/documents` is denied (`allow read, write: if false`).
2. **Verified Identity**: All reads and writes require `request.auth != null`, and all writes require `request.auth.token.email_verified == true`.
3. **Owner-Only Isolation**: A user may only read, create, update, or delete `/users/{userId}` and `/users/{userId}/snapshots/{membershipId}` when `userId == request.auth.uid`.
4. **Master Gate**: Subcollection `/users/{userId}/snapshots/{membershipId}` verifies the parent `/users/{userId}` exists and belongs to `request.auth.uid` via `get(...)`.
5. **Strict Schema & Size Bounds**: Every document enforces exact `hasAll(...)` and `hasOnly(...)` keys, string length bounds, ID regexes (`^[a-zA-Z0-9_-]+$`), map size bounds (`items.size() <= 2500`), and `itemCount == items.size()`.
6. **Immutable Ownership & Temporal Integrity**: `uid`, `ownerId`, `membershipId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/uid1/snapshots/12345` (`request.auth == null`).
2. Cross-user `get` by `uid2` on `/users/uid1/snapshots/12345`.
3. Cross-user `list` by `uid2` on `/users/uid1/snapshots`.
4. Unverified email (`email_verified == false`) attempting `create` on `/users/uid1`.
5. Identity spoofing on `create` `/users/uid1/snapshots/12345` with `ownerId: "uid2"`.
6. Ghost/shadow field injection (`isAdmin: true`) on `create` or `update`.
7. Path variable ID poisoning with invalid characters (`membershipId: "../admin"` or 200-char string).
8. Oversized `displayName` (> 80 chars) or `baselineAt` (> 40 chars).
9. Negative or mismatched `itemCount` (`itemCount: -1` or `itemCount != items.size()`).
10. Client-forged timestamp (`createdAt` or `updatedAt` not equal to `request.time`).
11. Mutating immutable `ownerId`, `membershipId`, or `createdAt` on `update`.
12. Creating `/users/uid1/snapshots/12345` when parent `/users/uid1` does not exist.
