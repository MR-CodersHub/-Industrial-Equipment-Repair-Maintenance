const { spawn } = require('child_process');
const http = require('http');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_ancestor_test';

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

async function main() {
    const port = 9988;
    const proc = spawn(edgePath, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + userDataDir, 'http://localhost:8000/home-2.html']);
    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));
        const send = (m, p = {}) => new Promise(res => {
            const id = Math.floor(Math.random() * 100000);
            const handler = e => {
                const r = JSON.parse(e.data);
                if (r.id === id) { ws.removeEventListener('message', handler); res(r.result); }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id, method: m, params: p }));
        });
        await send('Page.enable');
        await new Promise(r => setTimeout(r, 1000));

        const res = await send('Runtime.evaluate', {
            expression: `
                (() => {
                    const header = document.querySelector('.site-header');
                    const ancestors = [];
                    let p = header.parentElement;
                    while (p) {
                        const s = window.getComputedStyle(p);
                        ancestors.push({
                            tag: p.tagName,
                            id: p.id,
                            class: p.className,
                            overflow: s.overflow,
                            overflowX: s.overflowX,
                            overflowY: s.overflowY,
                            height: s.height
                        });
                        p = p.parentElement;
                    }
                    return { ancestors };
                })()
            `,
            returnByValue: true
        });
        console.log('Ancestors:', JSON.stringify(res.result.value, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}
main();
