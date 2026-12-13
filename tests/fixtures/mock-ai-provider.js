const http = require('node:http');

const port = Number(process.env.AI_MOCK_PORT || 3101);
const rateLimitedPrompts = new Set();
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
    return;
  }
  if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
    res.writeHead(404).end();
    return;
  }
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', () => {
    let payload;
    try { payload = JSON.parse(body); } catch { res.writeHead(400).end(); return; }
    const prompt = payload?.messages?.at(-1)?.content;
    let assessmentInput = null;
    try { assessmentInput = typeof prompt === 'string' ? JSON.parse(prompt) : null; } catch {}
    if (assessmentInput?.courseBeingAssessed?.slug && Array.isArray(assessmentInput.publishedCourseCatalog)) {
      const slug = assessmentInput.publishedCourseCatalog.some((course) => course.slug === assessmentInput.courseBeingAssessed.slug)
        ? assessmentInput.courseBeingAssessed.slug : null;
      const content = JSON.stringify({
        level_summary: 'Kết quả đánh giá đã được đối chiếu với thông tin học tập bạn chia sẻ.',
        strengths: ['Bạn đã hoàn thành bài đánh giá.'],
        gaps: ['Hãy tiếp tục luyện tập các chủ đề còn sai.'],
        learning_path: ['Ôn lại các chủ đề còn yếu.', 'Tiếp tục theo lộ trình của khóa học.'],
        recommendations: slug ? [{ slug, reason: 'Khóa học này nằm trong danh sách đang công khai.' }] : []
      });
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content } }]
      }));
      return;
    }
    if (typeof prompt === 'string' && prompt.startsWith('__mock_429__') && !rateLimitedPrompts.has(prompt)) {
      rateLimitedPrompts.add(prompt);
      res.writeHead(429, { 'content-type': 'application/json' }).end('{"error":"mock rate limit"}');
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      choices: [{ message: { role: 'assistant', content: 'Phản hồi AI giả lập cho kiểm thử.' } }]
    }));
  });
});

server.listen(port, '127.0.0.1', () => console.log(`[AI mock] Listening on ${port}`));
process.once('SIGTERM', () => server.close(() => process.exit(0)));
process.once('SIGINT', () => server.close(() => process.exit(0)));
