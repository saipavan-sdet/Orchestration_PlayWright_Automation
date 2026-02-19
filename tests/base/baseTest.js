import { test as base, chromium } from '@playwright/test';
import { JiraHelper } from '../../utils/jiratokenandupload';
import { captureApiFailureScreenshot } from '../../utils/screenshot';

import fs from 'fs';
import path from 'path';

const STE_KEY = process.env.STE_KEY;

export const test = base.extend({
  context: async ({}, use) => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    await use(context);
    await context.close();
    await browser.close();
  },

  page: async ({ context }, use) => {
    const page = await context.newPage();
    await use(page);
  },

  jira: async ({}, use) => {
    const jira = new JiraHelper();
    await jira.generateXrayToken();
    await use(jira);
  },

  screenshotHelper: async ({ page }, use) => {
    await use(async (name) => {
      await captureApiFailureScreenshot(page, name);
    });
  }
});

// test.afterEach(async ({}, testInfo) => {
//   const statusMap = {
//     passed: 'PASSED',
//     failed: 'FAILED',
//     timedOut: 'FAILED',
//     skipped: 'SKIPPED'
//   };

//   const status = statusMap[testInfo.status] || 'FAILED';
//   const match = testInfo.title.match(/OP-\d+/);

//   if (!match) return;

//   const testKey = match[0];
//   collectedResults[testKey] = status;

//   console.log(`Collected → ${testKey}: ${status}`);
// });

// test.afterAll(async () => {
//   if (!Object.keys(collectedResults).length) return;

//   console.log('Uploading all results to Jira...');

//   try {
//     const jira = new JiraHelper();
//     await jira.generateXrayToken();

//     await jira.uploadResultsToXray(process.env.STE_KEY, collectedResults);

//     console.log('All results uploaded successfully.');
//   } catch (err) {
//     console.error('Final Jira upload failed:', err.message);
//   }
// });


/**
 *  GUARANTEED Jira upload
 */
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
    await jira.uploadResultsToXray(process.env.STE_KEY, {
      [testKey]: status
    });

    console.log(`Uploaded ${testKey} → ${status}`);
  } catch (err) {
    console.error(`Jira upload failed for ${testKey}:`, err.message);
  }
});







