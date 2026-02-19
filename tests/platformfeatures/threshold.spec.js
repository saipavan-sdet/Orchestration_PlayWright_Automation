import { test, expect } from '../base/baseTest.js';
import { Locking } from '../../utils/locking';
import Orchfeatures from '../../utils/Orchfeatures';

test('@platform OP-1560 Orchestration Threshold feature test', async ({ page , playwright, screenshotHelper }) => {
    //  Jira Test Key
    const jiraTestKey = 'OP-1560';
    console.log(`Running Jira Test Case: ${jiraTestKey}`);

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

    // Step 4: Expand Threshold section
    await page.locator('div:nth-child(9) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf > svg').click();

    // Step 5: Check “Active” checkbox if not already checked
    const activeCheckbox = page.getByRole('checkbox', { name: 'Active' }).nth(1);
    if (!(await activeCheckbox.isChecked())) {
        await activeCheckbox.check();
    }

    // Step 6: Fill Day, Month, and Year with random numbers
    const spinButtons = page.getByRole('spinbutton');
    const randomValue = () => String(Math.floor(Math.random() * 99 + 1)).padStart(2, '0');

    const val1 = randomValue();
    const val2 = randomValue();
    const val3 = randomValue();

    await spinButtons.nth(2).fill(val1);
    await spinButtons.nth(3).fill(val2);
    await spinButtons.nth(4).fill(val3);

    // Step 7: Save and close
    await page.getByText('Save & Close').click();
    await page.waitForTimeout(3000);

    // Step 8: Reopen template to verify
    await page.getByRole('textbox', { name: 'Search' }).fill('testing_demo1');
    await page.getByRole('button', { name: 'Edit' }).click();

    // Expand Threshold section again
    await page.locator('div:nth-child(9) > .accordion_accord_head__p7f0C > .accordion_accord_icon__7zszf > svg').click();

    // Step 9: Read back values
    const act1 = await spinButtons.nth(2).inputValue();
    const act2 = await spinButtons.nth(3).inputValue();
    const act3 = await spinButtons.nth(4).inputValue();

    // Step 10: Verify values
    if (val1 === act1 && val2 === act2 && val3 === act3) {
        console.log('Values verified successfully!');
    } else {
        console.error(`Verification failed! Expected: ${val1}, ${val2}, ${val3} | Actual: ${act1}, ${act2}, ${act3}`);
        await screenshotHelper('Threshold_Test');
        throw error;
    }
});