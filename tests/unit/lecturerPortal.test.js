import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as portal from '../../src/services/lecturerPortalService';

describe('Lecturer Portal course ownership and authoring', () => {
  let db;
  afterEach(() => {
    if (db && db.open) db.close();
    db = null;
  });

  function makeUser(roleCode, email, name) {
    const roleId = db.prepare('SELECT id FROM roles WHERE code = ?').get(roleCode).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id)
      VALUES (?, 'test-hash', ?, ?, ?)
    `).run(email, name, roleId, tierId);
    return Number(result.lastInsertRowid);
  }

  it('creates drafts, lesson resources and roster data while enforcing course ownership', () => {
    db = initializeDatabase(':memory:').db;
    const lecturerId = makeUser('lecturer', 'lecturer@test.local', 'Lecturer One');
    const otherLecturerId = makeUser('lecturer', 'lecturer-two@test.local', 'Lecturer Two');
    const learnerId = makeUser('learner', 'learner@test.local', 'Learner One');

    const courseId = portal.createCourse(db, lecturerId, {
      title: 'H\u1ecdc t\u1eadp ch\u1ee7 \u0111\u1ed9ng', description: 'A course created by a lecturer.', level: 'beginner'
    });
    let course = portal.getCourse(db, lecturerId, courseId);
    expect(course.slug).toBe('hoc-tap-chu-dong-2');
    expect(course.is_published).toBe(0);
    expect(portal.getCourse(db, otherLecturerId, courseId)).toBeNull();
    expect(portal.createModule(db, otherLecturerId, courseId, 'Not owned')).toBeNull();

    const moduleId = portal.createModule(db, lecturerId, courseId, 'Getting started');
    const lessonId = portal.createLesson(db, lecturerId, moduleId, {
      title: 'Set a learning goal', summary: 'Choose one goal.', content: 'Write it down.', videoUrl: 'https://video.example.test/intro'
    });
    expect(portal.updateLesson(db, otherLecturerId, lessonId, { title: 'Hijack' })).toBe(false);
    expect(() => portal.updateLesson(db, lecturerId, lessonId, { title: 'Unsafe', videoUrl: 'javascript:alert(1)' })).toThrow(/http or https/);
    expect(portal.addMaterial(db, lecturerId, courseId, {
      title: 'Lesson notes', fileLabel: 'notes.pdf', contentType: 'PDF', resourceUrl: 'https://files.example.test/notes.pdf'
    })).toBeTruthy();

    db.prepare('INSERT INTO course_enrollments (user_id, course_id) VALUES (?, ?)').run(learnerId, courseId);
    expect(portal.setPublished(db, otherLecturerId, courseId, true)).toBe(false);
    expect(portal.setPublished(db, lecturerId, courseId, true)).toBe(true);
    course = portal.getCourse(db, lecturerId, courseId);
    expect(course.modules[0].lessons[0].video_url).toBe('https://video.example.test/intro');
    expect(course.materials[0].resource_url).toBe('https://files.example.test/notes.pdf');
    expect(course.learners.map((learner) => learner.full_name)).toEqual(['Learner One']);
    expect(portal.getDashboard(db, lecturerId).summary).toMatchObject({ total: 1, published: 1, learners: 1 });
  });
});

