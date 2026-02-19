import { test, expect } from '../base/baseTest.js';
import { Locking } from '../../utils/locking';

test('@platform OP-1558 Orchestration Retry feature test', async ({ page, playwright, screenshotHelper }) => {

    // Set Jira test case key manually
    const testCaseKey = 'OP-1558';
    console.log(`Running Test Case: ${testCaseKey}`);

    // 0 Trigger template via API
    const apiRequest = await playwright.request.newContext();
    const response = await apiRequest.post(
        'https://ui-service.stage.aws.eseye.io/orchestration/template/testtemplate',
        {
            data: { test1: 'test2' },
            headers: { 'Content-Type': 'application/json' },
        }
    );
    console.log(await response.text());
    console.log('Template successfully triggered from API...');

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

    // Enter template name
    await page.locator('.table_search_box__YjsPm input[type="text"]').fill('Testing_Demo1');

    const allActivitiesButton = page.getByRole('button', { name: 'All Activities' }).first();
    await allActivitiesButton.waitFor();
    await allActivitiesButton.click();

    const table = page.locator("table[aria-label='purchases']").nth(1);
    await table.waitFor({ state: 'visible', timeout: 10000 });

    // Step 3Find the column index for "Activity Id"
    const headers = table.locator('thead tr th');
    let activityIdIndex = -1;
    const headerCount = await headers.count();
    for (let i = 0; i < headerCount; i++) {
        const headerText = (await headers.nth(i).innerText()).trim();
        if (headerText.toLowerCase() === 'activity id') {
            activityIdIndex = i;
            break;
        }
    }
    if (activityIdIndex === -1) throw new Error('Activity Id column not found!');

    // Capture first activityId
    const firstRow = table.locator('tbody tr').first();
    const activityIdCell = firstRow.locator('td').nth(activityIdIndex);
    const activityId = (await activityIdCell.innerText()).trim();
    console.log('Captured activityId:', activityId);

    // Step 6: Click "View" for the first row
    const viewButton = page.getByRole('button', { name: 'View' }).nth(0);
    await viewButton.waitFor({ state: 'visible', timeout: 10000 });
    await viewButton.click();
    console.log("Clicked 'View' for Activity Id:", activityId);

    await page.waitForTimeout(10000);

    // Step 7: Retry mechanism verification
    const apiBlocks = page.locator("div[class*='styles_mason_box_wrap']");
    const totalBlocks = await apiBlocks.count();
    console.log('Total API Blocks Found:', totalBlocks);

    for (let i = 0; i < totalBlocks; i++) {
        const currentBlock = apiBlocks.nth(i);
        const apiName = (await currentBlock.locator("div[class*='styles_orch_title__mpCP8']").innerText()).trim();

        const valueColumns = currentBlock.locator("div[class*='styles_lbl_value_col__cNTQR']");
        const colCount = await valueColumns.count();
        console.log('colCount:', colCount);

        if (colCount > 3) { // Skip if not enough columns
            const statusCode = (await valueColumns.locator("div[class*='styles_ellipsis_text']").nth(2).innerText()).trim();
            console.log('ApiStatusCode:', statusCode);

            if (statusCode !== '200') {
                const currentError = (await valueColumns.locator("div[class*='styles_ellipsis_text']").nth(3).innerText()).trim();
                console.log(`${apiName} Error: ${currentError}`);

                for (let z = 6; z <= colCount; z++) {
                    if (z % 2 === 0) {
                        const error = (await valueColumns.locator("div[class*='styles_ellipsis_text']").nth(3).innerText()).trim();
                        if (error === currentError) {
                            console.log('Same error, Retry Logic is working properly...');
                        } else {
                            console.log('Retry logic not working properly...');
                            await screenshotHelper('Retentionpolicy');
                            throw error;
                        }
                    }
                }
            } else {
                console.log('Proceeding to next block...');
            }
        }
    }

    console.log('Retry feature test completed!');
});