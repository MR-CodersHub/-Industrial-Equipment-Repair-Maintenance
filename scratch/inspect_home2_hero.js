const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_debug_desktop';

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
                        if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
                            resolve(list[0].webSocketDebuggerUrl);
                        } else {
                            setTimeout(fn, 200);
                        }
                    } catch(e) { setTimeout(fn, 200); }
                });
            }).on('error', err => {
                if (count > 25) reject(err);
                else setTimeout(fn, 200);
            });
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
    const port = 9444;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=1920,1080',
        'about:blank'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');
        await send(ws, 'Emulation.setDeviceMetricsOverride', {
            width: 1920,
            height: 1080,
            deviceScaleFactor: 1,
            mobile: false
        });

        console.log('Navigating to http://localhost:8000/home-2.html');
        await send(ws, 'Page.navigate', { url: 'http://localhost:8000/home-2.html' });
        await new Promise(r => setTimeout(r, 2000));

        // Evaluate inspect elements
        const domInfo = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const hero = document.getElementById('home2Hero');
                    const h1 = document.querySelector('.home2-template-hero-title');
                    const mosaic = document.querySelector('.repair-mosaic-wrapper');
                    const docked = document.querySelector('.template-docked-bar');
                    return {
                        heroExists: !!hero,
                        heroRect: hero ? hero.getBoundingClientRect() : null,
                        heroStyle: hero ? window.getComputedStyle(hero).display + ', opacity: ' + window.getComputedStyle(hero).opacity + ', vis: ' + window.getComputedStyle(hero).visibility : null,
                        h1Exists: !!h1,
                        h1Rect: h1 ? h1.getBoundingClientRect() : null,
                        h1Style: h1 ? window.getComputedStyle(h1).display + ', opacity: ' + window.getComputedStyle(h1).opacity + ', vis: ' + window.getComputedStyle(h1).visibility : null,
                        mosaicExists: !!mosaic,
                        mosaicRect: mosaic ? mosaic.getBoundingClientRect() : null,
                        dockedExists: !!docked,
                        dockedRect: docked ? docked.getBoundingClientRect() : null,
                    };
                })()
            `,
            returnByValue: true
        });
        console.log('DOM info:', JSON.stringify(domInfo.result.value, null, 2));

        const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\desktop_home2_live.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved desktop_home2_live.png');

        ws.close();
    } catch(e) {
        console.error('Error:', e);
    } finally {
        proc.kill();
    }
}

main();
