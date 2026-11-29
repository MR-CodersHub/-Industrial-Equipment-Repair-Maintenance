const fs = require('fs');
const path = require('path');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

const mobileToolsHtml = `<div class="mobile-header-tools d-flex align-items-center gap-2 me-2 d-xl-none">
    <button class="tool-btn rtl-pill-btn direction-toggle-btn" title="Switch text direction">
        <i class="bi bi-translate"></i> <span class="rtl-label">RTL</span>
    </button>
    <button class="tool-btn circle-tool theme-toggle-btn" title="Toggle theme">
        <i class="bi bi-sun"></i>
    </button>
</div>`;

const mobileAuthHtml = `<div class="mobile-nav-auth d-xl-none my-3 pt-3 border-top border-secondary border-opacity-25">
    <div class="d-flex gap-2">
        <a href="login.html" class="btn btn-outline-warning w-50 py-2 d-flex align-items-center justify-content-center gap-2 font-rajdhani fw-bold">
            <i class="bi bi-box-arrow-in-right"></i> Login
        </a>
        <a href="signup.html" class="btn btn-warning text-dark fw-bold w-50 py-2 d-flex align-items-center justify-content-center gap-2 font-rajdhani">
            <i class="bi bi-person-plus"></i> Sign Up
        </a>
    </div>
</div>`;

let updatedCount = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Check if mobile-header-tools already exists
    if (!content.includes('mobile-header-tools')) {
        // Find navbar-toggler
        const togglerMatch = content.match(/<button[^>]*class="[^"]*navbar-toggler[^"]*"[^>]*>/i);
        if (togglerMatch) {
            content = content.replace(togglerMatch[0], mobileToolsHtml + '\n            ' + togglerMatch[0]);
            changed = true;
        }
    }

    // Check if mobile-nav-auth already exists
    if (!content.includes('mobile-nav-auth')) {
        // Find closing of navbar-nav
        const navNavMatch = content.match(/(<div[^>]*class="[^"]*navbar-nav[^"]*"[^>]*>[\s\S]*?<\/div>)/i);
        if (navNavMatch) {
            content = content.replace(navNavMatch[1], navNavMatch[1] + '\n                ' + mobileAuthHtml);
            changed = true;
        }
    }

    if (changed) {
        fs.writeFileSync(file, content, 'utf8');
        console.log('Updated:', file);
        updatedCount++;
    } else {
        console.log('Skipped (already present or no match):', file);
    }
});

console.log('Finished updating! Count:', updatedCount);
