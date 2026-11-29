const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const outDir = "C:\\Users\\selva\\.gemini\\antigravity\\brain\\cf20f024-6972-4200-9463-85b9ac4365d1";

async function run() {
    const edge = spawn(edgePath, [
        '--headless',
        '--remote-debugging-port=9222',
        '--disable-gpu',
        '--window-size=1440,1050'
    ]);

    await new Promise(r => setTimeout(r, 1500));

    const targets = await new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:9222/json/list', res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(JSON.parse(data)));
        }).on('error', reject);
    });

    const target = targets[0];
    const wsUrl = target.webSocketDebuggerUrl;
    const ws = new WebSocket(wsUrl);

    let id = 1;
    const callbacks = {};

    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && callbacks[msg.id]) {
            callbacks[msg.id](msg.result);
            delete callbacks[msg.id];
        }
    };

    function send(method, params = {}) {
        return new Promise((resolve) => {
            const reqId = id++;
            callbacks[reqId] = resolve;
            ws.send(JSON.stringify({ id: reqId, method, params }));
        });
    }

    await new Promise(r => ws.onopen = r);

    await send('Page.enable');
    await send('Page.navigate', { url: 'http://localhost:8000/industries.html' });
    await new Promise(r => setTimeout(r, 2000));

    // 1. Hero
    let res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_01_hero.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_01_hero.png');

    // 2. Section 02 Visual Index
    await send('Runtime.evaluate', { expression: 'document.getElementById("visualIndex").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_02_visual_index.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_02_visual_index.png');

    // 3. Section 03 & 04 Automotive & Steel
    await send('Runtime.evaluate', { expression: 'document.getElementById("sectorAutomotive").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_03_automotive.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_03_automotive.png');

    // 4. Section 04 Steel
    await send('Runtime.evaluate', { expression: 'document.getElementById("sectorSteel").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_04_steel.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_04_steel.png');

    // 5. Section 05 Food & 06 Pharma
    await send('Runtime.evaluate', { expression: 'document.getElementById("sectorFood").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_05_food.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_05_food.png');

    // 6. Section 07 Energy & 08 Challenges
    await send('Runtime.evaluate', { expression: 'document.getElementById("sectorEnergy").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_07_energy.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_07_energy.png');

    // 7. Dark Mode Test
    await send('Runtime.evaluate', { expression: 'document.body.classList.add("dark"); document.getElementById("visualIndex").scrollIntoView();' });
    await new Promise(r => setTimeout(r, 800));
    res = await send('Page.captureScreenshot');
    fs.writeFileSync(path.join(outDir, 'ind_dark_mode.png'), Buffer.from(res.data, 'base64'));
    console.log('Saved ind_dark_mode.png');

    ws.close();
    edge.kill();
    console.log('Industries screenshots finished!');
}

run().catch(console.error);
