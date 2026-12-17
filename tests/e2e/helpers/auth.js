function uniqueEmail(prefix = 'auth-e2e') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
}

async function createTestLearner(request, overrides = {}) {
  const credentials = {
    fullName: overrides.fullName || 'Auth E2E Learner',
    email: overrides.email || uniqueEmail(),
    password: overrides.password || 'studyhub-e2e-secure-pass',
    confirmPassword: overrides.password || 'studyhub-e2e-secure-pass',
    emailVerified: overrides.emailVerified !== false
  };
  const response = await request.post('/__test/users', { data: credentials });
  if (response.status() !== 201) throw new Error(`Test learner fixture failed with HTTP ${response.status()}.`);
  return credentials;
}

async function loginTestLearner(page, request, overrides = {}) {
  const credentials = await createTestLearner(request, overrides);
  await page.goto('/login');
  await page.locator('#login-email').fill(credentials.email);
  await page.locator('#login-password').fill(credentials.password);
  await page.locator('form[action="/login"] button[type="submit"]').click();
  return credentials;
}

module.exports = { uniqueEmail, createTestLearner, loginTestLearner };
