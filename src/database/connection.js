const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

let activeConnection = null;

/**
 * Create a configured SQLite connection using better-sqlite3.
 * Automatically ensures the parent directory exists for file-backed databases.
 *
 * @param {string} dbPath
 * @returns {import('better-sqlite3').Database}
 */
function createConnection(dbPath) {
  if (!dbPath) {
    throw new Error('Database path is required.');
  }

  if (dbPath !== ':memory:') {
    const parentDir = path.dirname(dbPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');

  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  return db;
}

/**
 * Get or create the singleton SQLite connection for the application.
 *
 * @param {string} dbPath
 * @returns {import('better-sqlite3').Database}
 */
function getConnection(dbPath) {
  if (!activeConnection || !activeConnection.open) {
    activeConnection = createConnection(dbPath);
  }
  return activeConnection;
}

/**
 * Close the singleton SQLite connection if open.
 */
function closeConnection() {
  if (activeConnection && activeConnection.open) {
    activeConnection.close();
  }
  activeConnection = null;
}

module.exports = {
  createConnection,
  getConnection,
  closeConnection
};
