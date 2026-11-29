const fs = require('fs');

const html = fs.readFileSync('home-2.html', 'utf8');
const heroStart = html.indexOf('<section class="home2-hero');
console.log(html.slice(heroStart, heroStart + 1500));
