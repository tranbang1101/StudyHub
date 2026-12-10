const { loadConfig } = require('../config/env');
const { initializeDatabase } = require('./migrator');

function main() {
  const config = loadConfig();
  const { db, appliedMigrations, appliedSeeds } = initializeDatabase(config.dbPath);

  console.log(`[StudyHub DB] Initialized at: ${config.dbPath}`);
  console.log(`[StudyHub DB] Applied migrations: ${appliedMigrations.length ? appliedMigrations.join(', ') : 'none (up to date)'}`);
  console.log(`[StudyHub DB] Applied seeds: ${appliedSeeds.length ? appliedSeeds.join(', ') : 'none (up to date)'}`);

  db.close();
}

if (require.main === module) {
  main();
}

module.exports = { main };
