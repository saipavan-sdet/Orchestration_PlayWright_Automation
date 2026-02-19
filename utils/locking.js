import { expect } from '@playwright/test';
import { OutlookLogin } from '../utils/outlookLogin';

export class Locking {
  constructor(page, playwright) {
    this.page = page;
    this.playwright = playwright;

    const ENV = (process.env.ENV || 'STAGE').toUpperCase();
    const prefix = ENV;

    this.LOGIN_URL = process.env[`${prefix}_ORCH_URL`];
    this.EMAIL = process.env[`${prefix}_ORCH_EMAIL`];
    this.OUTLOOK_URL = process.env[`${prefix}_OUTLOOK_URL`];

    if (!this.LOGIN_URL) throw new Error(`LOGIN_URL missing for ENV=${ENV}`);

    console.log('ENV:', ENV);
    console.log('LOGIN_URL:', this.LOGIN_URL);
    console.log('EMAIL:', this.EMAIL);
  }

  async loginWithOTP() {

    for (let attempt = 1; attempt <= 3; attempt++) {

      try {

        console.log(`\n Login Attempt: ${attempt}`);
        console.log('Navigating to Login Page');

        await this.page.goto(this.LOGIN_URL, {
          waitUntil: 'domcontentloaded',
          timeout: 120000,
        });

        await this.page.fill('input[name="email"]', this.EMAIL);
        await this.page.getByRole('button', { name: 'Continue' }).click();

        console.log('Opening Outlook to fetch OTP');

        const outlookContext = await OutlookLogin.getPersistentContext();
        const outlookPage = outlookContext.pages()[0] || await outlookContext.newPage();

        await outlookPage.goto(this.OUTLOOK_URL, {
          waitUntil: 'domcontentloaded',
          timeout: 300000,
        });

        await outlookPage.waitForTimeout(10000);

        const otpMail = outlookPage.locator("div[role='option']:has-text('OTP')").first();
        await otpMail.waitFor({ timeout: 60000 });
        await otpMail.click();

        const emailBody = await outlookPage.locator("div[class='BIZfh']").innerText();
        const otpMatch = emailBody.match(/([0-9A-Z]\s+){5}[0-9A-Z]/i);

        if (!otpMatch) throw new Error('OTP not found');

        const otp = otpMatch[0].replace(/\s+/g, '');
        console.log('Extracted OTP:', otp);

        await outlookPage.close();

        for (let i = 0; i < otp.length; i++) {
          await this.page.fill(`input[name="${i}"]`, otp[i]);
        }

        await this.page.getByRole('button', { name: 'Sign In' }).click();

        await this.page.waitForTimeout(5000);

        //  Check Invalid OTP
        if (await this.page.locator('text=Invalid OTP.').isVisible().catch(() => false)) {

          console.log('Invalid OTP detected');

          if (attempt === 3) {

            await this.page.screenshot({
              path: `screenshots/login-failed.png`,
              fullPage: true
            });

            throw new Error('Login failed after 3 attempts due to Invalid OTP');
          }

          console.log('Retrying login...');
          continue;
        }

        //  Success
        await expect(this.page).toHaveTitle('Orchelysis Dashboard');

        console.log('Sign In successful');
        console.log('------------------------------------');

        return; // exit method if success

      } catch (error) {

        console.error(`Attempt ${attempt} failed`);

        if (attempt === 3) {
          console.error('Login with OTP failed after 3 attempts');
          throw error;
        }

        console.log('Retrying...');
      }
    }
  }
}
