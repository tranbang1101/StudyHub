import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as portal from '../../src/services/adminPortalService';

describe('Admin Portal access changes and audit trail', () => {
  let db;
  afterEach(() => {
    if (db && db.open) db.close();
    db = null;
  });

  function makeUser(roleCode, email, fullName) {
    const roleId = db.prepare('SELECT id FROM roles WHERE code = ?').get(roleCode).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id)
      VALUES (?, 'test-hash', ?, ?, ?)
    `).run(email, fullName, roleId, tierId);
    return Number(result.lastInsertRowid);
  }

  it('updates account access, course publication and existing settings with audit entries', () => {
    db = initializeDatabase(':memory:').db;
    const adminId = makeUser('admin', 'admin@test.local', 'Admin One');
    const learnerId = makeUser('learner', 'learner@test.local', 'Learner One');
    const lecturerId = makeUser('lecturer', 'lecturer@test.local', 'Lecturer One');
    const courseId = Number(db.prepare(`
      INSERT INTO courses (slug, title, description, lecturer_id, is_demo, is_published)
      VALUES ('admin-managed-course', 'Admin managed course', 'Description', ?, 0, 0)
    `).run(lecturerId).lastInsertRowid);

    expect(portal.updateUserAccess(db, adminId, learnerId, 'lecturer', 'active')).toEqual({ ok: true, changed: true });
    expect(portal.updateUserAccess(db, adminId, adminId, 'learner', 'active')).toEqual({ ok: false, reason: 'self_change' });
    expect(portal.updateUserAccess(db, adminId, learnerId, 'root', 'active')).toEqual({ ok: false, reason: 'not_found' });
    expect(portal.setCoursePublished(db, adminId, courseId, true)).toBe(true);
    expect(portal.updateSetting(db, adminId, 'platform_tagline', 'Admin managed tagline')).toBe(true);
    expect(portal.updateSetting(db, adminId, 'ai_monthly_quota', '1000')).toBe(false);

    expect(portal.listUsers(db).find((user) => user.id === learnerId).role_code).toBe('lecturer');
    expect(portal.listCourses(db).find((course) => course.id === courseId).is_published).toBe(1);
    expect(portal.getDashboard(db).summary).toMatchObject({ users: 3, publishedCourses: 3, auditEvents: 3 });
    expect(portal.listAuditLogs(db).map((event) => event.action_key)).toEqual([
      'setting.updated', 'course.publication.updated', 'user.access.updated'
    ]);
  });
});
