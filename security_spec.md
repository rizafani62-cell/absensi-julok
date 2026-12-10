# Security Specification — Cloud Hadeer

## Data Invariants
1. **User Profile Ownership & Role Integrity**: Users may only read or modify their own profile document `/users/{userId}` where `userId == request.auth.uid`. `uid`, `email`, `role` (`'Guru'`), and `createdAt` are immutable after creation.
2. **Attendance Record Ownership & Temporal Integrity**: Every `/attendanceRecords/{recordId}` belongs strictly to `uid == request.auth.uid`, requires `createdAt == request.time` on create, and prevents modifying `uid`, `date`, `monthKey`, or `createdAt` on update.
3. **Teaching Schedule State Machine**: `/teachingSchedules/{scheduleId}` belongs strictly to `uid == request.auth.uid`. Once `status == 'selesai'`, non-admin clients cannot revert or alter `status` away from `'selesai'`.
4. **Student Roster & Scan Isolation**: `/students/{studentId}` (`ownerId`) and `/studentAttendances/{entryId}` (`recordedBy`) are strictly scoped to the authenticated, email-verified teacher (`request.auth.uid`) with exact 10-digit NISN (`^\d{10}$`) validation.
5. **Notification Isolation**: `/notifications/{notifId}` can only be read, created, marked read, or deleted by `uid == request.auth.uid`.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated Write**: Creating `/attendanceRecords/rec1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Creating `/users/{uid}` when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **UID Spoofing**: Creating `/attendanceRecords/rec1` with `uid: "other_user_uid"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Creating `/users/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Role Self-Escalation**: Updating `/users/{uid}` changing `role` to `"Admin"` -> `PERMISSION_DENIED`.
6. **Immutable Timestamp Tampering**: Creating `/teachingSchedules/s1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/students/long_invalid_id_with_spaces_or_1500_chars` -> `PERMISSION_DENIED`.
8. **Cross-Tenant PII Read**: Reading `/users/otherUid` while authenticated as `userA` -> `PERMISSION_DENIED`.
9. **Blanket List Query Scraping**: Listing `/attendanceRecords` without `where('uid', '==', auth.uid)` -> `PERMISSION_DENIED`.
10. **Terminal State Bypass**: Updating `/teachingSchedules/s1` from `status: 'selesai'` back to `status: 'proses'` -> `PERMISSION_DENIED`.
11. **Invalid NISN Format**: Creating `/students/st1` with `nisn: "12345"` (not 10 digits) -> `PERMISSION_DENIED`.
12. **Type/Size Exhaustion**: Updating `/users/{uid}` with `displayName` of 500 chars or boolean type -> `PERMISSION_DENIED`.
