const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_sticky_verify';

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
    const port = 9960;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--window-size=1920,1080',
        'about:blank'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');

        const brainDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1';

        // 1. DESKTOP TEST (1920x1080)
        console.log('Testing Desktop Sticky Navbar...');
        await send(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 1920,
            height: 1080,
            deviceScaleFactor: 1,
            mobile: false
        });
        await send(ws, 'Page.navigate', { url: 'http://localhost:8000/home-2.html' });
        await new Promise(r => setTimeout(r, 1200));

        // Scroll down 750px
        await send(ws, 'Runtime.evaluate', {
            expression: `window.scrollTo({ top: 750, behavior: 'instant' });`
        });
        await new Promise(r => setTimeout(r, 500));

        const desktopReport = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const header = document.querySelector('.site-header');
                    const r = header.getBoundingClientRect();
                    return {
                        scrollY: window.scrollY,
                        headerTop: Math.round(r.top),
                        headerBottom: Math.round(r.bottom),
                        headerHeight: Math.round(r.height),
                        isSticky: Math.round(r.top) === 0,
                        hasScrolledClass: header.classList.contains('is-scrolled'),
                        position: window.getComputedStyle(header).position
                    };
                })()
            `,
            returnByValue: true
        });
        console.log('DESKTOP STICKY REPORT:\n', JSON.stringify(desktopReport.result.value, null, 2));

        let shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(`${brainDir}\\verified_sticky_desktop_scrolled.png`, Buffer.from(shot.data, 'base64'));
        console.log('Saved verified_sticky_desktop_scrolled.png');

        // 2. MOBILE TEST (390x844)
        console.log('Testing Mobile Sticky Navbar...');
        await send(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 390,
            height: 844,
            deviceScaleFactor: 2,
            mobile: true
        });
        await send(ws, 'Page.navigate', { url: 'http://localhost:8000/home-2.html' });
        await new Promise(r => setTimeout(r, 1200));

        // Scroll down 600px on mobile
        await send(ws, 'Runtime.evaluate', {
            expression: `window.scrollTo({ top: 600, behavior: 'instant' });`
        });
        await new Promise(r => setTimeout(r, 500));

        const mobileReport = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const header = document.querySelector('.site-header');
                    const r = header.getBoundingClientRect();
                    return {
                        scrollY: window.scrollY,
                        headerTop: Math.round(r.top),
                        headerBottom: Math.round(r.bottom),
                        isSticky: Math.round(r.top) === 0,
                        hasScrolledClass: header.classList.contains('is-scrolled'),
                        position: window.getComputedStyle(header).position
                    };
                })()
            `,
            returnByValue: true
        });
        console.log('MOBILE STICKY REPORT:\n', JSON.stringify(mobileReport.result.value, null, 2));

        shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(`${brainDir}\\verified_sticky_mobile_scrolled.png`, Buffer.from(shot.data, 'base64'));
        console.log('Saved verified_sticky_mobile_scrolled.png');

        ws.close();
        console.log('Sticky navbar verification completed successfully!');
    } catch(e) {
        console.error('Error:', e);
    } finally {
        proc.kill();
    }
}

main();
