const fs = require('fs');

const html = fs.readFileSync('about.html', 'utf8');
const match = html.match(/<div class="nav-tools">[\s\S]*?<\/div>/i);
if (match) {
    console.log(match[0]);
}
