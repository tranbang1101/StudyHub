const path = require('path');
const express = require('express');
const session = require('express-session');
const SqliteSessionStore = require('./services/sqliteSessionStore');

const { loadConfig } = require('./config/env');
const { initializeDatabase } = require('./database/migrator');
const indexRoutes = require('./routes/index');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const { renderIcon } = require('./utils/icons');
const { loadCurrentUser, restoreRememberedSession } = require('./middlewares/auth');
const { hostRouting } = require('./middlewares/hostRouting');
const { createAuthEmailService } = require('./services/authEmailService');
const { createAuthRateLimiter } = require('./services/authRateLimiter');
const crypto = require('crypto');

/**
 * Create and configure the Express application without binding to a network port.
 *
 * @param {object} [options]
 * @param {object} [options.config]
 * @param {import('better-sqlite3').Database} [options.db]
 * @returns {import('express').Express}
 */
function createApp(options = {}) {
  const config = options.config || loadConfig();
  const dbInit = options.db
    ? { db: options.db }
    : initializeDatabase(config.dbPath);

  const app = express();
  app.locals.config = config;
  app.locals.db = dbInit.db;
  app.locals.icon = renderIcon;
  app.locals.sessionStore = new SqliteSessionStore({ db: app.locals.db });
  app.locals.authEmailService = createAuthEmailService(config);
  app.locals.authRateLimiter = createAuthRateLimiter(config.sessionSecret, Date.now, { testMode: config.isTest });

  app.disable('x-powered-by');
  // Trust only the actual local reverse proxy; never enable forwarded-header trust globally.
  app.set('trust proxy', config.trustProxy ? 'loopback' : false);
  app.use((req, res, next) => {
    const nonce = crypto.randomBytes(18).toString('base64');
    const publicOrigin = new URL(config.publicAppUrl).origin;
    const portalOrigin = new URL(config.portalAppUrl).origin;
    res.locals.cspNonce = nonce;
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}'`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' https: data: blob:",
        "font-src 'self' https: data:",
        "media-src 'self' https:",
        "connect-src 'self'",
        `form-action 'self' ${publicOrigin} ${portalOrigin}`,
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "object-src 'none'"
      ].join('; ')
    });
    if (config.isProduction && req.secure) {
      res.set('Strict-Transport-Security', 'max-age=31536000');
    }
    next();
  });
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    next();
  });

  app.use(express.urlencoded({ extended: true, limit: '32kb', parameterLimit: 100 }));
  app.use(express.json({ limit: '32kb' }));
  app.use(express.static(path.join(config.rootDir, 'public')));

  app.use(
    session({
      name: 'studyhub.sid',
      secret: config.sessionSecret,
      store: app.locals.sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.secureCookies,
        maxAge: config.sessionMaxAgeMs
      }
    })
  );

  app.use(restoreRememberedSession(app.locals.db, config));
  app.use(loadCurrentUser(app.locals.db));
  app.use(hostRouting);

  app.use('/', indexRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

/**
 * Initialize database and start the HTTP server.
 *
 * @param {object} [options]
 * @returns {{ app: import('express').Express, server: import('http').Server, config: object }}
 */
function startServer(options = {}) {
  const config = options.config || loadConfig();
  const app = createApp({ config, db: options.db });

  const server = app.listen(config.port, config.host, () => {
    console.log(`[StudyHub] Server running at ${config.appUrl} (${config.nodeEnv})`);
  });

  let isShuttingDown = false;
  const shutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    server.close(() => {
      if (typeof global.gc === 'function') global.gc();
      if (app.locals.sessionStore) app.locals.sessionStore.close();
      if (typeof global.gc === 'function') global.gc();
      if (app.locals.db && app.locals.db.open) app.locals.db.close();
      if (typeof global.gc === 'function') global.gc();
      process.exitCode = 0;
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return { app, server, config };
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApp,
  startServer
};
