const { spawn } = require('child_process');
const http = require('http');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_debug_children';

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
    const port = 9666;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=1920,1080',
        'http://localhost:8000/home-2.html'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');

        await new Promise(r => setTimeout(r, 1500));

        const res = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const hero = document.getElementById('home2Hero');
                    const children = Array.from(hero.children).map((c, i) => {
                        const s = window.getComputedStyle(c);
                        const r = c.getBoundingClientRect();
                        return {
                            index: i,
                            tag: c.tagName,
                            class: c.className,
                            position: s.position,
                            display: s.display,
                            top: s.top,
                            rectTop: r.top,
                            rectHeight: r.height,
                            rectWidth: r.width,
                            marginTop: s.marginTop,
                            paddingTop: s.paddingTop
                        };
                    });
                    const heroS = window.getComputedStyle(hero);
                    return {
                        heroPaddingTop: heroS.paddingTop,
                        heroMarginTop: heroS.marginTop,
                        heroMinHeight: heroS.minHeight,
                        children
                    };
                })()
            `,
            returnByValue: true
        });

        console.log('HERO & CHILDREN REPORT:', JSON.stringify(res.result.value, null, 2));

        ws.close();
    } catch(e) {
        console.error('Err:', e);
    } finally {
        proc.kill();
    }
}

main();
