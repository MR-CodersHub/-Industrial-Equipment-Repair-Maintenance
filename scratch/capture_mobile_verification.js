const http = require('http');
const https = require('https');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_profile_mobile';

function getWebSocketUrl(port) {
    return new Promise((resolve, reject) => {
        let attempts = 0;
        const check = () => {
            attempts++;
            http.get(`http://127.0.0.1:${port}/json/list`, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed && parsed.length > 0 && parsed[0].webSocketDebuggerUrl) {
                            resolve(parsed[0].webSocketDebuggerUrl);
                        } else {
                            setTimeout(check, 300);
                        }
                    } catch (e) {
                        setTimeout(check, 300);
                    }
                });
            }).on('error', (err) => {
                if (attempts > 30) {
                    reject(new Error('Timeout connecting to Edge debug port: ' + err.message));
                } else {
                    setTimeout(check, 300);
                }
            });
        };
        check();
    });
}

function cdpSend(ws, method, params = {}) {
    return new Promise((resolve, reject) => {
        const id = Math.floor(Math.random() * 1000000);
        const msg = JSON.stringify({ id, method, params });
        
        const handler = (event) => {
            try {
                const res = JSON.parse(event.data);
                if (res.id === id) {
                    ws.removeEventListener('message', handler);
                    if (res.error) reject(res.error);
                    else resolve(res.result);
                }
            } catch (e) {}
        };
        
        ws.addEventListener('message', handler);
        ws.send(msg);
    });
}

async function run() {
    const port = 9333;
    console.log('Spawning headless Edge on port', port);
    const edgeProcess = spawn(edgePath, [
        '--headless',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        'about:blank'
    ]);

    try {
        const wsUrl = await getWebSocketUrl(port);
        console.log('Connected to WS:', wsUrl);

        const ws = new WebSocket(wsUrl);

        await new Promise((res, rej) => {
            ws.addEventListener('open', res);
            ws.addEventListener('error', rej);
        });

        await cdpSend(ws, 'Page.enable');
        await cdpSend(ws, 'DOM.enable');
        await cdpSend(ws, 'Runtime.enable');

        // Set device metrics to mobile phone (iPhone 13/14 size: 390x844)
        await cdpSend(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 390,
            height: 844,
            deviceScaleFactor: 2,
            mobile: true
        });

        // 1. Navigate to home-2.html
        console.log('Navigating to http://localhost:8000/home-2.html');
        await cdpSend(ws, 'Page.navigate', { url: 'http://localhost:8000/home-2.html' });
        await new Promise(r => setTimeout(r, 1500));

        // Screenshot 1: Mobile Header Closed (Shows MachinaCare brand + RTL pill + Theme circle + Hamburger)
        let shot = await cdpSend(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\mobile_home2_header.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved mobile_home2_header.png');

        // 2. Click hamburger menu to open navbar
        await cdpSend(ws, 'Runtime.evaluate', {
            expression: `
                const toggler = document.querySelector('.navbar-toggler');
                if (toggler) toggler.click();
            `
        });
        await new Promise(r => setTimeout(r, 600));

        // Screenshot 2: Mobile Nav Open (Shows Nav Links + Mobile Auth Login/Signup buttons)
        shot = await cdpSend(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\mobile_home2_nav_open.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved mobile_home2_nav_open.png');

        // Close menu
        await cdpSend(ws, 'Runtime.evaluate', {
            expression: `
                const toggler = document.querySelector('.navbar-toggler');
                if (toggler) toggler.click();
            `
        });
        await new Promise(r => setTimeout(r, 400));

        // 3. Scroll to Sector Cards (#industries)
        await cdpSend(ws, 'Runtime.evaluate', {
            expression: `
                const el = document.getElementById('industries') || document.querySelector('.industry-accordion');
                if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
            `
        });
        await new Promise(r => setTimeout(r, 800));

        shot = await cdpSend(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\mobile_home2_sectors.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved mobile_home2_sectors.png');

        // Scroll slightly more to see the next sector card
        await cdpSend(ws, 'Runtime.evaluate', {
            expression: `window.scrollBy(0, 420);`
        });
        await new Promise(r => setTimeout(r, 600));

        shot = await cdpSend(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\mobile_home2_sectors_scroll.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved mobile_home2_sectors_scroll.png');

        // 4. Test Light theme
        await cdpSend(ws, 'Runtime.evaluate', {
            expression: `
                const themeBtn = document.querySelector('.theme-toggle-btn');
                if (themeBtn) themeBtn.click();
            `
        });
        await new Promise(r => setTimeout(r, 600));

        shot = await cdpSend(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\mobile_home2_sectors_light.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved mobile_home2_sectors_light.png');

        ws.close();
        console.log('All screenshots captured successfully!');
    } catch (err) {
        console.error('Error during CDP capture:', err);
    } finally {
        edgeProcess.kill();
    }
}

run();
