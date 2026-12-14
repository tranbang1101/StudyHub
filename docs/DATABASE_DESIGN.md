# Thiết kế Cơ sở dữ liệu (DATABASE DESIGN)

## 1. Công nghệ & Vị trí lưu trữ

- **Hệ quản trị:** SQLite (driver `better-sqlite3`).
- **Đường dẫn mặc định:** `data/studyhub.db` (tự động khởi tạo khi chạy ứng dụng hoặc `npm run db:init`).
- **PRAGMA bật sẵn:** `foreign_keys = ON`, `journal_mode = WAL` (cho file database).
- **Quy tắc bảo toàn dữ liệu:** File database local (`data/*.db`) được loại trừ trong `.gitignore`. Migration và seed chạy theo phiên bản trong transaction, không xóa hoặc ghi đè dữ liệu hiện có.

## 2. Lược đồ hiện tại (Giai đoạn 0 — Migration `001_initial_schema`)

### 2.1. Bảng quản lý phiên bản
- `schema_migrations (version PK, name, applied_at)`
- `seed_history (version PK, name, applied_at)`

### 2.2. Bảng nghiệp vụ nền tảng
1. **`roles`**: `id` (PK), `code` (UNIQUE NOT NULL), `name` (NOT NULL), `description`, `created_at`
   - Giá trị seed: `learner`, `lecturer`, `admin`.
2. **`subscription_tiers`**: `id` (PK), `code` (UNIQUE NOT NULL), `name` (NOT NULL), `description`, `is_active` (CHECK `0|1`), `created_at`
   - Giá trị seed: `free`, `premium`.
3. **`users`**: `id` (PK), `email` (UNIQUE NOT NULL), `password_hash` (NOT NULL), `full_name` (NOT NULL), `role_id` (FK -> `roles.id`), `subscription_tier_id` (FK -> `subscription_tiers.id`), `status` (`active|inactive|suspended`), `created_at`, `updated_at`
   - Indexes: `idx_users_email`, `idx_users_role_id`, `idx_users_tier_id`.
4. **`user_profiles`**: `user_id` (PK, FK -> `users.id` ON DELETE CASCADE), `avatar_url`, `bio`, `language` (`vi|en`), `updated_at`
5. **`system_settings`**: `key` (PK), `value` (NOT NULL), `description`, `updated_at`
   - Giá trị seed: `platform_name`, `platform_tagline`, `default_language`.

## 3. Sơ đồ quan hệ (ERD — Giai đoạn 0)

```mermaid
erDiagram
  roles ||--o{ users : "has role"
  subscription_tiers ||--o{ users : "has tier"
  users ||--|| user_profiles : "has profile"
```

> Schema hiện đã mở rộng qua các migration 002–006. Nội dung demo được gắn cờ minh họa; các bảng dữ liệu người dùng dùng khóa ngoại và ràng buộc phù hợp.


## 4. Phase 5 lecturer schema extension (Migration `003_lecturer_portal`)

- `courses.lecturer_id` references `users.id` with `ON DELETE SET NULL`; a lecturer can manage only courses assigned to that account. Existing demo courses stay unowned.
- `lessons.video_url` stores an optional http/https lesson video URL.
- `course_materials.resource_url` stores an optional HTTPS external source or a same-origin static path such as `/materials/...`; `file_label` is descriptive metadata and does not imply an uploaded file.
- Learner rosters derive from `course_enrollments`; completed lesson counts derive from `lesson_progress` joined through course modules.


## 5. Phase 6 audit schema (Migration `004_admin_audit`)

- `audit_logs` stores optional actor reference, action key, target type/id, summary, structured JSON details and timestamp. Deleting an account preserves its audit rows by setting the actor reference to null.
- Application routes expose no edit/delete operation for audit rows. Indexes support recent-event and actor lookups.

## 6. AI workspace schema (Migration `005_ai_workspace`)

- `ai_conversations` belongs to one `users.id` and cascades on account deletion. Index `idx_ai_conversations_user_updated` supports the private conversation list.
- `ai_messages` belongs to one conversation, cascades on deletion, and only permits the `user` and `assistant` roles. `idx_ai_messages_conversation` orders history by message id.
- Attachments are not implemented; the workspace currently accepts text prompts only.

