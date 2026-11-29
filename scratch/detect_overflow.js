const { spawn } = require('child_process');
const http = require('http');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_overflow_test';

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

async function checkPage(ws, pageName) {
    console.log(`\n=== CHECKING ${pageName} on 390px mobile ===`);
    await send(ws, 'Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
    });
    await send(ws, 'Page.navigate', { url: `http://localhost:8000/${pageName}` });
    await new Promise(r => setTimeout(r, 1200));

    const report = await send(ws, 'Runtime.evaluate', {
        expression: `
            (() => {
                const docWidth = document.documentElement.offsetWidth;
                const scrollWidth = document.documentElement.scrollWidth;
                const winWidth = window.innerWidth;
                const hasHScroll = scrollWidth > winWidth;

                // Find all elements that stick out beyond window.innerWidth
                const overflowing = [];
                const all = document.querySelectorAll('*');
                all.forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.right > winWidth + 1 || r.left < -1) {
                        overflowing.push({
                            tag: el.tagName,
                            id: el.id,
                            class: el.className.toString().slice(0, 50),
                            rect: { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) }
                        });
                    }
                });

                // Check navbar toggler position vs logo position
                const brand = document.querySelector('.navbar-brand');
                const toggler = document.querySelector('.navbar-toggler');
                const tools = document.querySelector('.mobile-header-tools');
                const brandRect = brand ? brand.getBoundingClientRect() : null;
                const togglerRect = toggler ? toggler.getBoundingClientRect() : null;
                const toolsRect = tools ? tools.getBoundingClientRect() : null;

                const togglerBelowLogo = (togglerRect && brandRect) ? (togglerRect.top > brandRect.bottom - 5) : false;

                return {
                    winWidth,
                    scrollWidth,
                    hasHScroll,
                    togglerBelowLogo,
                    brandTop: brandRect ? Math.round(brandRect.top) : null,
                    togglerTop: togglerRect ? Math.round(togglerRect.top) : null,
                    toolsTop: toolsRect ? Math.round(toolsRect.top) : null,
                    overflowCount: overflowing.length,
                    topOverflows: overflowing.slice(0, 10)
                };
            })()
        `,
        returnByValue: true
    });

    console.log(JSON.stringify(report.result.value, null, 2));
}

async function main() {
    const port = 9922;
    const proc = spawn(edgePath, [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        'about:blank'
    ]);

    try {
        const wsUrl = await getWs(port);
        const ws = new WebSocket(wsUrl);
        await new Promise(r => ws.addEventListener('open', r));

        await send(ws, 'Page.enable');
        await send(ws, 'Runtime.enable');

        await checkPage(ws, 'home-2.html');
        await checkPage(ws, 'services.html');
        await checkPage(ws, 'about.html');
        await checkPage(ws, 'industries.html');

        ws.close();
    } catch(e) {
        console.error('Error:', e);
    } finally {
        proc.kill();
    }
}

main();
