import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as portal from '../../src/services/adminPortalService';
import * as sessions from '../../src/services/authSessionService';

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
    const familyId = sessions.createSessionFamily(db, learnerId);
    const courseId = Number(db.prepare(`
      INSERT INTO courses (slug, title, description, lecturer_id, is_demo, is_published)
      VALUES ('admin-managed-course', 'Admin managed course', 'Description', ?, 0, 0)
    `).run(lecturerId).lastInsertRowid);

    expect(portal.updateUserAccess(db, adminId, learnerId, 'lecturer', 'active', 'Trusted instructor invited by admin.')).toEqual({ ok: true, changed: true });
    expect(db.prepare('SELECT revoked_at FROM auth_session_families WHERE id=?').get(familyId).revoked_at).not.toBeNull();
    expect(portal.updateUserAccess(db, adminId, adminId, 'learner', 'active')).toEqual({ ok: false, reason: 'self_change' });
    expect(portal.updateUserAccess(db, adminId, learnerId, 'root', 'active')).toEqual({ ok: false, reason: 'not_found' });
    expect(portal.setCoursePublished(db, adminId, courseId, true)).toBe(true);
    expect(portal.updateSetting(db, adminId, 'platform_tagline', 'Admin managed tagline')).toBe(true);
    expect(portal.updateSetting(db, adminId, 'ai_monthly_quota', '1000')).toBe(false);

    expect(portal.listUsers(db).find((user) => user.id === learnerId).role_code).toBe('lecturer');
    expect(db.prepare('SELECT title,message,target_url FROM notifications WHERE user_id=?').get(learnerId)).toMatchObject({ title: 'Bạn đã được cấp quyền giảng viên', target_url: '/lecturer/notifications' });
    expect(portal.listCourses(db).find((course) => course.id === courseId).is_published).toBe(1);
    expect(portal.getDashboard(db).summary).toMatchObject({ users: 3, publishedCourses: 7, auditEvents: 3 });
    expect(portal.listAuditLogs(db).map((event) => event.action_key)).toEqual([
      'setting.updated', 'course.publication.updated', 'user.access.updated'
    ]);
  });

  it('creates audited single-use Lecturer invitation links and provisions the invited Lecturer', () => {
    db = initializeDatabase(':memory:').db;
    const adminId = makeUser('admin', 'inviter@test.local', 'Inviting Admin');
    const invite = portal.createLecturerInvitation(db, adminId, { fullName: 'Trusted Lecturer', email: 'trusted@example.test' });
    expect(invite).toMatchObject({ ok: true, email: 'trusted@example.test', fullName: 'Trusted Lecturer', expiresInDays: 7 });
    expect(portal.getLecturerInvitation(db, invite.token)).toMatchObject({ email: invite.email, full_name: invite.fullName });
    expect(portal.createLecturerInvitation(db, adminId, { fullName: 'Duplicate', email: invite.email })).toEqual({ ok: false, reason: 'invitation_exists' });
    const accepted = portal.acceptLecturerInvitation(db, invite.token, 'secure-invitation-password');
    expect(accepted.ok).toBe(true);
    expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(accepted.userId).code).toBe('lecturer');
    expect(portal.getLecturerInvitation(db, invite.token)).toBeNull();
    expect(portal.acceptLecturerInvitation(db, invite.token, 'secure-invitation-password')).toEqual({ ok: false, reason: 'invalid_invitation' });
    expect(db.prepare("SELECT COUNT(*) count FROM audit_logs WHERE action_key IN ('lecturer.invitation.created','lecturer.invitation.accepted')").get().count).toBe(2);
  });
});

