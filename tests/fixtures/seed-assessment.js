const { initializeDatabase } = require('../../src/database/migrator');

const { db } = initializeDatabase(process.env.DB_PATH || 'data/studyhub.e2e.db');
try {
  const course = db.prepare("SELECT id FROM courses WHERE slug='hoc-tap-chu-dong' AND is_published=1").get();
  if (course && !db.prepare('SELECT 1 FROM course_assessment_questions WHERE course_id=? LIMIT 1').get(course.id)) {
    const insert = db.prepare(`INSERT INTO course_assessment_questions
      (course_id,prompt,options_json,correct_option,explanation,topic,difficulty,is_published)
      VALUES(?,?,?,?,?,?,?,1)`);
    const questions = [
      ['[TEST FIXTURE] A useful learning goal should be…', 'Specific and achievable', 'Unrelated to the learner', 'Impossible to measure', 'Chosen randomly', 'a', 'goal setting'],
      ['[TEST FIXTURE] To create a steady study rhythm, a learner can…', 'Schedule short regular sessions', 'Study only once a term', 'Avoid breaks entirely', 'Wait for motivation', 'a', 'planning'],
      ['[TEST FIXTURE] Effective notes should…', 'Connect ideas in the learner’s own words', 'Copy every sentence unchanged', 'Remove all source references', 'Avoid questions', 'a', 'note taking'],
      ['[TEST FIXTURE] Active review begins by…', 'Recalling ideas before checking notes', 'Rereading without a goal', 'Skipping difficult topics', 'Deleting earlier notes', 'a', 'review'],
      ['[TEST FIXTURE] A learner can improve their method by…', 'Reflecting on what worked and adjusting', 'Never changing a plan', 'Ignoring progress', 'Adding unrelated tasks', 'a', 'reflection']
    ];
    const add = db.transaction(() => questions.forEach(([prompt,a,b,c,d,correct,topic]) => insert.run(course.id,prompt,JSON.stringify({a,b,c,d}),correct,'Test-only explanation.',topic,'beginner')));
    add();
  }
} finally { db.close(); }
