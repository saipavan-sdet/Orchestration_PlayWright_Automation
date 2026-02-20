// basetest.js
import { test as base, chromium } from '@playwright/test';
import { JiraHelper } from '../../utils/jiratokenandupload';
import { captureApiFailureScreenshot } from '../../utils/screenshot';

import fs from 'fs';
import path from 'path';

const STE_KEY = process.env.STE_KEY;

export const test = base.extend({
  // Jira helper, initialized once per test
  jira: async ({}, use) => {
    const jira = new JiraHelper();
    await jira.generateXrayToken(); // generate token before tests
    await use(jira);
  },

  // Browser context per test
  context: async ({}, use) => {
    const browser = await chromium.launch({
      headless: false,
      args: ['--start-maximized']
    });
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: null
    });

    await use(context); // test runs here

    // close after test completes
    await context.close();
    await browser.close();
  },

  // Page per test
  page: async ({ context }, use) => {
    const page = await context.newPage();
    await use(page); // test runs here
  },

  // Optional screenshot helper
  screenshotHelper: async ({ page }, use) => {
    await use(async (name) => {
      await captureApiFailureScreenshot(page, name);
    });
  }
});

// ------------------- AFTER EACH -------------------
// Mimics Java @AfterMethod: uploads to Jira before browser closes
test.afterEach(async ({ jira }, testInfo) => {
  const statusMap = {
    passed: 'PASSED',
    failed: 'FAILED',
    timedOut: 'FAILED',
    skipped: 'SKIPPED'
  };

  const status = statusMap[testInfo.status] || 'FAILED';
  const match = testInfo.title.match(/OP-\d+/);
  if (!match) return;

  const testKey = match[0];
  console.log(`Uploading → ${testKey}: ${status}`);

  try {
    // upload results before browser/context closes
    await jira.uploadResultsToXray(STE_KEY, { [testKey]: status });
    console.log(`Uploaded ${testKey} → ${status}`);
  } catch (err) {
    console.error(`Jira upload failed for ${testKey}:`, err.message);
  }
});
