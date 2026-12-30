# CivicPulse Backend API Contract (Spring Boot + MySQL)

This document aligns the React frontend ([`src/api/endpoints.js`](../src/api/endpoints.js), [`src/api/services.js`](../src/api/services.js)) with the Spring Boot + MySQL backend we will build next.

## Switch Frontend from Mock to Live Backend
Update `.env`:
```env
VITE_USE_MOCK_API=false
VITE_API_BASE_URL=/api/v1
```
`vite.config.js` already proxies `/api` to `http://localhost:8080`.

## Security & Multi-Tenancy Conventions
- Every protected endpoint requires `Authorization: Bearer <JWT>`.
- JWT claims carry `userId`, `role`, and `orgId`. Non-`Administrator` requests are strictly scoped to their `orgId` on the server.
- State-changing complaint updates accept `If-Match: <version>` and return **`409 Conflict`** if optimistic locking fails (`@Version` mismatch).
- Background notifications & image jobs require an `idempotencyKey` to prevent duplicate delivery on retries.

## Endpoints Mapped to the 13 MySQL Entities
Entities: `Organisation`, `User`, `Role`, `Department`, `Ward`, `Complaint`, `Attachment`, `Assignment`, `StatusEvent`, `Comment`, `SLAConfiguration`, `Notification`, `AuditLog`.

| Method | Path | Purpose | Notes |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Authenticate user, return `{ token, user }` | Rate-limited |
| `POST` | `/api/v1/auth/register` | Register Resident account | Validates email/password |
| `GET` | `/api/v1/auth/me` | Fetch current session profile | |
| `GET` | `/api/v1/organisations` | List accessible organisations | Admin sees all |
| `GET` | `/api/v1/departments` | List departments + live workload | Org-scoped |
| `GET` | `/api/v1/wards` | List wards | Org-scoped |
| `GET/PATCH` | `/api/v1/sla-configs` | Read/update SLA target hours | Admin only for write |
| `GET` | `/api/v1/complaints` | Filterable list (`status`, `category`, `ward`, `department`, `q`) | Org-scoped |
| `POST` | `/api/v1/complaints` | Create complaint + tracking ref + enqueue ack job | Returns `201 Created` |
| `PATCH` | `/api/v1/complaints/{id}/status` | Workflow transition (`Submitted → Triaged → Assigned → In Progress → Resolved → Verified \| Reopened`) | Requires `If-Match: <version>`; appends `StatusEvent` & `AuditLog` |
| `POST` | `/api/v1/complaints/{id}/assignments` | Assign officer & department | Appends `Assignment` & `AuditLog` |
| `POST` | `/api/v1/complaints/{id}/comments` | Add comment / inspection note | Org-scoped |
| `POST` | `/api/v1/complaints/{id}/attachments` | Multipart image upload (JPG/PNG/WebP ≤ 5MB) | Stores to S3/MinIO abstraction |
| `POST` | `/api/v1/complaints/{id}/ai-suggestion/review` | Approve or override AI category/urgency | Human approval required |
| `POST` | `/api/v1/complaints/{id}/duplicate-review` | Link as duplicate or keep separate | Never auto-merges/deletes |
| `POST` | `/api/v1/complaints/overdue/reassign` | Bulk reassign SLA-breached issues | Logs single audit event |
| `GET` | `/api/v1/complaints/export` | Stream CSV report | Matches `csvExport.js` columns |
| `POST` | `/api/v1/field-sync/batch` | Replay offline field updates safely | Deduplicates by `idempotencyKey` |
| `POST` | `/api/v1/ai/classify` | Preview AI category & urgency suggestion | Advisory only |
| `GET` | `/api/v1/audit-logs` | Read-only immutable audit history | No PUT/PATCH/DELETE |
| `GET` | `/api/v1/jobs` | Background notification/image jobs | Shows attempts & key |
| `POST` | `/api/v1/jobs/{id}/retry` | Retry failed/retrying job safely | Keeps original idempotency key |

## Administrator management (Spring Boot must allow Administrators only)

| Method | Path | Body |
|---|---|---|
| GET / POST | `/organisations` | `{ name, shortCode, city }` |
| GET / POST | `/departments` | `{ orgId, name, categories[] }` |
| GET | `/users` | returns `id, orgId, name, email, phone, role, department, active` |
| POST | `/users/staff` | `{ role, name, email, phone, orgId, department, temporaryPassword, mustChangePassword, skills?, maxOpenTasks? }` |
| PATCH | `/users/{id}/status` | `{ active }` (never delete) |

The server must repeat every validation, reject duplicates with 409 and a `message`,
hash passwords, and force a password change at first staff login.

## Password change

`POST /auth/change-password` with `{ currentPassword, newPassword }`. Staff cannot use other APIs until they have done this.
