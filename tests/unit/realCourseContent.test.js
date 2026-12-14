import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { initializeDatabase } from '../../src/database/migrator';

describe('sourced public study courses', () => {
  let db;
  afterEach(() => { if (db?.open) db.close(); db = null; });

  it('provides actual course materials and ten published course-specific assessment questions', () => {
    db = initializeDatabase(':memory:').db;
    const expectedSlugs = [
      'hoc-tap-chu-dong', 'ky-nang-doc-hieu',
      'lap-ke-hoach-quan-ly-thoi-gian-hoc', 'ghi-chu-hieu-qua-he-thong-cornell',
      'tim-kiem-danh-gia-nguon-hoc-thuat', 'on-thi-chu-dong-tu-danh-gia'
    ];
    const courses = db.prepare(`SELECT id, slug FROM courses WHERE slug IN (${expectedSlugs.map(() => '?').join(',')}) AND is_published=1 AND is_demo=0 ORDER BY slug`)
      .all(...expectedSlugs);
    expect(courses.map((course) => course.slug).sort()).toEqual([...expectedSlugs].sort());

    for (const course of courses) {
      const questions = db.prepare(`SELECT prompt, options_json, correct_option, explanation, topic FROM course_assessment_questions
        WHERE course_id=? AND is_published=1`).all(course.id);
      expect(questions).toHaveLength(10);
      expect(new Set(questions.map((question) => question.correct_option)).size).toBeGreaterThan(1);
      expect(new Set(questions.map((question) => question.topic)).size).toBeGreaterThanOrEqual(6);
      for (const question of questions) {
        const options = JSON.parse(question.options_json);
        expect(Object.keys(options)).toEqual(['a', 'b', 'c', 'd']);
        expect(new Set(Object.values(options)).size).toBe(4);
        expect(question.prompt).not.toContain('[TEST FIXTURE]');
        expect(question.explanation.length).toBeGreaterThan(20);
      }
      const materials = db.prepare(`SELECT m.title, m.resource_url FROM course_materials m WHERE m.course_id=? ORDER BY m.id`).all(course.id);
      expect(materials).toHaveLength(3);
      expect(materials.some((material) => material.resource_url?.startsWith('/materials/'))).toBe(true);
      expect(materials.some((material) => material.resource_url?.startsWith('https://'))).toBe(true);
      expect(db.prepare(`SELECT COUNT(*) AS count FROM lessons l JOIN course_modules m ON m.id=l.module_id WHERE m.course_id=?`).get(course.id).count).toBe(6);
    }

    for (const file of [
      'public/materials/studyhub-learning-strategies.html', 'public/materials/studyhub-active-reading.html',
      'public/materials/studyhub-study-planning.html', 'public/materials/studyhub-cornell-notes.html',
      'public/materials/studyhub-source-evaluation.html', 'public/materials/studyhub-exam-preparation.html'
    ]) {
      expect(fs.statSync(file).isFile()).toBe(true);
      expect(fs.readFileSync(file, 'utf8')).toMatch(/Nguồn (tham khảo|hướng dẫn gốc)/);
    }
  });
});
