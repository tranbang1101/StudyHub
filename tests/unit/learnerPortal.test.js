import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as portal from '../../src/services/learnerPortalService';
import * as assessment from '../../src/services/assessmentService';

describe('Learner Portal data and progress', () => {
  let db;
  afterEach(() => {
    if (db && db.open) db.close();
    db = null;
  });

  function makeLearner(email) {
    const roleId = db.prepare("SELECT id FROM roles WHERE code = 'learner'").get().id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id)
      VALUES (?, 'test-hash', 'Portal Learner', ?, ?)
    `).run(email, roleId, tierId);
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(result.lastInsertRowid);
    return Number(result.lastInsertRowid);
  }

  it('tracks enrollment, lesson completion, saved materials and groups per user', () => {
    db = initializeDatabase(':memory:').db;
    const learnerId = makeLearner('portal@example.test');
    const otherLearnerId = makeLearner('other@example.test');
    const courseSlug = 'hoc-tap-chu-dong';

    const initial = portal.getDashboard(db, learnerId);
    expect(initial.summary.enrolled_courses).toBe(0);
    expect(initial.availableCourses).toHaveLength(6);
    expect(initial.availableCourses.every((course) => course.is_demo === 0)).toBe(true);

    expect(portal.enrollCourse(db, learnerId, courseSlug)).toMatchObject({ requiresAssessment: true });
    const courseId = db.prepare('SELECT id FROM courses WHERE slug=?').get(courseSlug).id;
    const addQuestion = db.prepare(`INSERT INTO course_assessment_questions(course_id,prompt,options_json,correct_option,is_published)
      VALUES(?,?,'{"a":"A","b":"B","c":"C","d":"D"}','a',1)`);
    for (let i=0;i<5;i+=1) addQuestion.run(courseId,`Question ${i+1}`);
    const questionIds=db.prepare('SELECT id FROM course_assessment_questions WHERE course_id=?').all(courseId).map((row)=>row.id);
    assessment.saveLearningProfile(db,learnerId,{goals:'Learn to study consistently'});
    const attempt=assessment.submitAssessment(db,learnerId,courseSlug,Object.fromEntries(questionIds.map((id)=>[id,'a'])),{aiConsent:true});
    expect(attempt.status).toBe('submitted');
    const enrollment = portal.enrollCourse(db, learnerId, courseSlug);
    expect(enrollment.created).toBe(true);
    expect(portal.enrollCourse(db, learnerId, courseSlug).created).toBe(false);

    const course = portal.getCourse(db, courseSlug, learnerId);
    expect(course.is_enrolled).toBe(1);
    expect(course.modules.length).toBeGreaterThan(0);
    expect(course.materials.every((material) => material.is_demo === 0 && material.resource_url)).toBe(true);

    const lessonId = course.modules[0].lessons[0].id;
    expect(portal.getLesson(db, courseSlug, lessonId, otherLearnerId)).toBeNull();
    expect(portal.completeLesson(db, learnerId, courseSlug, lessonId).created).toBe(true);
    expect(portal.completeLesson(db, learnerId, courseSlug, lessonId).created).toBe(false);

    const materialId = course.materials[0].id;
    expect(portal.saveMaterial(db, learnerId, materialId).created).toBe(true);
    expect(portal.saveMaterial(db, learnerId, materialId).created).toBe(false);
    const savedItems = portal.getLibrary(db, learnerId);
    expect(savedItems).toHaveLength(1);
    expect(portal.getLibrary(db, otherLearnerId)).toHaveLength(0);
    expect(portal.removeLibraryItem(db, learnerId, savedItems[0].library_item_id)).toBe(true);
    expect(portal.getLibrary(db, learnerId)).toHaveLength(0);

    expect(portal.joinStudyGroup(db, learnerId, 'doc-hieu-cung-nhau').created).toBe(true);
    expect(portal.joinStudyGroup(db, learnerId, 'doc-hieu-cung-nhau').created).toBe(false);
    expect(portal.getStudyGroups(db, learnerId).find((group) => group.slug === 'doc-hieu-cung-nhau').is_member).toBe(1);

    const notifications = portal.getNotifications(db, learnerId);
    expect(notifications).toHaveLength(3);
    expect(notifications.every((notification) => notification.read_at === null)).toBe(true);
    expect(portal.markNotificationRead(db, learnerId, notifications[0].id)).toBe(true);
    expect(portal.markNotificationRead(db, otherLearnerId, notifications[0].id)).toBe(false);
    expect(portal.getDashboard(db, learnerId).summary.completed_lessons).toBe(1);
  });
});
