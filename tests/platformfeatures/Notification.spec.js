import { test, expect } from '../base/baseTest.js';
import { randomUUID } from 'crypto';
import { Locking } from '../../utils/locking.js';
import Orchfeatures from '../../utils/Orchfeatures.js';

test('@platform OP-1559 Orchestration Notification Test', async ({ page , playwright, screenshotHelper}) => {
  try {
    // Jira Test Case Key
    const testCaseKey = 'OP-1559';
    console.log(`Running Test Case: ${testCaseKey}`);

    // Step 1: Login
    console.log('Starting login test...');
    const locking = new Locking(page, playwright);
    await locking.loginWithOTP();
    console.log('Login completed successfully!');

    // Click on Templates
    const orchFeatures = new Orchfeatures(page);
    const templatesBtn = orchFeatures.TemplatesButton();

    await templatesBtn.scrollIntoViewIfNeeded(); // debug support
    await templatesBtn.click();

    // Search for template
    await page.locator('.ActiveMQTemplate_search_box__QAQk7').click();
    await page.getByRole('textbox', { name: 'Search' }).fill('testing_Demo1');

    await page.getByRole('button', { name: 'Edit' }).click();

    // Expand Notification accordion
    await page.locator(
      'div:nth-child(8) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf > svg'
    ).click();

    // Handle Active checkbox
    const activeCheckbox = page.getByRole('checkbox', { name: 'Active' }).nth(1);

    if (!(await activeCheckbox.isChecked())) {
      await activeCheckbox.check();
    }

    // Select "Generic Api Notification"
    await page.getByText('Generic Api Notification').click();
    await page.getByRole('option', { name: 'Generic Api Notification' }).click();

    // Select "XXX - All codes"
    await page.getByRole('button', { name: 'Select an option' }).click();
    await page.getByRole('option', { name: 'XXX - All codes' }).click();

    // Generate random email
    const randomPrefix = randomUUID().substring(0, 8);
    const randomEmail = `${randomPrefix}@eseye.com`;

    const emailInput = page.locator('input[name="value"]');
    await emailInput.fill(randomEmail);
    await page.getByRole('button', { name: 'Add' }).click();

    // Save
    await page.getByText('Save & Close').click();

    await page.waitForTimeout(3000);

    // Verify email
    await page.getByRole('textbox', { name: 'Search' }).fill('testing_demo1');
    await page.getByRole('button', { name: 'Edit' }).click();

    await page.locator(
      'div:nth-child(8) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf'
    ).click();

    const addedEmail = page.getByText(randomEmail);

    await page.waitForTimeout(1000);

    if (await addedEmail.isVisible()) {
      await page.getByText('Remove').click();
      console.log('Verified successfully...');
    }

    await page.getByText('Save & Close').click();

  } catch (error) {
    await screenshotHelper('Notification_Test');
    throw error;
  }
});
