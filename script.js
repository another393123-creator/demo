// Age Verification
document.addEventListener('DOMContentLoaded', function() {
    const ageModal = document.getElementById('age-verification');
    const mainContent = document.getElementById('main-content');
    const ageYesBtn = document.getElementById('age-yes');
    const ageNoBtn = document.getElementById('age-no');
    const catalogBtn = document.getElementById('catalog-btn');

    // Check if user has already verified age
    const hasVerified = localStorage.getItem('ageVerified');
    if (hasVerified === 'true') {
        ageModal.style.display = 'none';
        mainContent.classList.remove('hidden');
        initScrollAnimations();
    }

    // Age verification handlers
    ageYesBtn.addEventListener('click', function() {
        localStorage.setItem('ageVerified', 'true');
        ageModal.style.display = 'none';
        mainContent.classList.remove('hidden');
        initScrollAnimations();
    });

    ageNoBtn.addEventListener('click', function() {
        window.location.href = 'https://www.google.com';
    });

    // Catalog button handler
    catalogBtn.addEventListener('click', function() {
        window.location.href = 'catalog.html';
    });

    // Initialize scroll animations if age is already verified
    if (hasVerified === 'true') {
        initScrollAnimations();
    }
});


// Scroll Animations
function initScrollAnimations() {
    const sections = [
        document.getElementById('catalog-preview'),
        document.getElementById('mission'),
        document.getElementById('contact')
    ];

    const catalogItems = document.querySelectorAll('.catalog-item');
    const missionTexts = document.querySelectorAll('.mission-text');
    const statItems = document.querySelectorAll('.stat-item');
    const contactItems = document.querySelectorAll('.contact-item');
    const contactIcons = document.querySelectorAll('.contact-icon');

    const observerOptions = {
        threshold: 0.3,
        rootMargin: '0px 0px -100px 0px'
    };

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    const itemObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, index * 100);
            }
        });
    }, {
        threshold: 0.2,
        rootMargin: '0px 0px -50px 0px'
    });

    // Observe sections
    sections.forEach(section => {
        if (section) sectionObserver.observe(section);
    });

    // Observe catalog items with staggered delay
    catalogItems.forEach((item, index) => {
        if (item) {
            setTimeout(() => {
                itemObserver.observe(item);
            }, index * 200);
        }
    });

    // Observe mission texts
    missionTexts.forEach((text, index) => {
        if (text) {
            setTimeout(() => {
                itemObserver.observe(text);
            }, index * 300);
        }
    });

    // Observe stat items
    statItems.forEach((item, index) => {
        if (item) {
            setTimeout(() => {
                itemObserver.observe(item);
            }, index * 200);
        }
    });

    // Observe contact items and icons
    contactItems.forEach((item, index) => {
        if (item) {
            setTimeout(() => {
                itemObserver.observe(item);
            }, index * 200);
        }
    });

    contactIcons.forEach((icon, index) => {
        if (icon) {
            setTimeout(() => {
                itemObserver.observe(icon);
            }, index * 100);
        }
    });

    // Smooth scrolling for navigation
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Parallax effect for hero section
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const heroSection = document.querySelector('.hero-section');
        if (heroSection) {
            const parallax = scrolled * -0.5;
            heroSection.style.transform = `translateY(${parallax}px)`;
        }
    });
}

// Handle mobile menu if needed in future
function initMobileMenu() {
    // Placeholder for mobile menu functionality
    console.log('Mobile menu initialization ready');
}

// Initialize everything when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        // Age verification handled separately
    });
} else {
    // Age verification handled separately
}
