const { spawn, spawnSync } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const port = 3100;
const baseUrl = `http://127.0.0.1:${port}`;
let serverProcess;
let aiProviderProcess;

function portIsInUse(checkPort = port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: '127.0.0.1', port: checkPort });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', (error) => {
      if (error.code === 'ECONNREFUSED') resolve(false);
      else reject(error);
    });
  });
}

function healthCheck() {
  return new Promise((resolve) => {
    const request = http.get(`${baseUrl}/health`, (response) => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.setTimeout(500, () => {
      request.destroy();
      resolve(false);
    });
    request.on('error', () => resolve(false));
  });
}

async function waitForServer(timeoutMs = 15000) {
  const endAt = Date.now() + timeoutMs;
  while (Date.now() < endAt) {
    if (serverProcess.exitCode !== null) throw new Error(`Test server exited with code ${serverProcess.exitCode}.`);
    if (await healthCheck()) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Test server did not become healthy at ${baseUrl}.`);
}

function runNode(script, args = [], env = process.env) {
  const result = spawnSync(process.execPath, [path.join(rootDir, script), ...args], {
    cwd: rootDir,
    stdio: 'inherit',
    env
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

async function terminateServer() {
  if (!serverProcess || serverProcess.exitCode !== null) return;
  serverProcess.kill('SIGKILL');
  await new Promise((resolve) => {
    const timeout = setTimeout(resolve, 3000);
    serverProcess.once('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function terminateAiProvider() {
  if (!aiProviderProcess || aiProviderProcess.exitCode !== null) return;
  aiProviderProcess.kill('SIGKILL');
  await new Promise((resolve) => {
    const timeout = setTimeout(resolve, 3000);
    aiProviderProcess.once('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function waitForAiProvider(timeoutMs = 5000) {
  const url = 'http://127.0.0.1:3101/health';
  const endAt = Date.now() + timeoutMs;
  while (Date.now() < endAt) {
    if (aiProviderProcess.exitCode !== null) throw new Error('AI mock provider exited unexpectedly.');
    const healthy = await new Promise((resolve) => {
      const request = http.get(url, (response) => {
        response.resume();
        resolve(response.statusCode === 200);
      });
      request.setTimeout(300, () => { request.destroy(); resolve(false); });
      request.on('error', () => resolve(false));
    });
    if (healthy) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('AI mock provider did not become healthy.');
}

async function main() {
  const mode = process.argv[2] || 'all';
  if (!['all', 'e2e'].includes(mode)) throw new Error('Usage: node scripts/test-runner.js [all|e2e]');
  if (await portIsInUse(port)) throw new Error(`Port ${port} is already in use; stop that process before running E2E tests.`);
  if (await portIsInUse(3101)) throw new Error('Port 3101 is already in use; stop that process before running E2E tests.');

  if (mode === 'all') {
    const unitExitCode = runNode('node_modules/vitest/vitest.mjs', ['run']);
    if (unitExitCode !== 0) return unitExitCode;
  }

  const testEnv = {
    ...process.env,
    NODE_ENV: 'test',
    PORT: String(port),
    APP_NAME: 'StudyHub',
    APP_URL: baseUrl,
    PUBLIC_APP_URL: 'http://studyhub.local:3100',
    PORTAL_APP_URL: 'http://studyhub.app.local:3100',
    DB_PATH: 'data/studyhub.e2e.db',
    SESSION_SECRET: 'studyhub-e2e-test-secret',
    AI_PROVIDER: 'openai-compatible',
    AI_BASE_URL: 'http://127.0.0.1:3101/v1',
    AI_MODEL: 'studyhub-test-model',
    AI_API_KEY: '',
    AI_TIMEOUT_MS: '3000',
    AI_E2E_MOCK: '1'
  };
  const fixtureExitCode = runNode('tests/fixtures/seed-assessment.js', [], testEnv);
  if (fixtureExitCode !== 0) return fixtureExitCode;
  const playwrightArgs = process.argv.slice(3);
  aiProviderProcess = spawn(process.execPath, ['tests/fixtures/mock-ai-provider.js'], {
    cwd: rootDir,
    env: { ...testEnv, AI_MOCK_PORT: '3101' },
    stdio: 'inherit'
  });
  serverProcess = spawn(process.execPath, ['--expose-gc', 'src/app.js'], {
    cwd: rootDir,
    env: testEnv,
    stdio: 'inherit'
  });

  try {
    await waitForAiProvider();
    await waitForServer();
    return runNode('node_modules/@playwright/test/cli.js', ['test', ...playwrightArgs], testEnv);
  } finally {
    await terminateServer();
    await terminateAiProvider();
  }
}

main().then((exitCode) => {
  process.exitCode = exitCode ?? 0;
}).catch(async (error) => {
  console.error(error.message);
  await terminateServer();
  await terminateAiProvider();
  process.exitCode = 1;
});
