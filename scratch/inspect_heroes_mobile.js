const fs = require('fs');

const files = ['services.html', 'about.html', 'equipment.html', 'industries.html', 'blog.html', 'index.html', 'home-2.html'];

files.forEach(f => {
    const html = fs.readFileSync(f, 'utf8');
    const heroMatch = html.match(/<section[^>]*class=["'][^"']*hero[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
    if (heroMatch) {
        console.log('====================================');
        console.log('FILE:', f);
        console.log('HERO TAG:', heroMatch[0].slice(0, 150));
        // Find row classes inside hero
        const rows = heroMatch[1].match(/<div[^>]*class=["'][^"']*row[^"']*["'][^>]*>/gi) || [];
        console.log('ROWS IN HERO:', rows);
        // Find col classes inside hero
        const cols = heroMatch[1].match(/<div[^>]*class=["'][^"']*col[^"']*["'][^>]*>/gi) || [];
        console.log('COLS IN HERO:', cols);
    }
});
