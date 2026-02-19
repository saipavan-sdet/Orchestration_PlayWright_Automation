import { test, expect } from '../base/baseTest.js';
import { Locking } from '../../utils/locking'; 

test('@platform OP-1557 Orchestration Deletion Policy Test', async ({ page ,playwright, screenshotHelper}) => {
  try {
    // Set Jira test case key manually
    const testCaseKey = 'OP-1557';
    console.log(`Running Test Case: ${testCaseKey}`);

    // Step 1: Login first
    console.log('Starting login test...');
    const locking = new Locking(page, playwright);
    await locking.loginWithOTP();
    console.log('Login completed successfully!');

    // Step 2: Navigate Dashboard → Sleeping → All Activities
    const dashboardLink = page.getByRole('link', { name: 'Dashboard' }).first();
    await dashboardLink.waitFor();
    await dashboardLink.click();

    await page.getByText('Sleeping').waitFor();
    await page.getByText('Sleeping').click();

    const allActivitiesButton = page.getByRole('button', { name: 'All Activities' }).first();
    await allActivitiesButton.waitFor();
    await allActivitiesButton.click();

    console.log('Starting Deletion Policy test...');

    // Locate table
    const table = page.locator("table[aria-label='purchases']").nth(1);

    await table.waitFor({ state: 'visible', timeout: 10000 });

    // -----------------------------------
    // Find column index for "Activity Id"
    // -----------------------------------
    const headers = table.locator('thead tr th');
    const headerCount = await headers.count();

    let activityIdIndex = -1;

    for (let i = 0; i < headerCount; i++) {
      const headerText = (await headers.nth(i).innerText()).trim();
      if (headerText.toLowerCase() === 'activity id') {
        activityIdIndex = i;
        break;
      }
    }

    if (activityIdIndex === -1) {
      throw new Error('Activity Id column not found!');
    }

    // Capture first activityId
    const firstRow = table.locator('tbody tr').first();
    const activityIdCell = firstRow.locator('td').nth(activityIdIndex);
    const activityId = (await activityIdCell.innerText()).trim();

    console.log('Captured activityId:', activityId);

    // Delete workflow
    const deleteButton = page.getByRole('button', { name: 'Delete' }).first();
    await deleteButton.waitFor({ state: 'visible', timeout: 10000 });
    await deleteButton.click();

    // Optional cancel
    // await page.getByRole('button', { name: 'No' }).click();

    //If real delete needed, use:
    await page.getByRole('button', { name: 'Yes, Delete it!' }).click();

    // Verify deletion
    await page.reload();

    const deletedCell = page.getByRole('cell', { name: activityId });

    if ((await deletedCell.count()) === 0) {
      console.log(`Activity ID '${activityId}' successfully deleted.`);
    } else {
      console.error(`Activity ID '${activityId}' is still present.`);
    }

  } catch (error) {
      await screenshotHelper('Deletionpolicy');
      throw error;
  }
});