## 7. Session schema (Migration `006_sqlite_sessions`)

- `sessions` stores Express session id, serialized session data and an absolute `expires_at` timestamp. Expired sessions are ignored when read and periodically removed during writes.
- Session records use a separate SQLite table from user-facing product data and are deleted during logout/session regeneration.

## 8. Course discovery taxonomy (Migration `007_course_categories`)

- `course_categories` stores a stable public slug and display name. `courses.category_id` is nullable and uses `ON DELETE SET NULL`, so existing courses remain intact if a category is removed.
- Migration `007` assigns the existing `hoc-tap-chu-dong` and `ky-nang-doc-hieu` sample courses to content-matching categories. It does not change publication status or other course data.
- Indexes `idx_courses_category_public_date` and `idx_courses_public_date` support category filtering and public catalog ordering. Discovery only returns `courses.is_published = 1`; instructor, lesson count and category are read via joins/one aggregate subquery.
- Ratings, student counts, duration and cover-image URLs are not present in the schema and are not represented as real course data.

## 9. Public lecturer pages and previews (Migration 008_public_lecturers_and_previews)

- lecturer_public_profiles contains explicit public display fields and requires is_public = 1; its default is private. It does not copy email or account profile data into public queries.
- lecturer_expertise, lecturer_skills, and lecturer_experiences store lecturer-supplied public profile attributes; each experience also requires explicit is_public = 1.
- lecturer_follows stores learner-to-lecturer relationships with a unique (learner_id, lecturer_id) constraint. Application authorization permits only Learners to change follows.
- lessons.is_preview defaults to 0; the public preview route selects lesson content only when the lesson belongs to a published course and has preview explicitly enabled.
- The current schema has no course review/rating, achievements/education, learning outcomes, requirements, audience, course duration, or separate resource-publication flag. Unsupported data is not invented. Public profile authoring is not yet available. Learner requests remain pending and never change roles automatically.

## 10. Lecturer upgrade requests (Migration 009)

- Migration 009 created lecturer_upgrade_requests with status and reviewer/timestamp fields. A partial unique index permits only one pending request per user. The public endpoint accepts only active Learner accounts and does not assign the Lecturer role. Migration 010 adds rejection_reason. Admin decisions are recorded through the existing audit_logs and notifications tables.

## 11. Upgrade request decisions (Migration 010)

- Adds nullable rejection_reason and an index on request status/submission time without deleting or rewriting existing requests.
- Approval and rejection update this table together with the account role where applicable, audit log, and user notification in one transaction.

## 12. Website / Portal session handoff (Migration 011)

- `auth_session_families` links the host-specific Express sessions created for one browser login flow. Revoking a family invalidates the corresponding Website and Portal sessions on their next request.
- `auth_handoff_tokens` stores only a SHA-256 hash of a random, short-lived, single-use token. The token carries an allow-listed Portal return path; raw tokens are never persisted.
- The Portal consumes the token only when the request Origin matches the configured Website origin and the current account remains active with a role allowed for that target.
- Session cookies remain host-only. No parent-domain cookie is shared between the local Website and Portal hosts.

## 13. Learner assessment and consultation (Migrations 012-013)

- `learner_learning_profiles` stores learner-entered goals and study context keyed to the existing account; rows cascade with account deletion and are never returned from public routes.
- `course_assessment_questions` associates authored questions with a course, including JSON answer options, server-only correct option, explanation, topic, difficulty and publish state. Lecturer writes require course ownership.
- `course_assessment_attempts` stores a per-user/per-course submitted answer snapshot, score, consultation state/text, validated published-course recommendation IDs and submission timestamp. Migration 013 adds `ai_consented_at` without rewriting prior rows.
- Assessment questions are not seeded as generic filler. Seeds `003_real_study_course_content` and `004_four_sourced_courses` add only authored, course-specific questions for six sourced StudyHub study courses; all other courses require an authorized Lecturer to publish at least five questions. The free assessment only includes published questions for its selected published course.
- Enrollment is checked in the learner service and requires a completed attempt while a valid question set remains published; existing enrolled learners retain access.
- AI context includes learner-entered study fields, answer outcomes and the current published course catalog. Stored recommendations resolve only to currently published courses. Provider errors do not create substitute advice.
