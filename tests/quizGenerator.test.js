const test = require('node:test');
const assert = require('node:assert/strict');
const { generateQuiz } = require('../src/quizGenerator');
const { gradeQuiz } = require('../src/grader');
const { extractTextFromFile } = require('../src/textExtractor');
const { extractTextFromBrowserFile } = require('../public/core/textExtractor');

function assertValidQuiz(quiz, minQuestions = 5) {
  assert.ok(Array.isArray(quiz.questions), 'questions should be an array');
  assert.ok(quiz.questions.length >= minQuestions, `expected >= ${minQuestions} questions, got ${quiz.questions.length}`);

  for (const q of quiz.questions) {
    assert.equal(typeof q.id, 'number');
    assert.ok(q.question && q.question.length > 10, 'question prompt must be non-empty');
    assert.equal(q.options.length, 4, 'each question must have exactly 4 options');
    assert.equal(
      new Set(q.options.map((o) => o.toLowerCase())).size,
      4,
      'all 4 options must be distinct'
    );
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.equal(q.correctAnswer, q.options[q.correctIndex]);
    assert.ok(q.explanation && q.explanation.length > 10, 'explanation must be provided');
  }
}

test('generates at least 5 valid MCQs from a known topic', async () => {
  const quiz = await generateQuiz({ topic: 'Photosynthesis', questionCount: 5, difficulty: 'medium' });
  assertValidQuiz(quiz, 5);
  assert.equal(quiz.engine, 'local-topic-knowledge');
});

test('generates at least 5 valid MCQs from an arbitrary custom topic', async () => {
  const quiz = await generateQuiz({ topic: 'Urban Permaculture Design', questionCount: 6, difficulty: 'hard' });
  assertValidQuiz(quiz, 6);
  assert.equal(quiz.engine, 'local-topic-synthesizer');
});

test('generates at least 5 valid MCQs from uploaded/pasted study material', async () => {
  const studyMaterial = `
    TCP is a connection-oriented transport protocol that guarantees reliable, ordered delivery of data packets.
    UDP is a connectionless protocol that prioritizes low latency over guaranteed packet delivery.
    DNS translates human-readable domain names like example.com into numeric IP addresses.
    TLS provides end-to-end encryption and server authentication for HTTPS web traffic.
    A firewall inspects incoming and outgoing network traffic based on configured security rules.
    Load balancers distribute incoming client requests across multiple backend servers to improve availability.
  `;
  const quiz = await generateQuiz({ studyMaterial, questionCount: 5, difficulty: 'medium' });
  assertValidQuiz(quiz, 5);
  assert.equal(quiz.engine, 'local-material-analyzer');
});

test('enforces minimum of 5 questions even if caller requests fewer', async () => {
  const quiz = await generateQuiz({ topic: 'Machine Learning', questionCount: 2 });
  assertValidQuiz(quiz, 5);
});

test('extractTextFromFile supports txt, md, html, and json study materials', () => {
  const txt = extractTextFromFile('notes.txt', Buffer.from('Photosynthesis converts sunlight into glucose.'));
  assert.equal(txt.text, 'Photosynthesis converts sunlight into glucose.');

  const html = extractTextFromFile('chapter.html', Buffer.from('<h1>Title</h1><p>Stacks use LIFO order.</p>'));
  assert.match(html.text, /Stacks use LIFO order/);

  const json = extractTextFromFile('terms.json', Buffer.from(JSON.stringify({ CPU: 'Central Processing Unit' })));
  assert.match(json.text, /CPU: Central Processing Unit/);
});

test('gradeQuiz computes score, percentage, breakdown, and tiered feedback', async () => {
  const quiz = await generateQuiz({ topic: 'Operating Systems', questionCount: 5 });
  const answers = {};
  // Answer first 4 correctly, 5th incorrectly
  quiz.questions.forEach((q, idx) => {
    answers[q.id] = idx < 4 ? q.correctIndex : (q.correctIndex + 1) % 4;
  });

  const result = gradeQuiz(quiz.questions, answers);
  assert.equal(result.correctCount, 4);
  assert.equal(result.totalQuestions, 5);
  assert.equal(result.percentage, 80);
  assert.equal(result.feedback.tier, 'good');
  assert.equal(result.feedback.badge, 'Great Job');
  assert.equal(result.breakdown.length, 5);
  assert.equal(result.breakdown[4].isCorrect, false);
  assert.equal(result.breakdown[4].correctAnswer, quiz.questions[4].correctAnswer);
});

test('extractTextFromBrowserFile extracts txt, html, and json for static GitHub Pages mode', async () => {
  const makeMockFile = (name, content) => {
    const buf = Buffer.from(content, 'utf8');
    return {
      name,
      size: buf.length,
      text: async () => buf.toString('utf8'),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    };
  };

  const txt = await extractTextFromBrowserFile(makeMockFile('notes.txt', 'Cell respiration creates ATP.'));
  assert.equal(txt.text, 'Cell respiration creates ATP.');
  assert.equal(txt.extension, '.txt');

  const html = await extractTextFromBrowserFile(makeMockFile('notes.html', '<p>HTTP is stateless.</p>'));
  assert.equal(html.text, 'HTTP is stateless.');

  const json = await extractTextFromBrowserFile(makeMockFile('terms.json', JSON.stringify({ RAM: 'Volatile memory' })));
  assert.match(json.text, /RAM: Volatile memory/);
});
