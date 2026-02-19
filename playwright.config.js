import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ override: true });

// Normalize ENV
const ENV = (process.env.ENV || 'STAGE').toUpperCase();

// Attach to process globally
process.env.ENV = ENV;

console.log('Running in ENV:', ENV);

export default defineConfig({
  testDir: './tests',

  // globalSetup: './global-setup.js',
  // globalTeardown: './global-teardown.js', 

  workers: 1,          
  fullyParallel: false,
  timeout: 120000,
  retries: 0,
  use: {
    headless: false, // set true in CI
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace:'off'
  },
  reporter: [
  ['list'],
  ['html', { open: 'never' }],
  ['ortoni-report', {
    open: 'never',
    outputFolder: 'ortoni-report',
    filename: 'index.html',
    title: 'Orchestration Automation Execution Report',
    projectName: 'Orchestration Sanity Suite',
    testType: 'E2E',
    authorName: 'Sai Pavan',
    meta: {
      environment: ENV,
      domain: 'Orchestration',
      executionType: 'Sanity',
      executedOn: new Date().toLocaleString(),
    }
  }]
]
  
});
