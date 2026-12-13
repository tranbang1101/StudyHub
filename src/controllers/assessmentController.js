const assessment=require('../services/assessmentService');
const aiRateLimiter=require('../services/aiRateLimiter');

function renderAssessment(req,res,next){
  try{
    const data=assessment.getAssessment(req.app.locals.db,req.params.slug,req.currentUser.id);
    if(!data)return res.sendStatus(404);
    return res.render('learner/assessment',{title:`Đánh giá đầu vào · ${data.course.title} — StudyHub`,data,error:'',errors:{},notice:''});
  }catch(error){return next(error);}
}

async function submitAssessment(req,res,next){
  const db=req.app.locals.db;
  try{
    const data=assessment.getAssessment(db,req.params.slug,req.currentUser.id);
    if(!data)return res.sendStatus(404);
    const profile=assessment.saveLearningProfile(db,req.currentUser.id,req.body);
    if(Object.keys(profile.errors).length)return res.status(422).render('learner/assessment',{title:`Đánh giá đầu vào · ${data.course.title} — StudyHub`,data,error:'Vui lòng kiểm tra thông tin học tập.',errors:profile.errors,notice:''});
    const answers={};
    for(const [key,value] of Object.entries(req.body))if(/^q_\d+$/.test(key))answers[key.slice(2)]=value;
    const result=assessment.submitAssessment(db,req.currentUser.id,req.params.slug,answers,{aiConsent:req.body.aiConsent==='on'});
    if(result.status==='not_ready')return res.status(409).render('learner/assessment',{title:`Đánh giá đầu vào · ${data.course.title} — StudyHub`,data:{...data,questions:[]},error:'Bài đánh giá chưa sẵn sàng vì giảng viên chưa công bố đủ câu hỏi.',errors:{},notice:''});
    if(result.status!=='submitted')return res.status(422).render('learner/assessment',{title:`Đánh giá đầu vào · ${data.course.title} — StudyHub`,data,error:result.status==='consent_required'?'Bạn cần xác nhận việc gửi dữ liệu học tập tới nhà cung cấp AI để nhận tư vấn.':result.status==='profile_required'?'Hãy lưu mục tiêu học tập trước khi nộp bài.':'Câu trả lời không hợp lệ. Hãy tải lại bài đánh giá và thử lại.',errors:{},notice:''});
    if(aiRateLimiter.consume(req.currentUser.id).allowed)await assessment.createConsultation(db,req.app.locals.config,req.currentUser.id,result.attemptId);
    return res.redirect(`/portal/assessment/results/${result.attemptId}`);
  }catch(error){return next(error);}
}

function renderResult(req,res,next){
  const id=Number(req.params.attemptId);
  if(!Number.isSafeInteger(id)||id<1)return res.sendStatus(404);
  try{
    const result=assessment.getAttempt(req.app.locals.db,req.currentUser.id,id);
    if(!result)return res.sendStatus(404);
    let consultation=null;
    try{consultation=result.consultation_text?JSON.parse(result.consultation_text):null;}catch{}
    return res.render('learner/assessment-result',{title:`Kết quả đánh giá — StudyHub`,result,consultation});
  }catch(error){return next(error);}
}

async function retryConsultation(req,res,next){
  const id=Number(req.params.attemptId);
  if(!Number.isSafeInteger(id)||id<1)return res.sendStatus(404);
  try{
    if(!aiRateLimiter.consume(req.currentUser.id).allowed)return res.redirect(`/portal/assessment/results/${id}?ai=rate-limited`);
    const output=await assessment.createConsultation(req.app.locals.db,req.app.locals.config,req.currentUser.id,id);
    if(output.status==='not_found')return res.sendStatus(404);
    return res.redirect(`/portal/assessment/results/${id}${output.status==='ready'?'?consulted=1':'?ai=unavailable'}`);
  }catch(error){return next(error);}
}

module.exports={renderAssessment,submitAssessment,renderResult,retryConsultation};
