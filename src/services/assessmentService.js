const { completeChat } = require('./openAiCompatibleClient');

const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 50;
const FIELDS = {
  goals: 800,
  currentKnowledge: 1000,
  experience: 1000,
  interests: 500,
  challenges: 1000
};

function getAssessment(db, slug, userId) {
  const course = db.prepare(`SELECT c.id, c.slug, c.title, c.description, c.level,
      EXISTS(SELECT 1 FROM course_enrollments ce WHERE ce.course_id=c.id AND ce.user_id=?) AS is_enrolled
    FROM courses c WHERE c.slug=? AND c.is_published=1`).get(userId, slug);
  if (!course) return null;
  const profile = db.prepare(`SELECT goals, current_knowledge AS currentKnowledge, experience, interests,
      weekly_minutes AS weeklyMinutes, challenges FROM learner_learning_profiles WHERE user_id=?`).get(userId) || {};
  const questions = db.prepare(`SELECT id, prompt, options_json, topic, difficulty
      FROM course_assessment_questions WHERE course_id=? AND is_published=1 ORDER BY id LIMIT ?`).all(course.id,MAX_QUESTIONS)
    .map((q) => ({ ...q, options: safeOptions(q.options_json) }));
  const latestAttempt = db.prepare(`SELECT id, score, total_questions, submitted_at FROM course_assessment_attempts
      WHERE user_id=? AND course_id=? ORDER BY submitted_at DESC,id DESC LIMIT 1`).get(userId, course.id) || null;
  return { course, profile, questions, latestAttempt, minimumQuestions: MIN_QUESTIONS, maximumQuestions: MAX_QUESTIONS };
}

function safeOptions(json) {
  try { const value = JSON.parse(json); return ['a','b','c','d'].map((key) => ({ key, label: value[key] || '' })).filter((x) => x.label); }
  catch { return []; }
}

function saveLearningProfile(db, userId, input) {
  const fields = {};
  const errors = {};
  for (const [key, limit] of Object.entries(FIELDS)) {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value.length > limit) errors[key] = `Nội dung tối đa ${limit} ký tự.`;
    fields[key] = value.slice(0, limit);
  }
  if (!fields.goals) errors.goals = 'Hãy nhập mục tiêu học tập để nhận tư vấn phù hợp.';
  const weeklyRaw = String(input.weeklyMinutes || '').trim();
  let weeklyMinutes = null;
  if (weeklyRaw) {
    weeklyMinutes = Number(weeklyRaw);
    if (!Number.isSafeInteger(weeklyMinutes) || weeklyMinutes < 0 || weeklyMinutes > 10080) errors.weeklyMinutes = 'Nhập số phút hợp lệ (0–10080).';
  }
  if (Object.keys(errors).length) return { errors };
  db.prepare(`INSERT INTO learner_learning_profiles
    (user_id,goals,current_knowledge,experience,interests,weekly_minutes,challenges,updated_at)
    VALUES (@userId,@goals,@currentKnowledge,@experience,@interests,@weeklyMinutes,@challenges,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET goals=excluded.goals,current_knowledge=excluded.current_knowledge,
      experience=excluded.experience,interests=excluded.interests,weekly_minutes=excluded.weekly_minutes,
      challenges=excluded.challenges,updated_at=CURRENT_TIMESTAMP`).run({ userId, ...fields, weeklyMinutes });
  return { errors: {} };
}

function validateQuestionInput(input) {
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  const options = Object.fromEntries(['a','b','c','d'].map((key) => [key, typeof input[`option${key.toUpperCase()}`] === 'string' ? input[`option${key.toUpperCase()}`].trim() : '']));
  const correctOption = typeof input.correctOption === 'string' ? input.correctOption.toLowerCase() : '';
  const difficulty = ['beginner','intermediate','advanced'].includes(input.difficulty) ? input.difficulty : 'beginner';
  if (prompt.length < 5 || prompt.length > 1000) throw new Error('Question must contain 5–1000 characters.');
  if (Object.values(options).some((value) => value.length < 1 || value.length > 300)) throw new Error('Enter four answer options, each up to 300 characters.');
  if (new Set(Object.values(options).map((value) => value.toLowerCase())).size !== 4) throw new Error('Answer options must be distinct.');
  if (!['a','b','c','d'].includes(correctOption)) throw new Error('Choose the correct answer.');
  return { prompt, options, correctOption, explanation: String(input.explanation || '').trim().slice(0, 1000), topic: String(input.topic || '').trim().slice(0, 100), difficulty, isPublished: input.isPublished === 'on' ? 1 : 0 };
}

