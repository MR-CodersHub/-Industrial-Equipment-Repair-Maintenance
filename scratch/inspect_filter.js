const fs = require('fs');
const html = fs.readFileSync('equipment.html', 'utf8');

const itemMatches = html.match(/class="[^"]*equip-item[^"]*"/g) || [];
console.log('equip-item count:', itemMatches.length);

const catMatches = html.match(/data-category="[^"]*"/g) || [];
console.log('data-category matches:', catMatches);

const lines = html.split('\n');
lines.forEach((l, i) => {
    if (l.includes('equip-item') || l.includes('data-category')) {
        console.log(`Line ${i+1}: ${l.trim()}`);
    }
});
