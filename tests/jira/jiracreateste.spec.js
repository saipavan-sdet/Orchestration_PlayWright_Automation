import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// ---------- CONFIG ----------
const JIRA_URL = 'https://siam4eseye.atlassian.net/rest/api/2/issue';

// Same values you used in Java
const PROJECT_ID = '10095';
const ISSUE_TYPE_ID = '10038';
const PARENT_ID = '35913';

// File where STE key will be stored (used by other tests)
const STE_FILE = path.join(process.cwd(), '.ste-key');

// Read from .env (RECOMMENDED)
const JIRA_EMAIL = process.env.JIRA_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;
const Env=process.env.ENV;

if (!JIRA_EMAIL || !JIRA_API_TOKEN) {
  throw new Error('JIRA_EMAIL or JIRA_API_TOKEN is missing in .env');
}

// Create Basic Auth (same as Java Base64 string)
const BASIC_AUTH = Buffer
  .from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`)
  .toString('base64');

// --------------------------------------------

test('Create Jira STE', async ({ request }) => {
  const currentDate = new Date().toISOString().split('T')[0];

  const body = {
    fields: {
      project: { id: PROJECT_ID },
      issuetype: { id: ISSUE_TYPE_ID },
      summary: `${Env} Playwright OrchestrationExecution ${currentDate}`,
      parent: { id: PARENT_ID }
    }
  };

  const response = await request.post(JIRA_URL, {
    headers: {
      Authorization: `Basic ${BASIC_AUTH}`,
      'Content-Type': 'application/json'
    },
    data: body
  });

  const responseText = await response.text();
  console.log('Jira Response:', responseText);

  // Fail fast if Jira rejected the request
  if (!response.ok()) {
    throw new Error(`STE creation failed: ${responseText}`);
  }

  // Parse response
  let respJson;
  try {
    respJson = JSON.parse(responseText);
  } catch {
    throw new Error('Jira response is not valid JSON');
  }

  if (!respJson.key) {
    throw new Error(`STE key not found in Jira response: ${responseText}`);
  }

  const steKey = respJson.key;

  console.log('STE Created Successfully!');
  console.log('STE Key:', steKey);

  // Save STE key so other tests can reuse it
  fs.writeFileSync(STE_FILE, steKey, 'utf-8');
  console.log('💾 STE key saved to:', STE_FILE);

  expect(steKey).toBeTruthy();
});
