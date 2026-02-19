import { test, expect } from '../base/baseTest.js';
import { DatabaseConfig } from '../../utils/databaseConfig';
import { Locking } from '../../utils/locking';
import { captureApiFailureScreenshot } from '../../utils/screenshot';
import { OrderApi } from '../../utils/orderApi.js';


test('@Orch OP-1273 MTN - Order Management orchestration', async ({ page, playwright, screenshotHelper }) => {

  // 🔹 Jira Test Case Mapping
  
  // Set Jira test case key manually
    const testCaseKey = 'OP-1273';
    console.log(`Running Test Case: ${testCaseKey}`);


// // Initialize API helper
// const orderApi = new OrderApi('YOUR_BEARER_TOKEN');

// // Create order
// const newOrder = {
//   name: 'New Order',
//   description: 'New order description',
//   orderRef: null,
//   reference: 'Testrre32f',
//   userId: '4e16c9edc175a6823588c88a9bb2ede2',
//   totalPrice: 44.0,
//   shippingPrice: 54.0,
//   orderDate: '2025-06-05T10:08:53Z',
//   plannedDispatchDate: '2025-06-24T18:30:00Z',
// };
// const createdOrder = await orderApi.createOrder(newOrder);

// // Update order (if needed later)
// await orderApi.updateOrder(createdOrder.orderId, { totalPrice: 50 });

// // Change status once processing is complete
// await orderApi.changeStatus(createdOrder.orderId, 'shipped');
// await orderApi.changeStatus(createdOrder.orderId, 'delivered');


  /* ---------------- DB VALIDATION ---------------- */

  const db = new DatabaseConfig();
  await db.connect();

  const dbResult = await db.executeQuery(
  'select * from oncilla.order order by modifiedDate desc LIMIT 1'
);


  let orderId, status;

  if (dbResult.length > 0) {
    orderId = dbResult[0].orderId;
    status = dbResult[0].status;

    console.log('Order ID from DB:', orderId);
    console.log('Status from DB:', status);
  }

  await db.closeConnection();
  console.log('DB closed successfully....');
  console.log('___________________________');

  /* ---------------- LOGIN ---------------- */

  const locking = new Locking(page, playwright);
  await locking.loginWithOTP();

  /* ---------------- DASHBOARD SEARCH ---------------- */

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByRole('textbox', { name: 'Search' }).fill('Mtn-OrderManagement');
  await page.getByRole('button', { name: 'All Activities' }).click();

  /* ---------------- TABLE HANDLING ---------------- */

  const table = page.locator("table[aria-label='purchases']").nth(1);
  await table.waitFor({ state: 'visible', timeout: 10000 });

  // Find "Activity Id" column index
  const headers = table.locator('thead tr th');
  const headerCount = await headers.count();

  let activityIdIndex = -1;

  for (let i = 0; i < headerCount; i++) {
    const text = (await headers.nth(i).innerText()).trim();
    if (text.toLowerCase() === 'activity id') {
      activityIdIndex = i;
      break;
    }
  }

  if (activityIdIndex === -1) {
    throw new Error('Activity Id column not found!');
  }

  /* ---------------- FILTER ---------------- */

  await page.getByText('Filter').click();
  await page.getByRole('button', { name: '7D' }).click();
  await page.getByRole('button', { name: 'Apply Filter' }).click();

  /* ---------------- CAPTURE ACTIVITY ID ---------------- */

  const firstRow = table.locator('tbody tr').first();
  const activityId = (await firstRow
    .locator('td')
    .nth(activityIdIndex)
    .innerText()).trim();

  console.log('Captured activityId:', activityId);

  /* ---------------- VIEW DETAILS ---------------- */

  const viewButton = page.getByRole('button', { name: 'View' }).first();
  await viewButton.waitFor({ state: 'visible', timeout: 10000 });
  await viewButton.click();

  console.log(`Clicked 'View' for Activity Id: ${activityId}`);

  /* ---------------- API DETAILS ---------------- */

  await page.waitForSelector("div[class*='styles_mason_box_wrap']", {
    timeout: 60000
  });

  const child = page.locator("div[class*='styles_mason_tbl__onOcd']");
const viewDetailsBtn = child.locator("div[class='styles_viewDetailsBtn__X3ImC']");

// Wait for button to appear
await viewDetailsBtn.waitFor({ state: 'visible', timeout: 20000 });

// Click View Details
await viewDetailsBtn.click();
console.log("Clicked on View Details....");

// Give time for API blocks to fully load
await page.waitForTimeout(12000);


  /* ---------------- API STATUS VALIDATION ---------------- */

 const apiDivs = page.locator("div[class*='styles_mason_box_wrap']");
const totalDivs = await apiDivs.count();

console.log('Total API divs found:', totalDivs);

for (let i = 0; i < totalDivs; i++) {
  const currentDiv = apiDivs.nth(i);

  // Scroll to API block before processing
  await currentDiv.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);

  const rows = currentDiv
    .locator("div[class='styles_lbl_value_col__cNTQR']")
    .nth(2);

  const ellipsisCells = rows.locator("div[class*='styles_ellipsis_text']");
  const cellCount = await ellipsisCells.count();

  const apiName = (
    await page
      .locator("div[class*='styles_orch_title__mpCP8']")
      .nth(i)
      .innerText()
  ).trim();

  console.log(`Checking API: ${apiName}`);

  if (cellCount > 20) {
    const statusCode = (await ellipsisCells.nth(35).innerText()).trim();

    if (statusCode === '200') {
      console.log(`${apiName} : API Passed with Statuscode 200`);
    } else {
      console.log(`API ${apiName} failed with Statuscode: ${statusCode}`);
      const error = (await ellipsisCells.nth(37).innerText()).trim();
      console.log('Json:', error);
      console.log("______________________________________");

      // Capture screenshot
      await captureApiFailureScreenshot(page, apiName, i);

      // Stop test immediately
      throw new Error(`API "${apiName}" failed with status ${statusCode}`);
    }
    } else {
      console.log('__________________________________________');
      console.log(`${apiName} : Passed with Statuscode 200`);
      console.log('__________________________________________');
    }
  }
});
