const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1\\scratch\\edge_verify_all';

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

async function capture(ws, url, outPath, width = 1920, height = 1080) {
    console.log(`Navigating to ${url}...`);
    await send(ws, 'Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 600
    });
    await send(ws, 'Page.navigate', { url });
    await new Promise(r => setTimeout(r, 1500));
    const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
    console.log(`Saved ${outPath}`);
}

async function main() {
    const port = 9888;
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

        const brainDir = 'C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1';

        // 1. Home 2 Desktop Hero
        await capture(ws, 'http://localhost:8000/home-2.html', `${brainDir}\\verified_home2_hero_restored.png`, 1920, 1080);

        // 2. Services Hero
        await capture(ws, 'http://localhost:8000/services.html', `${brainDir}\\verified_services_hero.png`, 1920, 1080);

        // 3. About Hero
        await capture(ws, 'http://localhost:8000/about.html', `${brainDir}\\verified_about_hero.png`, 1920, 1080);

        // 4. Equipment Hero
        await capture(ws, 'http://localhost:8000/equipment.html', `${brainDir}\\verified_equipment_hero.png`, 1920, 1080);

        // 5. Industries Hero
        await capture(ws, 'http://localhost:8000/industries.html', `${brainDir}\\verified_industries_hero.png`, 1920, 1080);

        // 6. Blog Hero
        await capture(ws, 'http://localhost:8000/blog.html', `${brainDir}\\verified_blog_hero.png`, 1920, 1080);

        // 7. Home 2 Mobile Hero
        await capture(ws, 'http://localhost:8000/home-2.html', `${brainDir}\\verified_home2_mobile_hero.png`, 390, 844);

        ws.close();
        console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
    } catch(e) {
        console.error('Err:', e);
    } finally {
        proc.kill();
    }
}

main();
