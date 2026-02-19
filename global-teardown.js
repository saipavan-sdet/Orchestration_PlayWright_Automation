// const { execSync } = require('child_process');

// module.exports = async () => {
//   try {
//     console.log('📄 Copying Ortoni report...');
//     execSync('node scripts/copy-ortoni-report.js', { stdio: 'inherit' });

//     console.log('📧 Sending report email...');
//     execSync('node send-report-email.js', { stdio: 'inherit' });
//   } catch (err) {
//     console.error('❌ Global teardown failed', err);
//   }
// };