const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { extractTextFromFile } = require('./src/textExtractor');
const { generateQuiz } = require('./src/quizGenerator');
const { gradeQuiz } = require('./src/grader');
const { createAuthStore, parseCookies } = require('./src/authStore');

const SESSION_COOKIE = 'quiz_session';

const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function buildSessionCookieHeader(token, maxAgeSeconds = 60 * 60 * 24 * 7) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

function readRequestBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload exceeds 5 MB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * Parse a single uploaded file from a multipart/form-data payload.
 * @param {Buffer} body
 * @param {string} contentType
 * @returns {{ filename: string, buffer: Buffer } | null}
 */
function parseMultipartFile(body, contentType) {
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) return null;
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const delimiter = `--${boundary}`;
  const raw = body.toString('latin1');
  const parts = raw.split(delimiter);

  for (const part of parts) {
    if (!part || part === '--\r\n' || part === '--') continue;
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;

    const headerSection = part.slice(0, headerEnd);
    const filenameMatch = headerSection.match(/filename="([^"]+)"/i);
    if (!filenameMatch) continue;

    // Trim leading/trailing CRLF belonging to multipart framing
    let contentSlice = part.slice(headerEnd + 4);
    if (contentSlice.endsWith('\r\n')) {
      contentSlice = contentSlice.slice(0, -2);
    }

    return {
      filename: path.basename(filenameMatch[1]),
      buffer: Buffer.from(contentSlice, 'latin1'),
    };
  }

  return null;
}

function serveStaticFile(reqPath, res) {
  const cleanPath = reqPath === '/' ? '/index.html' : reqPath.split('?')[0];
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Content-Length': content.length,
    });
    res.end(content);
  });
}

function createServer(options = {}) {
  const authStore = createAuthStore(options.usersStorePath);

  return http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const urlPath = (req.url || '/').split('?')[0];
    const cookies = parseCookies(req.headers.cookie);
    const sessionToken = cookies[SESSION_COOKIE] || '';
    const currentUser = authStore.getUserFromToken(sessionToken);

    try {
      if (method === 'GET' && urlPath === '/api/health') {
        return sendJson(res, 200, {
          status: 'ok',
          llmConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
        });
      }

      if (method === 'GET' && urlPath === '/api/auth/me') {
        if (!currentUser) {
          return sendJson(res, 401, { user: null, error: 'Not authenticated.' });
        }
        return sendJson(res, 200, { user: currentUser });
      }

      if (method === 'POST' && urlPath === '/api/auth/signup') {
        const body = await readRequestBody(req);
        const payload = JSON.parse(body.toString('utf8') || '{}');
        const { user, token } = authStore.signup(payload);
        return sendJson(
          res,
          201,
          { user },
          { 'Set-Cookie': buildSessionCookieHeader(token) }
        );
      }

      if (method === 'POST' && urlPath === '/api/auth/login') {
        const body = await readRequestBody(req);
        const payload = JSON.parse(body.toString('utf8') || '{}');
        const { user, token } = authStore.login(payload);
        return sendJson(
          res,
          200,
          { user },
          { 'Set-Cookie': buildSessionCookieHeader(token) }
        );
      }

      if (method === 'POST' && urlPath === '/api/auth/logout') {
        authStore.logout(sessionToken);
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildSessionCookieHeader('', 0) }
        );
      }

      if (method === 'GET' && urlPath === '/api/history') {
        if (!currentUser) {
          return sendJson(res, 401, { error: 'Not authenticated.' });
        }
        return sendJson(res, 200, { history: authStore.getUserHistory(currentUser.id, 6) });
      }

      if (method === 'POST' && urlPath === '/api/upload') {
        const body = await readRequestBody(req);
        const contentType = String(req.headers['content-type'] || '');

        let filename = '';
        let fileBuffer = null;

        if (contentType.includes('multipart/form-data')) {
          const parsed = parseMultipartFile(body, contentType);
          if (!parsed) {
            return sendJson(res, 400, { error: 'No file found in multipart upload.' });
          }
          filename = parsed.filename;
          fileBuffer = parsed.buffer;
        } else {
          const json = JSON.parse(body.toString('utf8') || '{}');
          if (!json.filename || !json.contentBase64) {
            return sendJson(res, 400, { error: 'Provide filename and contentBase64.' });
          }
          filename = path.basename(String(json.filename));
          fileBuffer = Buffer.from(String(json.contentBase64), 'base64');
        }

        const extracted = extractTextFromFile(filename, fileBuffer);
        return sendJson(res, 200, {
          filename,
          extension: extracted.extension,
          characterCount: extracted.text.length,
          text: extracted.text,
        });
      }

      if (method === 'POST' && urlPath === '/api/generate') {
        const body = await readRequestBody(req);
        const payload = JSON.parse(body.toString('utf8') || '{}');
        const quiz = await generateQuiz(payload);
        return sendJson(res, 200, quiz);
      }

      if (method === 'POST' && urlPath === '/api/grade') {
        const body = await readRequestBody(req);
        const payload = JSON.parse(body.toString('utf8') || '{}');
        const result = gradeQuiz(payload.questions, payload.answers);
        if (currentUser) {
          authStore.recordAttempt(currentUser.id, {
            title: payload.quizTitle || 'Quiz',
            difficulty: payload.difficulty || 'medium',
            correctCount: result.correctCount,
            totalQuestions: result.totalQuestions,
            percentage: result.percentage,
            badge: result.feedback.badge,
          });
        }
        return sendJson(res, 200, result);
      }

      if (method === 'GET') {
        return serveStaticFile(urlPath, res);
      }

      return sendJson(res, 405, { error: 'Method Not Allowed' });
    } catch (err) {
      const status = err instanceof SyntaxError ? 400 : err.statusCode || 400;
      return sendJson(res, status, { error: err.message || 'Unexpected server error.' });
    }
  });
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`AI-Powered Quiz Generator running at http://localhost:${PORT}`);
  });
}

module.exports = { createServer };
