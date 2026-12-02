import { randomBytes, scrypt as scryptCallback, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import express from 'express';
import rateLimit from 'express-rate-limit';

const scrypt = promisify(scryptCallback);
const serverDirectory = dirname(fileURLToPath(import.meta.url));
const databaseDirectory = join(serverDirectory, 'data');
mkdirSync(databaseDirectory, { recursive: true });

const database = new Database(join(databaseDirectory, 'case-simulator.sqlite'));
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');
database.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS account_state (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance REAL NOT NULL DEFAULT 250 CHECK (balance >= 0),
    inventory_json TEXT NOT NULL DEFAULT '[]'
  );
`);
database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());

const findUserByEmail = database.prepare('SELECT * FROM users WHERE email = ?');
const findUserById = database.prepare('SELECT id, email FROM users WHERE id = ?');
const findSessionUser = database.prepare(`
  SELECT users.id, users.email
  FROM sessions
  JOIN users ON users.id = sessions.user_id
  WHERE sessions.token_hash = ? AND sessions.expires_at > ?
`);
const createUser = database.prepare(`
  INSERT INTO users (email, password_salt, password_hash, created_at)
  VALUES (?, ?, ?, ?)
`);
const createSession = database.prepare(`
  INSERT INTO sessions (token_hash, user_id, expires_at)
  VALUES (?, ?, ?)
`);
const deleteSession = database.prepare('DELETE FROM sessions WHERE token_hash = ?');
const ensureAccountState = database.prepare(`
  INSERT OR IGNORE INTO account_state (user_id) VALUES (?)
`);
const findAccountState = database.prepare(`
  SELECT balance, inventory_json FROM account_state WHERE user_id = ?
`);
const updateAccountState = database.prepare(`
  UPDATE account_state SET balance = ?, inventory_json = ? WHERE user_id = ?
`);

const app = express();
const sessionCookieName = 'case_session';
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const isProduction = process.env.NODE_ENV === 'production';
const fakeSalt = randomBytes(16);
const fakePasswordHash = await scrypt(randomBytes(32).toString('hex'), fakeSalt, 64);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Слишком много попыток. Попробуйте позже.' }
});

function getSessionToken(request) {
  const cookies = request.headers.cookie?.split(';') ?? [];
  const cookie = cookies.map(value => value.trim()).find(value => value.startsWith(`${sessionCookieName}=`));
  return cookie?.slice(sessionCookieName.length + 1) || null;
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function setSessionCookie(response, token) {
  response.cookie(sessionCookieName, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: sessionDurationMs
  });
}

function clearSessionCookie(response) {
  response.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/'
  });
}

function createLoginSession(response, userId) {
  const token = randomBytes(32).toString('hex');
  createSession.run(hashToken(token), userId, Date.now() + sessionDurationMs);
  setSessionCookie(response, token);
}

function validateCredentials(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') return 'Введите почту и пароль.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Введите корректный адрес электронной почты.';
  if (password.length < 8) return 'Пароль должен содержать не менее 8 символов.';
  if (Buffer.byteLength(password, 'utf8') > 128) return 'Пароль слишком длинный.';
  return null;
}

function requireAuthenticatedUser(request, response, next) {
  const token = getSessionToken(request);
  if (!token) {
    response.status(401).json({ error: 'Войдите в аккаунт.' });
    return;
  }

  const tokenHash = hashToken(token);
  const user = findSessionUser.get(tokenHash, Date.now());
  if (!user) {
    deleteSession.run(tokenHash);
    clearSessionCookie(response);
    response.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
    return;
  }

  request.authenticatedUser = user;
  next();
}

function readAccountState(userId) {
  ensureAccountState.run(userId);
  const state = findAccountState.get(userId);
  return {
    balance: state.balance,
    inventory: JSON.parse(state.inventory_json)
  };
}

app.get('/api/auth/me', (request, response) => {
  const token = getSessionToken(request);
  if (!token) {
    response.json({ user: null });
    return;
  }

  const user = findSessionUser.get(hashToken(token), Date.now());
  if (!user) {
    deleteSession.run(hashToken(token));
    clearSessionCookie(response);
    response.json({ user: null });
    return;
  }

  response.json({ user });
});

app.post('/api/auth/register', authRateLimit, async (request, response) => {
  const { email, password } = request.body ?? {};
  const validationError = validateCredentials(email, password);
  if (validationError) {
    response.status(400).json({ error: validationError });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (findUserByEmail.get(normalizedEmail)) {
    response.status(409).json({ error: 'Аккаунт с такой почтой уже существует.' });
    return;
  }

  const salt = randomBytes(16);
  const passwordHash = await scrypt(password, salt, 64);
  const result = createUser.run(
    normalizedEmail,
    salt.toString('hex'),
    passwordHash.toString('hex'),
    Date.now()
  );

  const user = findUserById.get(result.lastInsertRowid);
  createLoginSession(response, user.id);
  response.status(201).json({ user });
});

app.post('/api/auth/login', authRateLimit, async (request, response) => {
  const { email, password } = request.body ?? {};
  const validationError = validateCredentials(email, password);
  if (validationError) {
    response.status(400).json({ error: validationError });
    return;
  }

  const userRecord = findUserByEmail.get(email.trim().toLowerCase());
  const salt = userRecord ? Buffer.from(userRecord.password_salt, 'hex') : fakeSalt;
  const expectedHash = userRecord ? Buffer.from(userRecord.password_hash, 'hex') : fakePasswordHash;
  const actualHash = await scrypt(password, salt, 64);
  const passwordMatches = expectedHash.length === actualHash.length && timingSafeEqual(expectedHash, actualHash);

  if (!userRecord || !passwordMatches) {
    response.status(401).json({ error: 'Неверная почта или пароль.' });
    return;
  }

  const user = findUserById.get(userRecord.id);
  createLoginSession(response, user.id);
  response.json({ user });
});

app.post('/api/auth/logout', (request, response) => {
  const token = getSessionToken(request);
  if (token) deleteSession.run(hashToken(token));
  clearSessionCookie(response);
  response.json({ success: true });
});

app.get('/api/account/state', requireAuthenticatedUser, (request, response) => {
  response.json(readAccountState(request.authenticatedUser.id));
});

app.put('/api/account/state', requireAuthenticatedUser, (request, response) => {
  const { balance, inventory } = request.body ?? {};
  const validInventory = Array.isArray(inventory) && inventory.every(item =>
    item && typeof item === 'object' && !Array.isArray(item) &&
    Number.isInteger(item.id) &&
    typeof item.name === 'string' &&
    typeof item.rarity === 'string' &&
    typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
  );

  if (typeof balance !== 'number' || !Number.isFinite(balance) || balance < 0 || !validInventory) {
    response.status(400).json({ error: 'Некорректные данные баланса или инвентаря.' });
    return;
  }

  ensureAccountState.run(request.authenticatedUser.id);
  updateAccountState.run(balance, JSON.stringify(inventory), request.authenticatedUser.id);
  response.json({ success: true });
});

const buildDirectory = join(serverDirectory, '..', 'dist');
app.use(express.static(buildDirectory));
app.use((request, response, next) => {
  if (request.path.startsWith('/api/')) {
    next();
    return;
  }
  response.sendFile(join(buildDirectory, 'index.html'), error => {
    if (error) next(error);
  });
});

app.use((error, request, response, next) => {
  console.error(error);
  if (response.headersSent) {
    next(error);
    return;
  }
  response.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, '127.0.0.1', () => {
  console.log(`Authentication server listening on http://127.0.0.1:${port}`);
});
