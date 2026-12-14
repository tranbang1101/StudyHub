import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as pages from '../../src/services/publicPagesService';

describe('WEB-04–06 public pages', () => {
  let db;
  afterEach(() => { if (db?.open) db.close(); db = null; });
  function init() { db = initializeDatabase(':memory:').db; }
  function addUser(name, role) {
    const roleId = db.prepare('SELECT id FROM roles WHERE code=?').get(role).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    return Number(db.prepare('INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id) VALUES(?,?,?,?,?)')
      .run(`${name.toLowerCase()}@example.test`, 'hash', name, roleId, tierId).lastInsertRowid);
  }
  function addCourse(lecturerId, slug = 'visible-course', published = 1, isPreview = 0) {
    const courseId = Number(db.prepare('INSERT INTO courses(slug,title,description,lecturer_id,is_published) VALUES(?,?,?,?,?)')
      .run(slug, 'Visible Course', 'Real course overview', lecturerId, published).lastInsertRowid);
    const moduleId = Number(db.prepare('INSERT INTO course_modules(course_id,title,position) VALUES(?,?,1)').run(courseId, 'Chapter 1').lastInsertRowid);
    const lessonId = Number(db.prepare('INSERT INTO lessons(module_id,title,summary,content,position,is_preview) VALUES(?,?,?,?,1,?)')
      .run(moduleId, 'Lesson 1', 'Public summary', 'Sensitive lesson text', isPreview).lastInsertRowid);
    return { courseId, lessonId };
  }

  it('exposes only published courses and releases lesson content only when preview is explicitly enabled', () => {
    init();
    const lecturer = addUser('Teacher', 'lecturer');
    const { lessonId } = addCourse(lecturer);
    addCourse(lecturer, 'draft-course', 0);
    expect(pages.getPublicCourse(db, 'draft-course')).toBeNull();
    expect(pages.getPreviewLesson(db, 'visible-course', lessonId)).toBeNull();
    db.prepare('UPDATE lessons SET is_preview=1 WHERE id=?').run(lessonId);
    expect(pages.getPreviewLesson(db, 'visible-course', lessonId).content).toBe('Sensitive lesson text');
  });

  it('does not expose enrollment state or private lesson and resource data to the public course page', () => {
    init();
    const lecturer = addUser('Teacher', 'lecturer');
    const learner = addUser('Learner', 'learner');
    const { courseId, lessonId } = addCourse(lecturer);
    db.prepare('INSERT INTO course_materials(course_id, lesson_id, title, file_label, content_type, resource_url) VALUES(?,?,?,?,?,?)')
      .run(courseId, lessonId, 'Preview worksheet', 'worksheet.pdf', 'application/pdf', 'https://files.example.test/preview.pdf');
    db.prepare('INSERT INTO course_enrollments(user_id, course_id) VALUES(?,?)').run(learner, courseId);

    const page = pages.getPublicCourse(db, 'visible-course', learner);
    expect(page.is_enrolled).toBeUndefined();
    expect(page.completed_count).toBeUndefined();
    expect(page.resources).toBeUndefined();
    expect(page.previewMaterials).toEqual([]);
    expect(page.modules[0].lessons[0]).not.toHaveProperty('content');
    expect(page.modules[0].lessons[0]).not.toHaveProperty('video_url');
    db.prepare('UPDATE lessons SET is_preview=1 WHERE id=?').run(lessonId);
    expect(pages.getPublicCourse(db, 'visible-course').previewMaterials[0]).toMatchObject({
      title: 'Preview worksheet',
      resource_url: 'https://files.example.test/preview.pdf'
    });
  });

  it('keeps lecturer profiles opt-in and public listings free of account contact fields', () => {
    init();
    const lecturer = addUser('Teacher Public', 'lecturer');
    db.prepare(`INSERT INTO lecturer_public_profiles(user_id,slug,display_name,headline,short_bio,is_public)
      VALUES(?,?,?,?,?,0)`).run(lecturer, 'teacher-public', 'Public Name', 'Educator', 'Short bio');
    expect(pages.getLecturers(db).total).toBe(0);
    db.prepare('UPDATE lecturer_public_profiles SET is_public=1 WHERE user_id=?').run(lecturer);
    const directory = pages.getLecturers(db);
    expect(directory.total).toBe(1);
    expect(directory.lecturers[0].display_name).toBe('Public Name');
    expect(Object.keys(directory.lecturers[0])).not.toContain('email');
    expect(pages.getLecturerProfile(db, 'teacher-public').biography).toBe('');
    expect(() => pages.getLecturers(db, { sort: ['newest'] })).toThrow(pages.LecturerQueryError);
  });

  it('stores learner follow state once and rejects non-public lecturers', () => {
    init();
    const lecturer = addUser('Teacher', 'lecturer');
    const learner = addUser('Learner', 'learner');
    db.prepare(`INSERT INTO lecturer_public_profiles(user_id,slug,display_name,is_public) VALUES(?,?,?,1)`)
      .run(lecturer, 'teacher', 'Teacher');
    expect(pages.setFollow(db, learner, lecturer, true)).toBe(true);
    expect(pages.setFollow(db, learner, lecturer, true)).toBe(true);
    expect(db.prepare('SELECT COUNT(*) count FROM lecturer_follows').get().count).toBe(1);
    expect(pages.getLecturerProfile(db, 'teacher', learner).is_following).toBe(1);
    pages.setFollow(db, learner, lecturer, false);
    expect(db.prepare('SELECT COUNT(*) count FROM lecturer_follows').get().count).toBe(0);
  });

  it('records one pending lecturer upgrade request while keeping the account a learner', () => {
    init();
    const learner = addUser('Pending Learner', 'learner');
    const application = { expertise: 'Web development', shortBio: 'Experienced instructor', educationLevel: 'Bachelor degree', experienceSummary: 'Five years teaching', portfolioUrl: 'https://example.test/portfolio', cvUrl: '', certificatesUrl: '', proposedCourse: 'A practical JavaScript course' };
    expect(pages.submitLecturerUpgradeRequest(db, learner, application)).toEqual({ ok: true });
    expect(pages.submitLecturerUpgradeRequest(db, learner, application)).toEqual({ ok: false, reason: 'pending' });
    expect(db.prepare('SELECT COUNT(*) count FROM lecturer_upgrade_requests WHERE user_id=?').get(learner).count).toBe(1);
    expect(db.prepare('SELECT expertise,short_bio,education_level,experience_summary,portfolio_url,proposed_course FROM lecturer_upgrade_requests WHERE user_id=?').get(learner)).toMatchObject({ expertise: application.expertise, short_bio: application.shortBio, education_level: application.educationLevel, experience_summary: application.experienceSummary, portfolio_url: application.portfolioUrl, proposed_course: application.proposedCourse });
    expect(db.prepare(`SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?`).get(learner).code).toBe('learner');
  });

  it('enforces the seven-day resubmission cooldown and validates reference URLs', () => {
    init();
    const learner = addUser('Cooldown Learner', 'learner');
    const application = { expertise: 'Web development', shortBio: 'Experienced instructor', educationLevel: 'Bachelor degree', experienceSummary: 'Five years teaching', proposedCourse: 'A practical JavaScript course' };
    expect(pages.submitLecturerUpgradeRequest(db, learner, { ...application, cvUrl: 'javascript:alert(1)' })).toMatchObject({ ok: false, reason: 'invalid_application' });
    const requestId = Number(db.prepare("INSERT INTO lecturer_upgrade_requests(user_id,status,reviewed_at) VALUES(?,'rejected',datetime('now','-1 day'))").run(learner).lastInsertRowid);
    expect(requestId).toBeGreaterThan(0);
    expect(pages.submitLecturerUpgradeRequest(db, learner, application)).toMatchObject({ ok: false, reason: 'cooldown' });
  });
});
