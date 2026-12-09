const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

async function withServer(fn) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET / serves index.html and GET /api/health returns ok', async () => {
  await withServer(async (baseUrl) => {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /AI-Powered Quiz Generator/);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
  });
});

test('POST /api/upload extracts text from multipart file upload', async () => {
  await withServer(async (baseUrl) => {
    const formData = new FormData();
    const content =
      'HTTP is a stateless application protocol. REST APIs use standard HTTP methods like GET and POST.';
    formData.append('file', new Blob([content], { type: 'text/plain' }), 'web-notes.txt');

    const res = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      body: formData,
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.filename, 'web-notes.txt');
    assert.match(data.text, /HTTP is a stateless application protocol/);
  });
});

test('POST /api/generate and POST /api/grade end-to-end flow', async () => {
  await withServer(async (baseUrl) => {
    const genRes = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: 'Databases & SQL',
        questionCount: 5,
        difficulty: 'medium',
      }),
    });
    assert.equal(genRes.status, 200);
    const quiz = await genRes.json();
    assert.equal(quiz.questions.length, 5);
    assert.ok(quiz.questions.every((q) => q.options.length === 4 && q.explanation));

    const answers = {};
    quiz.questions.forEach((q) => {
      answers[q.id] = q.correctIndex;
    });

    const gradeRes = await fetch(`${baseUrl}/api/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questions: quiz.questions,
        answers,
      }),
    });
    assert.equal(gradeRes.status, 200);
    const result = await gradeRes.json();
    assert.equal(result.correctCount, 5);
    assert.equal(result.percentage, 100);
    assert.equal(result.feedback.tier, 'excellent');
  });
});
