const path = require('node:path');

const projectRoot = __dirname;

module.exports = {
  apps: [{
    name: 'studyhub',
    cwd: projectRoot,
    script: path.join(projectRoot, 'src/app.js'),
    node_args: '--expose-gc',
    exec_mode: 'fork',
    instances: 1,
    autorestart: true,
    min_uptime: '10s',
    max_restarts: 5,
    exp_backoff_restart_delay: 1000,
    restart_delay: 5000,
    kill_timeout: 10000,
    max_memory_restart: '512M',
    watch: false,
    time: true,
    out_file: path.join(projectRoot, 'logs/studyhub-out.log'),
    error_file: path.join(projectRoot, 'logs/studyhub-error.log'),
    env: {
      NODE_ENV: 'development',
      HOST: '127.0.0.1',
      HOST_ROUTING_STRICT: 'true',
      PORT: '3000',
      APP_URL: 'https://studyhub.local',
      PUBLIC_APP_URL: 'https://studyhub.local',
      PORTAL_APP_URL: 'https://studyhub.app.local',
      TRUST_PROXY: 'loopback',
      COOKIE_SECURE: 'true'
    }
  }]
};
