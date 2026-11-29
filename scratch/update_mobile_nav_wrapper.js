const fs = require('fs');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

let updated = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Pattern:
    // <div class="mobile-header-tools ...">...</div>\s*<button class="navbar-toggler" ...>...</button>
    const regex = /(<div class="mobile-header-tools[\s\S]*?<\/div>)\s*(<button[^>]*class="[^"]*navbar-toggler[^"]*"[\s\S]*?<\/button>)/i;
    
    if (regex.test(content)) {
        content = content.replace(regex, (match, tools, toggler) => {
            return `<div class="mobile-header-actions d-flex align-items-center gap-1 gap-sm-2 d-xl-none">\n            ${tools}\n            ${toggler}\n        </div>`;
        });
        fs.writeFileSync(file, content, 'utf8');
        console.log('Wrapped mobile header in:', file);
        updated++;
    } else {
        console.log('No match in:', file);
    }
});

console.log('Finished updating mobile navbar actions. Count:', updated);
