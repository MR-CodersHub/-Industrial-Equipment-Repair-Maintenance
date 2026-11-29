const { spawn } = require('child_process');
const http = require('http');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_debug_matched';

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
    const port = 9777;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        'http://localhost:8000/home-2.html'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'DOM.enable');
        await send(ws, 'CSS.enable');

        await new Promise(r => setTimeout(r, 1000));

        // Get document
        const doc = await send(ws, 'DOM.getDocument');
        const glowNode = await send(ws, 'DOM.querySelector', {
            nodeId: doc.root.nodeId,
            selector: '.home2-hero-ambient-glow'
        });

        const matchedRules = await send(ws, 'CSS.getMatchedStylesForNode', {
            nodeId: glowNode.nodeId
        });

        console.log('MATCHED RULES FOR .home2-hero-ambient-glow:');
        matchedRules.matchedCSSRules.forEach(r => {
            const posProp = r.rule.style.cssProperties.find(p => p.name === 'position');
            console.log('Selector:', r.rule.selectorList.text, '| position:', posProp ? posProp.value : 'none', '| file:', r.rule.styleSheetId ? 'styleSheet' : 'inline');
        });

        ws.close();
    } catch(e) {
        console.error('Err:', e);
    } finally {
        proc.kill();
    }
}

main();
