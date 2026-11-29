const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_drawer_verify';

function getWs(port) {
    return new Promise((resolve, reject) => {
        let count = 0;
        const fn = () => {
            count++;
            http.get(`http://127.0.0.1:${port}/json/list`, res => {
                let d = ''; res.on('data', c => d += c);
                res.on('end', () => {
                    try {
                        const list = JSON.parse(d);
                        const target = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
                        if (target) resolve(target.webSocketDebuggerUrl);
                        else setTimeout(fn, 200);
                    } catch(e) { setTimeout(fn, 200); }
                });
            }).on('error', err => { if (count > 25) reject(err); else setTimeout(fn, 200); });
        };
        fn();
    });
}

function send(ws, method, params = {}) {
    return new Promise((resolve, reject) => {
        const id = Math.floor(Math.random() * 100000);
        const onMsg = (e) => {
            try {
                const res = JSON.parse(e.data);
                if (res.id === id) {
                    ws.removeEventListener('message', onMsg);
                    if (res.error) reject(res.error);
                    else resolve(res.result);
                }
            } catch(err) {}
        };
        ws.addEventListener('message', onMsg);
        ws.send(JSON.stringify({ id, method, params }));
    });
}

async function main() {
    const port = 9980;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');

        const brainDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1';

        // 1. MOBILE DRAWER OPEN TEST (390x844)
        console.log('Testing Mobile Drawer Open on industries.html...');
        await send(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 390,
            height: 844,
            deviceScaleFactor: 2,
            mobile: true
        });
        await send(ws, 'Page.navigate', { url: 'http://localhost:8000/industries.html' });
        await new Promise(r => setTimeout(r, 1200));

        // Click the hamburger toggler to open menu
        await send(ws, 'Runtime.evaluate', {
            expression: `
                const toggler = document.querySelector('.navbar-toggler');
                if (toggler) toggler.click();
            `
        });
        await new Promise(r => setTimeout(r, 600));

        const mobileDrawerReport = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const drawer = document.getElementById('mainNav');
                    const dupRtl = drawer ? drawer.querySelector('#directionToggle') : null;
                    const dupTheme = drawer ? drawer.querySelector('#themeToggle') : null;
                    const dupDrop = drawer ? drawer.querySelector('.dropdown') : null;

                    const isVisible = (el) => {
                        if (!el) return false;
                        const s = window.getComputedStyle(el);
                        return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
                    };

                    return {
                        drawerOpen: drawer ? drawer.classList.contains('show') : false,
                        dupRtlVisible: isVisible(dupRtl),
                        dupThemeVisible: isVisible(dupTheme),
                        dupDropdownVisible: isVisible(dupDrop)
                    };
                })()
            `,
            returnByValue: true
        });
        console.log('MOBILE DRAWER REPORT:\n', JSON.stringify(mobileDrawerReport.result.value, null, 2));

        let shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(`${brainDir}\\verified_mobile_drawer_clean.png`, Buffer.from(shot.data, 'base64'));
        console.log('Saved verified_mobile_drawer_clean.png');

        // 2. DESKTOP TEST - Ensure Desktop Tools Still Visible (1920x1080)
        console.log('Testing Desktop Tools on industries.html...');
        await send(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 1920,
            height: 1080,
            deviceScaleFactor: 1,
            mobile: false
        });
        await send(ws, 'Page.navigate', { url: 'http://localhost:8000/industries.html' });
        await new Promise(r => setTimeout(r, 1200));

        const desktopReport = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const rtl = document.getElementById('directionToggle');
                    const theme = document.getElementById('themeToggle');
                    const isVisible = (el) => {
                        if (!el) return false;
                        const s = window.getComputedStyle(el);
                        return s.display !== 'none' && s.visibility !== 'hidden';
                    };
                    return {
                        desktopRtlVisible: isVisible(rtl),
                        desktopThemeVisible: isVisible(theme)
                    };
                })()
            `,
            returnByValue: true
        });
        console.log('DESKTOP TOOLS REPORT:\n', JSON.stringify(desktopReport.result.value, null, 2));

        shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(`${brainDir}\\verified_desktop_tools_intact.png`, Buffer.from(shot.data, 'base64'));
        console.log('Saved verified_desktop_tools_intact.png');

        ws.close();
        console.log('Verification completed successfully!');
    } catch(e) {
        console.error('Error:', e);
    } finally {
        proc.kill();
    }
}

main();
