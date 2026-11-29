const fs = require('fs');
const html = fs.readFileSync('equipment.html', 'utf8');
const lines = html.split('\n');
lines.forEach((l, i) => {
    if (l.includes('fMachineTitle') || l.includes('fSpecClass') || l.includes('featuredMainImg')) {
        console.log(`L${i+1}: ${l.trim()}`);
    }
});
