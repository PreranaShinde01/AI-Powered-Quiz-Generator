const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_STORE_PATH = path.join(__dirname, '..', 'data', 'users.json');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function createAuthStore(storePath = DEFAULT_STORE_PATH) {
  const sessions = new Map();

  function loadData() {
    try {
      if (!fs.existsSync(storePath)) {
        return { users: [], history: [] };
      }
      const raw = fs.readFileSync(storePath, 'utf8');
      const parsed = JSON.parse(raw || '{}');
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch {
      return { users: [], history: [] };
    }
  }

  function saveData(data) {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(data, null, 2), 'utf8');
  }

  function sanitizeUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }

  function signup({ name, email, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (cleanName.length < 2) {
      const err = new Error('Please enter your full name (at least 2 characters).');
      err.statusCode = 400;
      throw err;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const err = new Error('Please enter a valid email address.');
      err.statusCode = 400;
      throw err;
    }
    if (rawPassword.length < 6) {
      const err = new Error('Password must be at least 6 characters long.');
      err.statusCode = 400;
      throw err;
    }

    const data = loadData();
    if (data.users.some((u) => u.email === cleanEmail)) {
      const err = new Error('An account with this email already exists. Please log in.');
      err.statusCode = 409;
      throw err;
    }

    const user = {
      id: crypto.randomUUID(),
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(rawPassword),
      createdAt: new Date().toISOString(),
    };

    data.users.push(user);
    saveData(data);

    const token = createSession(user.id);
    return { user: sanitizeUser(user), token };
  }

  function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanEmail || !rawPassword) {
      const err = new Error('Email and password are required.');
      err.statusCode = 400;
      throw err;
    }

    const data = loadData();
    const user = data.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const token = createSession(user.id);
    return { user: sanitizeUser(user), token };
  }

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId, createdAt: Date.now() });
    return token;
  }

  function getUserFromToken(token) {
    if (!token) return null;
    const session = sessions.get(token);
    if (!session) return null;
    const data = loadData();
    const user = data.users.find((u) => u.id === session.userId);
    return user ? sanitizeUser(user) : null;
  }

  function logout(token) {
    if (token) sessions.delete(token);
  }

  function recordAttempt(userId, attempt) {
    if (!userId) return null;
    const data = loadData();
    const entry = {
      id: crypto.randomUUID(),
      userId,
      title: String(attempt.title || 'Quiz'),
      difficulty: String(attempt.difficulty || 'medium'),
      correctCount: Number(attempt.correctCount) || 0,
      totalQuestions: Number(attempt.totalQuestions) || 0,
      percentage: Number(attempt.percentage) || 0,
      badge: String(attempt.badge || ''),
      completedAt: new Date().toISOString(),
    };
    data.history.unshift(entry);
    // Keep most recent 50 entries across store
    data.history = data.history.slice(0, 50);
    saveData(data);
    return entry;
  }

  function getUserHistory(userId, limit = 5) {
    if (!userId) return [];
    const data = loadData();
    return data.history.filter((h) => h.userId === userId).slice(0, limit);
  }

  return {
    signup,
    login,
    logout,
    getUserFromToken,
    recordAttempt,
    getUserHistory,
  };
}

module.exports = {
  createAuthStore,
  parseCookies,
};
