const fs = require('fs');
const path = require('path');

function deleteIfExists(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`🧹 Cleaned ${dir}`);
  }
}

module.exports = async () => {
  deleteIfExists(path.resolve('test-results'));
  deleteIfExists(path.resolve('playwright-report'));
  deleteIfExists(path.resolve('ortoni-report'));
};