function createQuestion(db, lecturerId, courseId, input) {
  const question = validateQuestionInput(input);
  const course = db.prepare('SELECT id FROM courses WHERE id=? AND lecturer_id=?').get(courseId, lecturerId);
  if (!course) return null;
  const count=db.prepare('SELECT COUNT(*) AS total FROM course_assessment_questions WHERE course_id=?').get(courseId).total;
  if(count>=MAX_QUESTIONS)throw new Error(`Course assessment supports up to ${MAX_QUESTIONS} questions.`);
  const result = db.prepare(`INSERT INTO course_assessment_questions
    (course_id,prompt,options_json,correct_option,explanation,topic,difficulty,is_published)
    VALUES (?,?,?,?,?,?,?,?)`).run(courseId, question.prompt, JSON.stringify(question.options), question.correctOption,
      question.explanation, question.topic, question.difficulty, question.isPublished);
  return Number(result.lastInsertRowid);
}

function setQuestionPublished(db, lecturerId, courseId, questionId, isPublished) {
  return db.prepare(`UPDATE course_assessment_questions SET is_published=?,updated_at=CURRENT_TIMESTAMP
    WHERE id=? AND course_id=? AND EXISTS(SELECT 1 FROM courses c WHERE c.id=? AND c.lecturer_id=?)`)
    .run(isPublished ? 1 : 0, questionId, courseId, courseId, lecturerId).changes === 1;
}

function getCourseAssessmentContent(db, lecturerId, courseId) {
  const owned = db.prepare('SELECT id FROM courses WHERE id=? AND lecturer_id=?').get(courseId, lecturerId);
  if (!owned) return null;
  const questions = db.prepare(`SELECT id,prompt,options_json,correct_option,topic,difficulty,is_published,created_at
    FROM course_assessment_questions WHERE course_id=? ORDER BY id DESC`).all(courseId).map((q) => ({ ...q, options: safeOptions(q.options_json) }));
  return { questions, publishedCount: questions.filter((q) => q.is_published).length, minimumQuestions: MIN_QUESTIONS, maximumQuestions: MAX_QUESTIONS };
}

function submitAssessment(db, userId, slug, rawAnswers, { aiConsent = false } = {}) {
  if (aiConsent !== true) return { status: 'consent_required' };
  const hasGoal = db.prepare('SELECT 1 FROM learner_learning_profiles WHERE user_id=? AND length(trim(goals))>0').get(userId);
  if (!hasGoal) return { status: 'profile_required' };
  const course = db.prepare('SELECT id,slug,title,description,level FROM courses WHERE slug=? AND is_published=1').get(slug);
  if (!course) return { status: 'not_found' };
  const questions = db.prepare(`SELECT id,prompt,options_json,correct_option,explanation,topic,difficulty
    FROM course_assessment_questions WHERE course_id=? AND is_published=1 ORDER BY id LIMIT ?`).all(course.id,MAX_QUESTIONS);
  if (questions.length < MIN_QUESTIONS) return { status: 'not_ready' };
  if (!rawAnswers || typeof rawAnswers !== 'object' || Array.isArray(rawAnswers)) return { status: 'invalid' };
  const normalized = Object.entries(rawAnswers).filter(([key]) => /^\d{1,10}$/.test(key));
  if (normalized.length !== questions.length || normalized.length !== Object.keys(rawAnswers).length) return { status: 'invalid' };
  const answers = [];
  for (const q of questions) {
    const selected = rawAnswers[String(q.id)];
    if (!['a','b','c','d'].includes(selected)) return { status: 'invalid' };
    answers.push({ questionId: q.id, prompt: q.prompt, options: JSON.parse(q.options_json), selected,
      correctOption: q.correct_option, explanation: q.explanation, topic: q.topic, difficulty: q.difficulty,
      isCorrect: selected === q.correct_option });
  }
  const score = answers.filter((answer) => answer.isCorrect).length;
  const attemptId = db.prepare(`INSERT INTO course_assessment_attempts
    (user_id,course_id,answers_json,score,total_questions,consultation_status,ai_consented_at)
    VALUES (?,?,?, ?,?,'pending',CURRENT_TIMESTAMP)`).run(userId, course.id, JSON.stringify(answers), score, questions.length).lastInsertRowid;
  return { status: 'submitted', attemptId: Number(attemptId), course, score, totalQuestions: questions.length, answers };
}

