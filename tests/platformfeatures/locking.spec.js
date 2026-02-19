import { test, expect } from '../base/baseTest.js';
import { Locking } from '../../utils/locking.js';

test('@platform OP-1555 Orchestration OTP Login Test', async ({ page, playwright, screenshotHelper }) => {
  const testCaseKey = 'OP-1555';
  console.log(`Running Test Case: ${testCaseKey}`);

  // Use your Locking utility
  const locking = new Locking(page);

  await locking.loginWithOTP();
});