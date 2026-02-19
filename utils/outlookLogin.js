import { chromium } from '@playwright/test';

export class OutlookLogin {
  static async getPersistentContext() {
    return await chromium.launchPersistentContext(
      'outlook-session',
      {
        headless: false,
        channel: 'chrome',
        viewport: null,
        args: ['--start-maximized']
      }
    );
  }
}
