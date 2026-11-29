
document.addEventListener('DOMContentLoaded', () => {
    const themeButtons = document.querySelectorAll('#themeToggle, .theme-toggle, .theme-toggle-btn');
    const dirButtons = document.querySelectorAll('#directionToggle, .direction-toggle-btn');

    // Robust Dual-Theme Controller (Light Theme & Dark Theme)
    function applyTheme(isDark) {
        if (isDark) {
            document.body.classList.add('dark');
            document.documentElement.setAttribute('data-bs-theme', 'dark');
            themeButtons.forEach(btn => {
                btn.innerHTML = '<i class="bi bi-sun"></i>';
                btn.setAttribute('title', 'Switch to Light Theme');
                btn.setAttribute('aria-label', 'Switch to Light Theme');
            });
        } else {
            document.body.classList.remove('dark');
            document.documentElement.setAttribute('data-bs-theme', 'light');
            themeButtons.forEach(btn => {
                btn.innerHTML = '<i class="bi bi-moon-stars"></i>';
                btn.setAttribute('title', 'Switch to Dark Theme');
                btn.setAttribute('aria-label', 'Switch to Dark Theme');
            });
        }
    }

    // Determine initial state from localStorage or body class
    const savedTheme = localStorage.getItem('machina-theme');
    let prefersDark = false;
    if (savedTheme) {
        prefersDark = (savedTheme === 'dark');
    } else {
        prefersDark = document.body.classList.contains('dark');
    }
    applyTheme(prefersDark);

    // Click handler for theme toggle across all instances
    document.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('#themeToggle, .theme-toggle, .theme-toggle-btn');
        if (targetBtn) {
            e.preventDefault();
            const currentlyDark = document.body.classList.contains('dark');
            const nextDark = !currentlyDark;
            localStorage.setItem('machina-theme', nextDark ? 'dark' : 'light');
            applyTheme(nextDark);
        }
    });

    function updateDirButton(isRtl) {
        const allDirButtons = document.querySelectorAll('#directionToggle, .direction-toggle-btn');
        allDirButtons.forEach(btn => {
            btn.innerHTML = `<i class="bi bi-translate"></i> <span class="rtl-label">${isRtl ? 'LTR' : 'RTL'}</span>`;
            btn.title = isRtl ? 'Switch to LTR text direction' : 'Switch to RTL text direction';
        });
    }

    const savedDir = localStorage.getItem('machina-dir') || 'ltr';
    document.documentElement.dir = savedDir;
    updateDirButton(savedDir === 'rtl');

    // Global click handler for all direction toggle buttons
    document.addEventListener('click', (e) => {
        const dirBtn = e.target.closest('#directionToggle, .direction-toggle-btn');
        if (dirBtn) {
            e.preventDefault();
            const nextRtl = document.documentElement.dir !== 'rtl';
            document.documentElement.dir = nextRtl ? 'rtl' : 'ltr';
            localStorage.setItem('machina-dir', nextRtl ? 'rtl' : 'ltr');
            updateDirButton(nextRtl);
        }
    });
    document.querySelectorAll('.filter-btn').forEach(btn => btn.addEventListener('click', () => { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); const filter = btn.dataset.filter; document.querySelectorAll('.equipment-card').forEach(card => card.style.display = filter === 'all' || card.dataset.category === filter ? '' : 'none') }));
    const form = document.getElementById('serviceForm'); form?.addEventListener('submit', e => { e.preventDefault(); if (form.reportValidity()) { document.getElementById('formFeedback').textContent = 'Thank you. Your request has been prepared successfully. Our team will be in touch.'; form.reset() } });
    const blogGrid = document.getElementById('blogGrid'); let blogOffset = 0;
    const shift = (dir) => { if (!blogGrid) return; blogOffset = (blogOffset + dir + 3) % 3; blogGrid.style.transform = `translateX(${blogOffset % 2 ? -8 : 0}px)`; blogGrid.querySelectorAll('.blog-card').forEach((c, i) => c.style.opacity = (i === blogOffset) ? '1' : '.72') };
    document.getElementById('blogPrev')?.addEventListener('click', () => shift(-1)); document.getElementById('blogNext')?.addEventListener('click', () => shift(1));

    // Section 03: Service Pillars Accordion Expansion
    const pillars = document.querySelectorAll('.pillar-panel');
    pillars.forEach(pillar => {
        pillar.addEventListener('mouseenter', () => {
            pillars.forEach(p => p.classList.remove('active'));
            pillar.classList.add('active');
        });
        pillar.addEventListener('click', () => {
            pillars.forEach(p => p.classList.remove('active'));
            pillar.classList.add('active');
        });
    });

    // Section 04: Interactive Equipment Showcase Switcher
    const equipCards = document.querySelectorAll('.equip-selector-card');
    const activeImg = document.getElementById('activeMachineImg');
    const activeTitle = document.getElementById('activeMachineTitle');
    const activeDesc = document.getElementById('activeMachineDesc');

    equipCards.forEach(card => {
        card.addEventListener('click', () => {
            equipCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            if (activeTitle) activeTitle.textContent = card.dataset.title;
            if (activeDesc) activeDesc.textContent = card.dataset.desc;
            if (activeImg && card.dataset.img) {
                activeImg.style.opacity = '0.4';
                setTimeout(() => {
                    activeImg.src = card.dataset.img;
                    activeImg.onerror = () => { if (card.dataset.fallback) activeImg.src = card.dataset.fallback; };
                    activeImg.style.opacity = '1';
                }, 150);
            }
        });
        card.addEventListener('mouseenter', () => {
            equipCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            if (activeTitle) activeTitle.textContent = card.dataset.title;
            if (activeDesc) activeDesc.textContent = card.dataset.desc;
            if (activeImg && card.dataset.img) {
                activeImg.src = card.dataset.img;
                activeImg.onerror = () => { if (card.dataset.fallback) activeImg.src = card.dataset.fallback; };
            }
        });
    });

    // Sticky Header Scroll State Controller
    const siteHeader = document.querySelector('.site-header');
    if (siteHeader) {
        const updateHeaderScroll = () => {
            if (window.scrollY > 15) {
                siteHeader.classList.add('is-scrolled');
            } else {
                siteHeader.classList.remove('is-scrolled');
            }
        };
        window.addEventListener('scroll', updateHeaderScroll, { passive: true });
        updateHeaderScroll();
    }

    // ==========================================================================
    // FRAMER MOTION (MOTION.DEV) ENGINE & SCROLLING ANIMATION SYSTEM
    // ==========================================================================
    const animatedSections = document.querySelectorAll('section');

    // 1. Sleek Industrial Top Scroll Progress Bar
    let scrollProgressBar = document.getElementById('scrollProgressBar');
    if (!scrollProgressBar) {
        scrollProgressBar = document.createElement('div');
        scrollProgressBar = document.createElement('div');
        scrollProgressBar.id = 'scrollProgressBar';
        scrollProgressBar.className = 'scroll-progress-bar';
        document.body.prepend(scrollProgressBar);
    }

    if (window.Motion && typeof Motion.scroll === 'function') {
        Motion.scroll((progress) => {
            scrollProgressBar.style.transform = `scaleX(${progress})`;
        });
    } else {
        // Fallback smooth scroll progress calculation
        window.addEventListener('scroll', () => {
            const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
            const progress = totalScroll > 0 ? (window.scrollY / totalScroll) : 0;
            scrollProgressBar.style.transform = `scaleX(${progress})`;
        }, { passive: true });
    }

    // 2. Framer Motion Section-by-Section Spring Physics & Stagger Animation
    if (window.Motion && typeof Motion.inView === 'function' && typeof Motion.animate === 'function') {
        animatedSections.forEach((sec, idx) => {
            const isHero = sec.classList.contains('hero') ||
                           sec.className.includes('-hero') ||
                           sec.classList.contains('portal-hero-section') ||
                           idx === 0;

            if (isHero) {
                // Instantly mark hero as active and trigger smooth spring entrance on elements
                sec.classList.add('is-revealed');
                const heroBadges = sec.querySelectorAll('.eyebrow, .hero-badge-pill, .template-pill-badge, .badge-amber');
                const heroTitles = sec.querySelectorAll('h1, .hero-title, .home2-template-hero-title');
                const heroLeads = sec.querySelectorAll('p, .hero-lead, .home2-template-lead, .lead');
                const heroButtons = sec.querySelectorAll('.hero-actions, .template-primary-btn, .template-glass-btn, .btn-accent');

                if (heroBadges.length > 0) Motion.animate(heroBadges, { opacity: [0, 1], y: [-10, 0] }, { duration: 0.6, easing: [0.16, 1, 0.3, 1] });
                if (heroTitles.length > 0) Motion.animate(heroTitles, { opacity: [0, 1], y: [24, 0] }, { duration: 0.75, delay: 0.08, easing: [0.16, 1, 0.3, 1] });
                if (heroLeads.length > 0) Motion.animate(heroLeads, { opacity: [0, 1], y: [16, 0] }, { duration: 0.75, delay: 0.16, easing: [0.16, 1, 0.3, 1] });
                if (heroButtons.length > 0) Motion.animate(heroButtons, { opacity: [0, 1], y: [14, 0] }, { duration: 0.65, delay: 0.24, easing: [0.16, 1, 0.3, 1] });
            } else {
                // Framer Motion inView trigger for subsequent content sections
                Motion.inView(sec, () => {
                    sec.classList.add('is-revealed');

                    // Section Headings & Eyebrows
                    const headings = sec.querySelectorAll('.section-head, .sec-title, h2, h3, .stage-kicker, .kicker');
                    if (headings.length > 0) {
                        Motion.animate(headings, { opacity: [0, 1], y: [26, 0] }, {
                            duration: 0.7,
                            easing: [0.16, 1, 0.3, 1]
                        });
                    }

                    // Section Cards, Panels, Spares & Tiles with Staggered Entrance
                    const cards = sec.querySelectorAll(
                        '.card, .equipment-card, .service-card, .pillar-panel, .protocol-card, ' +
                        '.step-card, .blog-card, .stat-card, .industry-panel, .contact-card, ' +
                        '.faq-card, .portal-trust-card, .portal-benefit-card, .part-catalog-card, ' +
                        '.standard-row, .exec-step-card, .spec-module-card'
                    );
                    if (cards.length > 0) {
                        Motion.animate(cards, { opacity: [0, 1], y: [30, 0], scale: [0.97, 1] }, {
                            duration: 0.65,
                            delay: Motion.stagger(0.08, { start: 0.06 }),
                            easing: [0.16, 1, 0.3, 1]
                        });
                    }

                    // Section Buttons & Links
                    const actionElements = sec.querySelectorAll('.btn-accent, .btn-outline-warning, .panel-link');
                    if (actionElements.length > 0) {
                        Motion.animate(actionElements, { opacity: [0, 1], y: [10, 0] }, {
                            duration: 0.5,
                            delay: 0.22,
                            easing: [0.16, 1, 0.3, 1]
                        });
                    }
                }, { amount: 0.12 });
            }
        });
    } else if ('IntersectionObserver' in window) {
        // Fallback IntersectionObserver with CSS Spring Transitions
        const sectionObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -30px 0px'
        });

        animatedSections.forEach(sec => {
            const isHero = sec.classList.contains('hero') ||
                           sec.className.includes('-hero') ||
                           sec.classList.contains('portal-hero-section');
            const rect = sec.getBoundingClientRect();
            if (!isHero && rect.top > window.innerHeight) {
                sec.classList.add('reveal-pending');
                sectionObserver.observe(sec);
            } else {
                sec.classList.add('is-revealed');
            }
        });
    } else {
        animatedSections.forEach(sec => sec.classList.add('is-revealed'));
    }

    // Safety fallback: reveal all sections after 1.5s to ensure zero content lock
    setTimeout(() => {
        animatedSections.forEach(sec => sec.classList.add('is-revealed'));
    }, 1500);
});
