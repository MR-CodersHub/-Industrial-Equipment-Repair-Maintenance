const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_debug_home2';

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
                        if (target) {
                            resolve(target.webSocketDebuggerUrl);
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
    const port = 9555;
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

        await new Promise(r => setTimeout(r, 2000));

        // Evaluate inspect elements
        const debugReport = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const hero = document.getElementById('home2Hero') || document.querySelector('.home2-hero');
                    const h1 = document.querySelector('.home2-template-hero-title');
                    const container = document.querySelector('.hero-main-container');
                    const leftCol = h1 ? h1.parentElement : null;
                    const mosaic = document.querySelector('.repair-mosaic-wrapper');
                    const docked = document.querySelector('.template-docked-bar');

                    function getStyles(el) {
                        if (!el) return null;
                        const s = window.getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return {
                            tag: el.tagName,
                            class: el.className,
                            display: s.display,
                            visibility: s.visibility,
                            opacity: s.opacity,
                            zIndex: s.zIndex,
                            position: s.position,
                            rect: { top: r.top, left: r.left, width: r.width, height: r.height }
                        };
                    }

                    return {
                        title: document.title,
                        url: window.location.href,
                        bodyClass: document.body.className,
                        hero: getStyles(hero),
                        container: getStyles(container),
                        leftCol: getStyles(leftCol),
                        h1: getStyles(h1),
                        mosaic: getStyles(mosaic),
                        docked: getStyles(docked),
                        childrenCount: hero ? hero.children.length : 0
                    };
                })()
            `,
            returnByValue: true
        });

        console.log('DEBUG REPORT:\n', JSON.stringify(debugReport.result.value, null, 2));

        const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\desktop_home2_fresh.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved desktop_home2_fresh.png');

        ws.close();
    } catch(e) {
        console.error('Error:', e);
    } finally {
        proc.kill();
    }
}

main();
