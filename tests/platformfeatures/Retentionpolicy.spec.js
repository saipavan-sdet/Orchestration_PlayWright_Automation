import { test, expect } from '../base/baseTest.js';
import { Locking } from '../../utils/locking';
import Orchfeatures from '../../utils/Orchfeatures';

test('@platform OP-1556 Orchestration Retention Policy Test', async ({ page , playwright, screenshotHelper}) => {
  try {
    // Jira Test Case Key
    const testCaseKey = 'OP-1556';
    console.log(`Running Test Case: ${testCaseKey}`);

    // Step 1: Login
    console.log('Starting login test...');
    const locking = new Locking(page, playwright);
    await locking.loginWithOTP();
    console.log('Login completed successfully!');

    // Step 2: Click on Templates
    const orchFeatures = new Orchfeatures(page);
    await orchFeatures.TemplatesButton().scrollIntoViewIfNeeded();
    await orchFeatures.TemplatesButton().click();

    // Step 3: Search for template and click Edit
    await page.locator('.ActiveMQTemplate_search_box__QAQk7').click();
    await page.getByRole('textbox', { name: 'Search' }).fill('testing_Demo1');
    await page.getByRole('button', { name: 'Edit' }).click();

    // Step 4: Expand Threshold
    await page.locator(
      'div:nth-child(7) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf > svg'
    ).click();

    // Step 5: Fill random numbers for limit and spinbuttons
    const threshold = String(Math.floor(Math.random() * 50) + 1); // 1–50
    await page.locator('input[name="limit"]').fill(threshold);

    // Random values for spinbuttons (01–99)
    const val1 = String(Math.floor(Math.random() * 99) + 1).padStart(2, '0');
    const val2 = String(Math.floor(Math.random() * 99) + 1).padStart(2, '0');

    const spins = page.getByRole('spinbutton');
    await spins.nth(2).fill(val1);
    await spins.nth(3).fill(val2);

    // Step 6: Save & close
    await page.getByText('Save & Close').click();
    await page.waitForTimeout(3000);

    // Step 7: Reopen template for verification
    await page.getByRole('textbox', { name: 'Search' }).fill('testing_demo1');
    await page.getByRole('button', { name: 'Edit' }).click();

    await page.locator(
      'div:nth-child(7) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf > svg'
    ).click();

    // Step 8: Verify values
    const spinsVerify = page.getByRole('spinbutton');

    const savedLimit = await page.locator('input[name="limit"]').inputValue();
    const savedVal1 = await spinsVerify.nth(2).inputValue();
    const savedVal2 = await spinsVerify.nth(3).inputValue();

    const limitMatch = threshold === savedLimit;
    const match1 = val1 === savedVal1;
    const match2 = val2 === savedVal2;

    if (limitMatch && match1 && match2) {
      console.log('All values verified successfully!');
    } else {
      console.log('Verification failed!');
      console.log('Expected:', threshold, val1, val2);
      console.log('Actual:', savedLimit, savedVal1, savedVal2);
      throw new Error('Retention Policy Verification Failed');
    }

  } catch (error) {
    await screenshotHelper('RetentionPolicy_Test');
    throw error;
  }
});
