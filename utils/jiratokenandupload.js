const { request } = require('@playwright/test');
require('dotenv').config();

class JiraHelper {
  constructor() {
    this.xrayToken = null;
  }

  //  Generate Xray token
  async generateXrayToken() {
    const clientId = process.env.XRAY_CLIENT_ID;
    const clientSecret = process.env.XRAY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('XRAY_CLIENT_ID or XRAY_CLIENT_SECRET missing in .env');
    }

    const apiRequest = await request.newContext({
      extraHTTPHeaders: {
        'Content-Type': 'application/json'
      }
    });

    try {
      const response = await apiRequest.post(
        'https://xray.cloud.getxray.app/api/v1/authenticate',
        {
          data: {
            client_id: clientId,
            client_secret: clientSecret
          }
        }
      );

      if (!response.ok()) {
        throw new Error(await response.text());
      }

      this.xrayToken = (await response.text()).replace(/"/g, '');
      console.log('Xray token generated');
    } finally {
      await apiRequest.dispose();
    }
  }

  // Upload test results to STE
  async uploadResultsToXray(steKey, testResults) {
    if (!this.xrayToken) {
      throw new Error('Xray token not generated yet');
    }

    if (!steKey) {
      throw new Error('STE_KEY not provided');
    }

    const apiRequest = await request.newContext({
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.xrayToken}`
      }
    });

    const payload = {
      testExecutionKey: steKey,
      info: {
        description: 'Results uploaded automatically from Playwright'
      },
      tests: Object.entries(testResults).map(([testKey, status]) => ({
        testKey,
        status
      }))
    };

    try {
      const response = await apiRequest.post(
        'https://xray.cloud.getxray.app/api/v2/import/execution',
        { data: payload }
      );

      if (!response.ok()) {
        throw new Error(await response.text());
      }

      console.log(`📤 Uploaded result to Xray → ${steKey}`);
    } finally {
      await apiRequest.dispose();
    }
  }
}

module.exports = { JiraHelper };
