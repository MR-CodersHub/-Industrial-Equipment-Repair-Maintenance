const { spawn } = require('child_process');
const http = require('http');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_sticky_test';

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
    const port = 9966;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--window-size=1920,1080',
        'http://localhost:8000/home-2.html'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');

        await new Promise(r => setTimeout(r, 1200));

        // Initial header position
        const initial = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const header = document.querySelector('.site-header');
                    const r = header.getBoundingClientRect();
                    return { top: r.top, bottom: r.bottom, height: r.height, pos: window.getComputedStyle(header).position };
                })()
            `,
            returnByValue: true
        });

        // Scroll down 600px after setting overflowX = 'clip' with !important
        await send(ws, 'Runtime.evaluate', {
            expression: `
                document.documentElement.style.setProperty('overflow-x', 'clip', 'important');
                document.body.style.setProperty('overflow-x', 'clip', 'important');
                window.scrollTo({ top: 600, behavior: 'instant' });
            `
        });
        await new Promise(r => setTimeout(r, 500));

        const afterScroll = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const header = document.querySelector('.site-header');
                    const r = header.getBoundingClientRect();
                    return {
                        scrollY: window.scrollY,
                        headerTop: r.top,
                        headerBottom: r.bottom,
                        pos: window.getComputedStyle(header).position
                    };
                })()
            `,
            returnByValue: true
        });

        console.log('INITIAL:', JSON.stringify(initial.result.value, null, 2));
        console.log('AFTER SCROLL:', JSON.stringify(afterScroll.result.value, null, 2));

        ws.close();
    } catch(e) {
        console.error('Err:', e);
    } finally {
        proc.kill();
    }
}

main();
