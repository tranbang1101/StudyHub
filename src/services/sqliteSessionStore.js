const session = require('express-session');

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

class SqliteSessionStore extends session.Store {
  constructor({ db, ttlMs = DEFAULT_TTL_MS }) {
    super();
    if (!db) throw new Error('A database connection is required for the session store.');
    this.db = db;
    this.ttlMs = ttlMs;
    this.select = db.prepare('SELECT data, expires_at FROM sessions WHERE sid = ?');
    this.upsert = db.prepare(`INSERT INTO sessions (sid, data, expires_at) VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at`);
    this.remove = db.prepare('DELETE FROM sessions WHERE sid = ?');
    this.updateExpiry = db.prepare('UPDATE sessions SET expires_at = ? WHERE sid = ?');
    this.pruneExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
    this.writeCount = 0;
  }

  get(sid, callback) {
    try {
      const row = this.select.get(sid);
      if (!row || row.expires_at <= Date.now()) {
        if (row) this.remove.run(sid);
        return callback(null, null);
      }
      return callback(null, JSON.parse(row.data));
    } catch (error) {
      return callback(error);
    }
  }

  set(sid, value, callback = () => {}) {
    try {
      const expiresAt = getExpiry(value, this.ttlMs);
      this.upsert.run(sid, JSON.stringify(value), expiresAt);
      this.pruneOccasionally(Date.now());
      return callback(null);
    } catch (error) {
      return callback(error);
    }
  }

  touch(sid, value, callback = () => {}) {
    try {
      this.updateExpiry.run(getExpiry(value, this.ttlMs), sid);
      return callback(null);
    } catch (error) {
      return callback(error);
    }
  }

  destroy(sid, callback = () => {}) {
    try {
      this.remove.run(sid);
      return callback(null);
    } catch (error) {
      return callback(error);
    }
  }

  close() {
    this.select = null;
    this.upsert = null;
    this.remove = null;
    this.updateExpiry = null;
    this.pruneExpired = null;
    this.db = null;
  }

  pruneOccasionally(now) {
    this.writeCount += 1;
    if (this.writeCount % 100 === 0) this.pruneExpired.run(now);
  }
}

function getExpiry(value, fallbackTtl) {
  const expires = value?.cookie?.expires ? new Date(value.cookie.expires).getTime() : NaN;
  const maxAge = Number(value?.cookie?.maxAge);
  if (Number.isFinite(expires)) return expires;
  if (Number.isFinite(maxAge) && maxAge > 0) return Date.now() + maxAge;
  return Date.now() + fallbackTtl;
}

module.exports = SqliteSessionStore;
