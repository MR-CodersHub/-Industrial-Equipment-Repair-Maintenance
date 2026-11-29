const fs = require('fs');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

let count = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Inside #mainNav or .navbar-collapse, find .nav-tools
    // Update directionToggle and themeToggle to have class d-none d-xl-inline-flex
    // And dropdown can also have d-none d-xl-block
    if (content.includes('id="directionToggle"') && content.includes('id="themeToggle"')) {
        // Replace inside nav-tools
        content = content.replace(
            /(<div class="nav-tools">[\s\S]*?<\/div>\s*<\/div>)/i,
            (navToolsBlock) => {
                let updatedBlock = navToolsBlock;

                // Add d-none d-xl-inline-flex to directionToggle if not already present
                updatedBlock = updatedBlock.replace(
                    /<button class="tool-btn rtl-pill-btn" id="directionToggle"/g,
                    '<button class="tool-btn rtl-pill-btn d-none d-xl-inline-flex" id="directionToggle"'
                );

                // Add d-none d-xl-inline-flex to themeToggle if not already present
                updatedBlock = updatedBlock.replace(
                    /<button class="tool-btn circle-tool" id="themeToggle"/g,
                    '<button class="tool-btn circle-tool d-none d-xl-inline-flex" id="themeToggle"'
                );

                // Add d-none d-xl-block to account dropdown inside nav-tools
                updatedBlock = updatedBlock.replace(
                    /<div class="dropdown">(\s*<button class="tool-btn circle-tool" data-bs-toggle="dropdown"[^>]*title="Account")/g,
                    '<div class="dropdown d-none d-xl-block">$1'
                );

                // Make nav-pill-btn full width on mobile
                updatedBlock = updatedBlock.replace(
                    /<a class="btn btn-accent nav-pill-btn"/g,
                    '<a class="btn btn-accent nav-pill-btn w-100 w-xl-auto text-center justify-content-center"'
                );

                return updatedBlock;
            }
        );
        changed = true;
    }

    if (changed) {
        fs.writeFileSync(file, content, 'utf8');
        console.log('Updated nav-tools in:', file);
        count++;
    }
});

console.log('Finished updating files. Total:', count);
