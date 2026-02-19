const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
require('dotenv').config();

// ================= PATHS =================
const REPORT_DIR = path.join(__dirname, 'ortoni-report');
const TEST_RESULTS_DIR = path.join(__dirname, 'test-results');
const VIDEO_DIR = path.join(REPORT_DIR, 'ortoni-data');

// ================= WAIT FOR LATEST REPORT =================
async function waitForLatestReport(timeout = 60000, interval = 1000) {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const htmlFiles = fs.readdirSync(REPORT_DIR).filter(f => f.endsWith('.html'));

    if (htmlFiles.length > 0) {
      const latestFile = htmlFiles
        .map(file => {
          const filePath = path.join(REPORT_DIR, file);
          return { file, mtime: fs.statSync(filePath).mtime.getTime() };
        })
        .sort((a, b) => b.mtime - a.mtime)[0].file;

      const reportPath = path.join(REPORT_DIR, latestFile);

      if (fs.statSync(reportPath).size > 0) {
        return { latestFile, reportPath };
      }
    }

    await new Promise(r => setTimeout(r, interval));
  }

  throw new Error('Timed out waiting for Ortoni report');
}

// ================= PARSE REPORT =================
function parseReport(reportPath) {
  const htmlContent = fs.readFileSync(reportPath, 'utf-8');
  const $ = cheerio.load(htmlContent);

  let passed = 0, failed = 0, skipped = 0, total = 0;
  let suiteStartTime = 'N/A', suiteEndTime = 'N/A', totalDuration = 'N/A';

  const jsonScript = $('#__ORTONI_REPORT_DATA__').html();

  if (jsonScript) {
    try {
      const data = JSON.parse(jsonScript);
      const summary = data.data.summary;

      passed = summary.overAllResult.pass || 0;
      failed = summary.overAllResult.fail || 0;
      skipped = summary.overAllResult.skip || 0;
      total = summary.overAllResult.total || 0;

      suiteEndTime = summary.lastRunDate || 'N/A';

      if (suiteEndTime !== 'N/A' && summary.totalDuration) {
        const endDate = new Date(suiteEndTime);
        const startDate = new Date(endDate.getTime() - summary.totalDuration);

        suiteStartTime = startDate.toLocaleTimeString('en-GB', { hour12: true });
        totalDuration = `${Math.floor(summary.totalDuration / 60000)}m ${Math.floor(
          (summary.totalDuration % 60000) / 1000
        )}s`;
      }
    } catch (err) {
      console.warn('Failed to parse Ortoni JSON');
    }
  }

  return { passed, failed, skipped, total, suiteStartTime, suiteEndTime, totalDuration };
}
// ================= RENAME INDEX REPORT =================
function renameIndexReport() {
  const indexPath = path.join(REPORT_DIR, 'index.html');

  if (fs.existsSync(indexPath)) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const newFileName = `Orchestration-sanity-${timestamp}.html`;
    const newFilePath = path.join(REPORT_DIR, newFileName);

    fs.renameSync(indexPath, newFilePath);
    console.log(`index.html renamed to ${newFileName}`);
  } else {
    console.log('index.html not found. Skipping rename.');
  }
}


// ================= SEND EMAIL =================
async function sendEmail() {
      renameIndexReport();

  const { latestFile, reportPath } = await waitForLatestReport();
  const {
    passed,
    failed,
    skipped,
    total,
    suiteStartTime,
    suiteEndTime,
    totalDuration
  } = parseReport(reportPath);

  const transporter = nodemailer.createTransport({
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_FROM,
      pass: process.env.EMAIL_PASSWORD
    }
  });

  const today = new Date().toLocaleDateString('en-GB');
  const status = failed > 0 ? 'FAILED' : 'PASSED';

  // ================= ATTACHMENTS =================
  const attachments = [
    {
      filename: latestFile,
      path: reportPath,
      contentType: 'text/html'
    }
  ];

  //  Attach ONLY screenshots created during execution (no duplicates)
  if (fs.existsSync(TEST_RESULTS_DIR)) {
    const screenshots = fs
      .readdirSync(TEST_RESULTS_DIR)
      .filter(f => f.endsWith('.png'));

    screenshots.forEach(file => {
      attachments.push({
        filename: file,
        path: path.join(TEST_RESULTS_DIR, file),
        contentType: 'image/png'
      });
    });
  }

  // Attach videos (optional)
  if (fs.existsSync(VIDEO_DIR)) {
    const videos = fs.readdirSync(VIDEO_DIR).filter(f => f.endsWith('.webm'));

    videos.forEach(file => {
      attachments.push({
        filename: file,
        path: path.join(VIDEO_DIR, file),
        contentType: 'video/webm'
      });
    });
  }

  // ================= EMAIL BODY =================
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: process.env.EMAIL_TO,
    subject: `Orchestration QA Automation Report | ${process.env.ENV} | ${today}`,
    html: `
      <div style="font-family: Arial, sans-serif; color:#212529;">
        <h2 style="text-align:center; color:#007bff;">
          Orchestration QA Automation Report
        </h2>

        <p style="text-align:center;">
          Execution Summary for QA Orchestration Tests
        </p>

        <table border="1" cellpadding="12" cellspacing="0"
          style="border-collapse:collapse; width:600px; margin:20px auto;">
          <tr><th>Execution Start Time</th><td>${suiteStartTime}</td></tr>
          <tr><th>Execution End Time</th><td>${suiteEndTime}</td></tr>
          <tr><th>Total Duration</th><td>${totalDuration}</td></tr>
          <tr><th>Total Tests</th><td>${total}</td></tr>
          <tr style="background:#d4edda;"><th>PASSED</th><td>${passed}</td></tr>
          <tr style="background:#f8d7da;"><th>FAILED</th><td>${failed}</td></tr>
          <tr style="background:#fff3cd;"><th>SKIPPED</th><td>${skipped}</td></tr>
          <tr><th>Status</th><td><b>${status}</b></td></tr>
          <tr><th>Report File</th><td>${latestFile}</td></tr>
        </table>

        <p style="text-align:center; font-size:0.9em;">
          📎 Detailed HTML report, screenshots & videos are attached.
        </p>

        <p style="text-align:center;">
          Regards,<br/>
          <b>Emmadi Sai Pavan</b><br/>
          Orchestration QA Team
        </p>
      </div>
    `,
    attachments
  };

  await transporter.sendMail(mailOptions);
  console.log('Email sent successfully');
}

// ================= RUN =================
sendEmail().catch(err => {
  console.error('Email sending failed:', err);
  process.exit(1);
});
