const fs = require('fs');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

const motionTag = '<script src="https://cdn.jsdelivr.net/npm/motion@latest/dist/motion.js"></script>';

let count = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    if (!content.includes('cdn.jsdelivr.net/npm/motion@latest/dist/motion.js')) {
        if (content.includes('<script src="assets/js/main.js"></script>')) {
            content = content.replace(
                '<script src="assets/js/main.js"></script>',
                `${motionTag}\n    <script src="assets/js/main.js"></script>`
            );
            fs.writeFileSync(file, content, 'utf8');
            console.log('Injected Motion into:', file);
            count++;
        }
    } else {
        console.log('Already has Motion:', file);
    }
});

console.log('Finished! Injected into', count, 'files.');
