# JalSetu Firestore Security Specification

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read or modified by that exact authenticated user (`request.auth.uid == userId`) or an admin, and cannot self-assign `role: 'admin'`.
2. A supplier listing at `/suppliers/{supplierId}` can only be created with `verified: false` unless created/updated by an admin, and `ownerUid` must match `request.auth.uid` on create (except admin-seeded listings).
3. A review at `/suppliers/{supplierId}/reviews/{reviewId}` cannot exist without an existing parent supplier document at `/suppliers/{supplierId}`, and `authorUid` must equal `request.auth.uid`.
4. A delivery order at `/orders/{orderId}` must reference an existing supplier (`exists(/databases/$(database)/documents/suppliers/$(incoming().supplierId))`), start in `status: 'requested'`, and belong to `request.auth.uid`.
5. Terminal order/subscription states (`delivered`, `cancelled`, `rejected`, `completed`) cannot be overwritten by customers or suppliers; only admins can correct terminal states.
6. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Attempt to create `/orders/o1` with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
2. **Self-Admin Role Escalation**: Attempt to create `/users/u1` with `role: 'admin'` -> `PERMISSION_DENIED`.
3. **PII Cross-User Read**: Attempt by user `u2` to `get` `/users/u1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Supplier**: Attempt to create `/suppliers/s1` with extra ghost field `isFeatured: true` -> `PERMISSION_DENIED`.
5. **Unverified Supplier Self-Verification**: Non-admin owner attempts to update `verified: true` on `/suppliers/s1` -> `PERMISSION_DENIED`.
6. **Orphaned Order Creation**: Attempt to create `/orders/o1` referencing non-existent `supplierId: 'ghost_shop'` -> `PERMISSION_DENIED`.
7. **Status Shortcutting on Order Create**: Attempt to create `/orders/o1` directly with `status: 'delivered'` -> `PERMISSION_DENIED`.
8. **Terminal State Tampering**: Customer attempts to change `/orders/o1` from `status: 'delivered'` back to `'requested'` -> `PERMISSION_DENIED`.
9. **ID Poisoning Attack**: Attempt to create `/orders/` with a 500-character document ID containing invalid characters -> `PERMISSION_DENIED`.
10. **Client Timestamp Spoofing**: Attempt to create `/orders/o1` with `createdAt` set to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Blanket Query Scraping on Orders**: Non-admin user executes an unfiltered `list` on `/orders` without matching `customerUid` or `supplierOwnerUid` -> `PERMISSION_DENIED`.
12. **Orphaned Review Creation**: Attempt to create `/suppliers/non_existent/reviews/r1` -> `PERMISSION_DENIED`.
