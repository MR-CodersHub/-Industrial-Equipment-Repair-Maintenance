const fs = require('fs');

const html = fs.readFileSync('services.html', 'utf8');
const heroMatch = html.match(/<section[^>]*class=["'][^"']*services-hero[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
if (heroMatch) {
    console.log(heroMatch[0]);
}
