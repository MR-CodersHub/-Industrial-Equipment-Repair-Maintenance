const fs = require('fs');

const pages = ['services.html', 'about.html', 'equipment.html', 'industries.html', 'blog.html', 'index.html', 'home-2.html', 'contact.html'];

pages.forEach(p => {
    if (!fs.existsSync(p)) return;
    const html = fs.readFileSync(p, 'utf8');
    const heroMatch = html.match(/<section[^>]*class=["'][^"']*hero[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
    if (heroMatch) {
        console.log('=== PAGE:', p, '===');
        console.log('Hero tag:', heroMatch[0].slice(0, 150));
        console.log('Hero inner preview:', heroMatch[1].slice(0, 200).replace(/\s+/g, ' '));
    } else {
        console.log('=== PAGE:', p, 'NO HERO SECTION FOUND ===');
    }
});