describe('Admin lecturer upgrade request decisions', () => {
  let db;
  afterEach(() => { if (db?.open) db.close(); db = null; });
  function makeUser(roleCode, email, fullName) {
    const roleId = db.prepare('SELECT id FROM roles WHERE code=?').get(roleCode).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    return Number(db.prepare('INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id) VALUES(?,?,?,?,?)')
      .run(email, 'test-hash', fullName, roleId, tierId).lastInsertRowid);
  }
  function requestFor(userId) {
    return Number(db.prepare("INSERT INTO lecturer_upgrade_requests(user_id,status) VALUES(?,'pending')").run(userId).lastInsertRowid);
  }
  function init() { db = initializeDatabase(':memory:').db; }

  it('searches, filters and paginates real upgrade requests and reports counts', () => {
    init();
    const first = makeUser('learner', 'first@example.test', 'First Learner');
    const second = makeUser('learner', 'second@example.test', 'Second Learner');
    requestFor(first);
    const secondRequest = requestFor(second);
    db.prepare("UPDATE lecturer_upgrade_requests SET status='rejected', rejection_reason='Incomplete application' WHERE user_id=?").run(second);
    const pending = portal.listLecturerUpgradeRequests(db, { status: 'pending', q: 'first@', sort: 'newest' });
    expect(pending.total).toBe(1);
    expect(pending.requests[0]).toMatchObject({ user_id: first, email: 'first@example.test', status: 'pending' });
    expect(portal.getLecturerRequestSummary(db)).toMatchObject({ pending: 1, rejected: 1, approved: 0, total: 2 });
    expect(portal.getLecturerUpgradeRequest(db, secondRequest).rejection_reason).toBe('Incomplete application');
    expect(() => portal.listLecturerUpgradeRequests(db, { status: 'all' })).toThrow(portal.LecturerRequestQueryError);
  });

  it('paginates and sorts request rows in SQL by submission time', () => {
    init();
    const insert = db.prepare(`
      INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id)
      VALUES(?, 'hash', ?, (SELECT id FROM roles WHERE code='learner'), (SELECT id FROM subscription_tiers WHERE code='free'))
    `);
    const createRequest = db.prepare("INSERT INTO lecturer_upgrade_requests(user_id,status,submitted_at) VALUES(?,'pending',?)");
    for (let i = 0; i < 12; i += 1) {
      const userId = Number(insert.run(`page-${i}@example.test`, `Page Learner ${i}`).lastInsertRowid);
      createRequest.run(userId, `2026-01-${String(i + 1).padStart(2, '0')} 10:00:00`);
    }
    const newest = portal.listLecturerUpgradeRequests(db, { sort: 'newest', page: '1' });
    const oldestPage2 = portal.listLecturerUpgradeRequests(db, { sort: 'oldest', page: '2' });
    expect(newest).toMatchObject({ total: 12, totalPages: 2, page: 1 });
    expect(newest.requests).toHaveLength(10);
    expect(newest.requests[0].full_name).toBe('Page Learner 11');
    expect(oldestPage2.requests).toHaveLength(2);
    expect(oldestPage2.requests[0].full_name).toBe('Page Learner 10');
  });

  it('approves only a pending active Learner and records role, admin, audit and notification atomically', () => {
    init();
    const admin = makeUser('admin', 'admin@example.test', 'Admin');
    const learner = makeUser('learner', 'learner@example.test', 'Learner');
    const request = requestFor(learner);
    expect(portal.decideLecturerUpgradeRequest(db, admin, request, 'approve')).toMatchObject({ ok: true, status: 'approved', userId: learner });
    expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(learner).code).toBe('lecturer');
    expect(portal.getLecturerUpgradeRequest(db, request)).toMatchObject({ status: 'approved', reviewed_by: admin });
    expect(db.prepare("SELECT action_key FROM audit_logs WHERE target_id=?").get(String(request)).action_key).toBe('lecturer_upgrade.approved');
    expect(db.prepare("SELECT type,target_url FROM notifications WHERE user_id=?").get(learner)).toMatchObject({ type: 'lecturer_upgrade', target_url: '/lecturer/notifications' });
    expect(portal.decideLecturerUpgradeRequest(db, admin, request, 'approve')).toMatchObject({ ok: false, reason: 'not_pending' });
    expect(portal.decideLecturerUpgradeRequest(db, admin, 99999, 'approve')).toMatchObject({ ok: false, reason: 'not_found' });
  });

  it('requires a rejection reason, retains Learner role and allows another pending request after rejection', () => {
    init();
    const admin = makeUser('admin', 'admin@example.test', 'Admin');
    const learner = makeUser('learner', 'learner@example.test', 'Learner');
    const request = requestFor(learner);
    expect(portal.decideLecturerUpgradeRequest(db, admin, request, 'reject', '   ')).toMatchObject({ ok: false, reason: 'reason_required' });
    expect(portal.decideLecturerUpgradeRequest(db, admin, request, 'reject', 'Please add relevant experience.')).toMatchObject({ ok: true, status: 'rejected' });
    expect(portal.getLecturerUpgradeRequest(db, request).rejection_reason).toBe('Please add relevant experience.');
    expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(learner).code).toBe('learner');
    expect(db.prepare('SELECT message FROM notifications WHERE user_id=?').get(learner).message).toContain('Please add relevant experience.');
    const newRequest = requestFor(learner);
    expect(portal.getLecturerUpgradeRequest(db, newRequest).status).toBe('pending');
  });

  it('rolls back role, request and audit writes when notification persistence fails', () => {
    init();
    const admin = makeUser('admin', 'admin@example.test', 'Admin');
    const learner = makeUser('learner', 'learner@example.test', 'Learner');
    const request = requestFor(learner);
    db.exec(`CREATE TRIGGER fail_upgrade_notification BEFORE INSERT ON notifications WHEN NEW.type='lecturer_upgrade' BEGIN SELECT RAISE(ABORT, 'notification unavailable'); END;`);
    expect(() => portal.decideLecturerUpgradeRequest(db, admin, request, 'approve')).toThrow(/notification unavailable/);
    expect(portal.getLecturerUpgradeRequest(db, request).status).toBe('pending');
    expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(learner).code).toBe('learner');
    expect(db.prepare("SELECT COUNT(*) count FROM audit_logs WHERE action_key LIKE 'lecturer_upgrade.%'").get().count).toBe(0);
  });
});
