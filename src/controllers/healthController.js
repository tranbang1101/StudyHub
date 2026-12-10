/**
 * Phase 0 controllers for verifying Express + EJS + SQLite readiness.
 */

/**
 * Query real system metadata from SQLite without fabricating statistics.
 *
 * @param {import('better-sqlite3').Database} db
 * @returns {object}
 */
function getSystemSnapshot(db) {
  const settingsRows = db.prepare('SELECT key, value FROM system_settings').all();
  const settings = Object.fromEntries(settingsRows.map((row) => [row.key, row.value]));

  const roles = db.prepare('SELECT code, name FROM roles ORDER BY id ASC').all();
  const tiers = db.prepare('SELECT code, name FROM subscription_tiers ORDER BY id ASC').all();
  const migrations = db
    .prepare('SELECT version, name, applied_at FROM schema_migrations ORDER BY version ASC')
    .all();

  return {
    settings,
    roles,
    tiers,
    migrations
  };
}

/**
 * Render the Phase 0 home verification page.
 */
function renderHome(req, res, next) {
  try {
    const db = req.app.locals.db;
    const config = req.app.locals.config;
    const snapshot = getSystemSnapshot(db);

    res.render('public/index', {
      title: `${snapshot.settings.platform_name || config.appName} — Khởi tạo hệ thống`,
      tagline:
        snapshot.settings.platform_tagline ||
        'Kết nối tri thức, kiến tạo hành trình học tập.',
      snapshot,
      environment: config.nodeEnv
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Return JSON health check including real SQLite connectivity check.
 */
function getHealth(req, res) {
  const db = req.app.locals.db;
  const config = req.app.locals.config;

  try {
    const ping = db.prepare('SELECT 1 AS ok').get();
    const migrationCount = db
      .prepare('SELECT COUNT(*) AS count FROM schema_migrations')
      .get().count;

    res.status(200).json({
      status: 'ok',
      app: config.appName,
      environment: config.nodeEnv,
      database: {
        connected: ping && ping.ok === 1,
        migrationsApplied: migrationCount
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      app: config.appName,
      database: {
        connected: false
      },
      message: err.message
    });
  }
}

module.exports = {
  getSystemSnapshot,
  renderHome,
  getHealth
};
