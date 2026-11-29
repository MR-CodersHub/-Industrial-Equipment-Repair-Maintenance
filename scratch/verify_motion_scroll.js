const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_motion_test';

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
    const port = 9911;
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

        // 1. Check Motion existence & scroll progress bar
        const motionInfo = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const hasMotion = typeof window.Motion !== 'undefined';
                    const motionFns = hasMotion ? Object.keys(window.Motion).filter(k => typeof window.Motion[k] === 'function') : [];
                    const bar = document.getElementById('scrollProgressBar');
                    const sections = Array.from(document.querySelectorAll('section')).map(s => ({
                        id: s.id || s.className.split(' ')[0],
                        hasRevealedClass: s.classList.contains('is-revealed')
                    }));
                    return {
                        hasMotion,
                        motionFns: motionFns.slice(0, 10),
                        hasBar: !!bar,
                        barTransformInitial: bar ? bar.style.transform : null,
                        sectionsCount: sections.length,
                        sections
                    };
                })()
            `,
            returnByValue: true
        });

        console.log('INITIAL MOTION STATUS:\n', JSON.stringify(motionInfo.result.value, null, 2));

        // 2. Scroll halfway down to test scroll progress bar & section reveals
        await send(ws, 'Runtime.evaluate', {
            expression: `window.scrollTo({ top: 1800, behavior: 'instant' });`
        });
        await new Promise(r => setTimeout(r, 800));

        const scrollInfo = await send(ws, 'Runtime.evaluate', {
            expression: `
                (() => {
                    const bar = document.getElementById('scrollProgressBar');
                    const sections = Array.from(document.querySelectorAll('section')).map(s => ({
                        id: s.id || s.className.split(' ')[0],
                        hasRevealedClass: s.classList.contains('is-revealed')
                    }));
                    return {
                        scrollY: window.scrollY,
                        barTransformAfterScroll: bar ? bar.style.transform : null,
                        sections
                    };
                })()
            `,
            returnByValue: true
        });

        console.log('AFTER SCROLL REPORT:\n', JSON.stringify(scrollInfo.result.value, null, 2));

        // Capture screenshot of scrolled section with cards revealed
        const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
            'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\verified_motion_scroll_revealed.png',
            Buffer.from(shot.data, 'base64')
        );
        console.log('Saved verified_motion_scroll_revealed.png');

        ws.close();
        console.log('Motion verification test complete!');
    } catch(e) {
        console.error('Error during test:', e);
    } finally {
        proc.kill();
    }
}

main();
