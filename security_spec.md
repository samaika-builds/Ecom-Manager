# Ecom Manager Security Specification

## 1. Data Invariants
1. Every document lives under `/users/{userId}/...` and carries an immutable `ownerId` strictly equal to both `{userId}` and `request.auth.uid`.
2. Writes require an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. Every single-document ID path segment (`userId`, `storeId`, `productId`, `actionId`, `snapshotId`) matches `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. Products, Actions, and Snapshots must reference an existing parent store document under `/users/{userId}/stores/{storeId}` owned by the same user.
5. `StoreConfig.subMetrics` strictly contains only the 16 fixed gear sub-metric keys, each numeric within `[0, 100]`.
6. `ActionItem.status` enforces terminal state locking: once `applied` or `dismissed`, no subsequent update is permitted.
7. `GearSnapshot` records are strictly append-only (immutable once created; only deletion by owner allowed).
8. All `createdAt` and `updatedAt` fields must equal `request.time`; `ownerId`, `storeId`, and `createdAt` are immutable on update.
9. All `list` rules enforce `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.
10. No PII (email, phone, physical address) is stored in any Firestore collection.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user store read**: User B attempts `get /users/userA/stores/main` -> `PERMISSION_DENIED`.
2. **Owner spoofing on create**: User A creates `/users/userA/stores/main` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
3. **Unverified email write**: User with `email_verified: false` attempts to write a store -> `PERMISSION_DENIED`.
4. **Shadow/Ghost field injection**: Payload adds `isAdmin: true` to `StoreConfig` -> `PERMISSION_DENIED`.
5. **Poisoned document ID**: Creating `/users/userA/products/<150-char-junk>` -> `PERMISSION_DENIED`.
6. **Orphaned product creation**: Product references non-existent `storeId: "ghost-store"` -> `PERMISSION_DENIED`.
7. **Out-of-bounds score**: `listingScore: 150` or `pricingOptimum: 20` -> `PERMISSION_DENIED`.
8. **Forged client timestamp**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable owner tampering**: Update changes `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Terminal state resurrection**: Update attempts to change `ActionItem.status` from `applied` back to `open` -> `PERMISSION_DENIED`.
11. **Snapshot tampering**: Update attempts to modify `GearSnapshot.overallScore` -> `PERMISSION_DENIED`.
12. **Unscoped list scraping**: User B attempts `list /users/userA/products` -> `PERMISSION_DENIED`.