function getAttempt(db, userId, attemptId) {
  const attempt = db.prepare(`SELECT a.id,a.course_id,a.answers_json,a.score,a.total_questions,a.consultation_status,
      a.consultation_text,a.recommendation_course_ids_json,a.submitted_at,c.slug AS course_slug,c.title AS course_title
    FROM course_assessment_attempts a JOIN courses c ON c.id=a.course_id WHERE a.id=? AND a.user_id=?`).get(attemptId,userId);
  if (!attempt) return null;
  let answers=[]; let recommendations=[];
  try { answers=JSON.parse(attempt.answers_json); } catch {}
  try { const ids=JSON.parse(attempt.recommendation_course_ids_json); if(Array.isArray(ids)&&ids.length) recommendations=db.prepare(`SELECT c.id,c.slug,c.title,c.description,c.level FROM courses c WHERE c.id IN (${ids.map(()=>'?').join(',')}) AND c.is_published=1`).all(...ids); } catch {}
  return { ...attempt, answers, recommendations };
}

async function createConsultation(db, config, userId, attemptId, completeChatImpl = completeChat) {
  const attempt = getAttempt(db,userId,attemptId);
  if (!attempt) return { status:'not_found' };
  const profile=db.prepare(`SELECT goals,current_knowledge AS currentKnowledge,experience,interests,
    weekly_minutes AS weeklyMinutes,challenges FROM learner_learning_profiles WHERE user_id=?`).get(userId) || {};
  const catalog=db.prepare(`SELECT id,slug,title,substr(description,1,600) AS description,level FROM courses WHERE is_published=1 ORDER BY title LIMIT 50`).all();
  if (!catalog.length) return markConsultationUnavailable(db,userId,attemptId);
  try {
    const output=await completeChatImpl(config,[
      {role:'system',content:'Bạn là trợ lý tư vấn học tập StudyHub. Chỉ dùng dữ liệu người học, kết quả bài đánh giá và danh mục khóa học được cung cấp. Không bịa nội dung, kỹ năng hay khóa học. Chỉ đề xuất slug có trong danh mục. Trả lời bằng tiếng Việt, rõ ràng, thận trọng; nếu thông tin chưa đủ thì nói rõ. Định dạng đúng JSON với các khóa: level_summary (string), strengths (array of strings), gaps (array of strings), learning_path (array of strings), recommendations (array of {slug,reason}). Không đưa ra chẩn đoán hay cam kết kết quả.'},
      {role:'user',content:JSON.stringify({courseBeingAssessed:{slug:attempt.course_slug,title:attempt.course_title},learnerProfile:profile,result:{score:attempt.score,total:attempt.total_questions,answers:attempt.answers.map(a=>({topic:a.topic,difficulty:a.difficulty,correct:a.isCorrect}))},publishedCourseCatalog:catalog.map(({id,slug,title,description,level})=>({id,slug,title,description,level}))})}
    ]);
    const parsed=parseConsultation(output,catalog);
    if(!parsed) return markConsultationUnavailable(db,userId,attemptId);
    db.prepare(`UPDATE course_assessment_attempts SET consultation_status='ready',consultation_text=?,recommendation_course_ids_json=? WHERE id=? AND user_id=?`)
      .run(JSON.stringify(parsed),JSON.stringify(parsed.recommendations.map(x=>x.id)),attemptId,userId);
    return {status:'ready',consultation:parsed};
  } catch {
    return markConsultationUnavailable(db,userId,attemptId);
  }
}

function parseConsultation(text, catalog) {
  let data;
  try { data=JSON.parse(text); } catch { return null; }
  if(!data||typeof data!=='object'||typeof data.level_summary!=='string'||!Array.isArray(data.strengths)||!Array.isArray(data.gaps)||!Array.isArray(data.learning_path)||!Array.isArray(data.recommendations))return null;
  const bySlug=new Map(catalog.map(c=>[c.slug,c]));
  return {levelSummary:data.level_summary.slice(0,1500),strengths:data.strengths.filter(x=>typeof x==='string').slice(0,8).map(x=>x.slice(0,500)),gaps:data.gaps.filter(x=>typeof x==='string').slice(0,8).map(x=>x.slice(0,500)),learningPath:data.learning_path.filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,500)),recommendations:data.recommendations.filter(x=>x&&bySlug.has(x.slug)).slice(0,4).map(x=>({id:bySlug.get(x.slug).id,slug:x.slug,title:bySlug.get(x.slug).title,reason:String(x.reason||'').slice(0,700)}))};
}

function markConsultationUnavailable(db,userId,attemptId) {
  db.prepare(`UPDATE course_assessment_attempts SET consultation_status='unavailable',consultation_text='',recommendation_course_ids_json='[]' WHERE id=? AND user_id=?`)
    .run(attemptId,userId);
  return {status:'unavailable'};
}

module.exports={MIN_QUESTIONS,MAX_QUESTIONS,getAssessment,saveLearningProfile,createQuestion,setQuestionPublished,getCourseAssessmentContent,submitAssessment,getAttempt,createConsultation,validateQuestionInput};
