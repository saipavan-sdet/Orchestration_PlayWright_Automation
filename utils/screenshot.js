import fs from 'fs';
import path from 'path';

/**
 * Capture highlighted screenshot of a failed API card
 * @param {import('@playwright/test').Page} page
 * @param {string} apiName
 * @param {number} index
 */
export async function captureApiFailureScreenshot(page, apiName, index) {
  const TEST_RESULTS_DIR = path.join(process.cwd(), 'test-results');
  if (!fs.existsSync(TEST_RESULTS_DIR)) fs.mkdirSync(TEST_RESULTS_DIR, { recursive: true });

  const safeName = apiName.replace(/[^a-zA-Z0-9]/g, '_');

  try {
    const apiTitle = page.locator("div[class*='styles_orch_title__mpCP8']").nth(index);
    const fullApiCard = apiTitle.locator("xpath=ancestor::div[contains(@class,'styles_mason_box_wrap')]");

    if ((await fullApiCard.count()) > 0) {
      await fullApiCard.scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);

      // Highlight
      await fullApiCard.evaluate(el => {
        el.style.border = '4px solid red';
        el.style.background = '#fff3f3';
      });

      // Add label
      await fullApiCard.evaluate((card, api) => {
        const label = document.createElement('div');
        label.id = 'api-name-label';
        label.textContent = `FAILED API: ${api}`;
        Object.assign(label.style, {
          position: 'sticky',
          top: '0',
          backgroundColor: 'rgba(220, 53, 69, 0.9)',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '16px',
          padding: '6px 10px',
          fontFamily: 'Arial, sans-serif',
          zIndex: '1000',
          borderBottom: '2px solid darkred'
        });
        card.prepend(label);
      }, apiName);

      const screenshotPath = path.join(TEST_RESULTS_DIR, `api-failure-${safeName}.png`);
      await fullApiCard.screenshot({ path: screenshotPath });

      // Cleanup label
      await fullApiCard.evaluate(card => {
        const label = card.querySelector('#api-name-label');
        if (label) label.remove();
      });

      console.log(`Screenshot captured: ${screenshotPath}`);
      return screenshotPath;
    }
  } catch (err) {
    console.warn('Screenshot capture failed:', err.message);
  }
}
