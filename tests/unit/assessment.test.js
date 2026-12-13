import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import assessment from '../../src/services/assessmentService';

describe('free learner assessment', () => {
  let db; let learnerId; let otherLearnerId; let lecturerId; let courseId;

  afterEach(() => { if(db?.open)db.close(); db=null; });

  beforeEach(() => {
    db = initializeDatabase(':memory:').db;
    const learnerRole = db.prepare("SELECT id FROM roles WHERE code='learner'").get().id;
    const lecturerRole = db.prepare("SELECT id FROM roles WHERE code='lecturer'").get().id;
    const tier = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    const create = db.prepare('INSERT INTO users (email,password_hash,full_name,role_id,subscription_tier_id) VALUES (?,\'hash\',?,?,?)');
    learnerId = Number(create.run('learner1@example.test','Learner One',learnerRole,tier).lastInsertRowid);
    otherLearnerId = Number(create.run('learner2@example.test','Learner Two',learnerRole,tier).lastInsertRowid);
    lecturerId = Number(create.run('lecturer@example.test','Lecturer',lecturerRole,tier).lastInsertRowid);
    courseId = Number(db.prepare(`INSERT INTO courses(slug,title,description,lecturer_id,is_published)
      VALUES('javascript-basics','JavaScript Basics','A public JavaScript course',?,1)`).run(lecturerId).lastInsertRowid);
    db.prepare('INSERT INTO user_profiles(user_id) VALUES (?),(?),(?)').run(learnerId,otherLearnerId,lecturerId);
  });

  function addQuestions(count = 5) {
    const insert=db.prepare(`INSERT INTO course_assessment_questions(course_id,prompt,options_json,correct_option,explanation,topic,is_published)
      VALUES(?,?,'{"a":"Correct","b":"Wrong 1","c":"Wrong 2","d":"Wrong 3"}','a','Because it is correct','fundamentals',1)`);
    return Array.from({length:count},(_,i)=>Number(insert.run(courseId,`Question ${i+1}`).lastInsertRowid));
  }

  it('does not invent questions and only exposes published question text/options', () => {
    const hidden = db.prepare(`INSERT INTO course_assessment_questions(course_id,prompt,options_json,correct_option,is_published)
      VALUES(?,'Draft question','{"a":"A","b":"B","c":"C","d":"D"}','a',0)`).run(courseId);
    let page=assessment.getAssessment(db,'javascript-basics',learnerId);
    expect(page.questions).toHaveLength(0);
    expect(page.minimumQuestions).toBe(5);
    addQuestions();
    page=assessment.getAssessment(db,'javascript-basics',learnerId);
    expect(page.questions).toHaveLength(5);
    expect(page.questions[0]).not.toHaveProperty('correct_option');
    expect(page.questions.some((question)=>question.id===Number(hidden.lastInsertRowid))).toBe(false);
  });

  it('validates and stores the learner profile without accepting invalid study time', () => {
    expect(assessment.saveLearningProfile(db,learnerId,{goals:'Build small web apps',weeklyMinutes:'250'}).errors).toEqual({});
    expect(assessment.saveLearningProfile(db,learnerId,{weeklyMinutes:'10081'}).errors).toHaveProperty('weeklyMinutes');
    expect(db.prepare('SELECT goals,weekly_minutes FROM learner_learning_profiles WHERE user_id=?').get(learnerId)).toEqual({goals:'Build small web apps',weekly_minutes:250});
  });

  it('allows only the course owner to create assessment questions', () => {
    const input={prompt:'What does const declare?',optionA:'A binding',optionB:'A loop',optionC:'A class',optionD:'A module',correctOption:'a',topic:'variables',difficulty:'beginner',isPublished:'on'};
    expect(assessment.createQuestion(db,otherLearnerId,courseId,input)).toBeNull();
    const id=assessment.createQuestion(db,lecturerId,courseId,input);
    expect(id).toBeGreaterThan(0);
    expect(assessment.setQuestionPublished(db,otherLearnerId,courseId,id,false)).toBe(false);
    expect(assessment.getCourseAssessmentContent(db,otherLearnerId,courseId)).toBeNull();
  });

  it('scores submitted answers on the server and scopes result access to its owner', () => {
    const ids=addQuestions();
    assessment.saveLearningProfile(db,learnerId,{goals:'Learn JavaScript basics'});
    expect(assessment.submitAssessment(db,learnerId,'javascript-basics',{}, {aiConsent:true}).status).toBe('invalid');
    expect(assessment.submitAssessment(db,learnerId,'javascript-basics',{}, {aiConsent:false}).status).toBe('consent_required');
    const result=assessment.submitAssessment(db,learnerId,'javascript-basics',Object.fromEntries(ids.map((id,index)=>[id,index<3?'a':'b'])),{aiConsent:true});
    expect(result).toMatchObject({status:'submitted',score:3,totalQuestions:5});
    expect(assessment.getAttempt(db,otherLearnerId,result.attemptId)).toBeNull();
    expect(assessment.getAttempt(db,learnerId,result.attemptId).answers[0]).toMatchObject({isCorrect:true,correctOption:'a'});
  });

  it('uses configured AI only and filters recommendations to currently published courses', async () => {
    addQuestions();
    assessment.saveLearningProfile(db,learnerId,{goals:'Learn JavaScript basics'});
    const result=assessment.submitAssessment(db,learnerId,'javascript-basics',Object.fromEntries(
      db.prepare('SELECT id FROM course_assessment_questions WHERE course_id=?').all(courseId).map((q)=>[q.id,'a'])
    ),{aiConsent:true});
    const response=JSON.stringify({level_summary:'Starting level',strengths:['Variables'],gaps:['Functions'],learning_path:['Study functions'],recommendations:[{slug:'javascript-basics',reason:'Matches the assessment'},{slug:'invented-course',reason:'Must be discarded'}]});
    const consult=await assessment.createConsultation(db,{aiProvider:'mock'},learnerId,result.attemptId,async()=>response);
    expect(consult.status).toBe('ready');
    expect(consult.consultation.recommendations).toHaveLength(1);
    expect(assessment.getAttempt(db,learnerId,result.attemptId).recommendations.map((course)=>course.slug)).toEqual(['javascript-basics']);
    const unavailable=await assessment.createConsultation(db,{},learnerId,result.attemptId,async()=>{throw new Error('provider unavailable');});
    expect(unavailable.status).toBe('unavailable');
    expect(assessment.getAttempt(db,learnerId,result.attemptId).recommendations).toEqual([]);
  });
});
