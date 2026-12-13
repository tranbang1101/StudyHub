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
