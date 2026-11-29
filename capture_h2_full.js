const { execSync } = require('child_process');
const path = require('path');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const workspaceDir = __dirname;
const tmpDir = path.join(process.env.TEMP, 'machina_h2_full_' + Date.now());

const cmd = `"${chromePath}" --headless=new --disable-gpu --no-sandbox --user-data-dir="${tmpDir}" --window-size=1400,3200 --screenshot="h2_full_light.png" "file:///${workspaceDir.replace(/\\/g, '/')}/home-2.html"`;
execSync(cmd, { stdio: 'pipe' });
console.log('Capture complete');
