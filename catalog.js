// Age Verification (same as main page)
document.addEventListener('DOMContentLoaded', function() {
    const ageModal = document.getElementById('age-verification');
    const mainContent = document.getElementById('main-content');
    const ageYesBtn = document.getElementById('age-yes');
    const ageNoBtn = document.getElementById('age-no');

    // Check if user has already verified age
    const hasVerified = localStorage.getItem('ageVerified');
    if (hasVerified === 'true') {
        ageModal.style.display = 'none';
        mainContent.classList.remove('hidden');
        loadProducts();
        initCatalogFunctionality();
    }

    // Age verification handlers
    ageYesBtn.addEventListener('click', function() {
        localStorage.setItem('ageVerified', 'true');
        ageModal.style.display = 'none';
        mainContent.classList.remove('hidden');
        loadProducts();
        initCatalogFunctionality();
    });

    ageNoBtn.addEventListener('click', function() {
        window.location.href = 'https://www.google.com';
    });

    // Initialize if age is already verified
    if (hasVerified === 'true') {
        loadProducts();
        initCatalogFunctionality();
    }
});

// Product loading and display
function loadProducts() {
    const productGrid = document.getElementById('product-grid');
    const loadingIndicator = document.getElementById('loading');
    const noResults = document.getElementById('no-results');

    // Clear existing products
    productGrid.innerHTML = '';
    loadingIndicator.classList.remove('hidden');
    noResults.classList.add('hidden');

    // Simulate loading delay
    setTimeout(() => {
        loadingIndicator.classList.add('hidden');
        
        if (heroicaProducts && heroicaProducts.length > 0) {
            heroicaProducts.forEach(product => {
                const productCard = createProductCard(product);
                productGrid.appendChild(productCard);
            });
        } else {
            noResults.classList.remove('hidden');
        }
    }, 1000);
}

function getProductImage(p, w = 600, h = 400) {
    // Curated, license-friendly Unsplash images by product type
    const type = (p.type || '').toLowerCase();

    // Direct Unsplash image URLs (legal to use under Unsplash License)
    // Each list contains multiple images to add variety across products of the same type
    const images = {
        flower: [
            // Bud in hand (Jeff W)
            'https://images.unsplash.com/photo-1600753231295-90b5d5b87a5a',
            // Dried leaves in jar (2H Media)
            'https://images.unsplash.com/photo-1630627204934-ee42a8e9b9fb',
            // Green kush in glass jar (Jeff W)
            'https://images.unsplash.com/photo-1597266028950-1c782e8b23c2'
        ],
        vape: [
            // Vape pen on rock (Clear Cannabis)
            'https://images.unsplash.com/photo-1606752096589-296806a47b9d',
            // Pen in package (Elsa Olofsson)
            'https://images.unsplash.com/photo-1636759174863-aca37726d504',
            // Branded cartridge packaging (Clear Cannabis)
            'https://images.unsplash.com/photo-1605118363618-757344cd6efb'
        ],
        edible: [
            // Edible/gummy container (Elsa Olofsson)
            'https://images.unsplash.com/photo-1597093218359-06440f36cb6f',
            // Cannabis beverage can (Buzzed Buds)
            'https://images.unsplash.com/photo-1653496058744-85f26282e7cd',
            // Product box (Mike Von)
            'https://images.unsplash.com/photo-1587920951705-5e2ddf954c49'
        ],
        tincture: [
            // Eir Health CBD oil dropper (Eir Health)
            'https://images.unsplash.com/photo-1566900110292-ea00e689adbc',
            // Dropper in hand (Enecta Cannabis extracts)
            'https://images.unsplash.com/photo-1573461160327-b450ce3d8e7f',
            // Person holding white labeled bottle (The Nix Company)
            'https://images.unsplash.com/photo-1601925953779-6c10ac07c65e'
        ],
        topical: [
            // Applying CBD topical balm (BATCH by Wisconsin Hemp Scientific)
            'https://images.unsplash.com/photo-1602005106541-b79126495de7',
            // Topical bottle in hand (Nora Topicals)
            'https://images.unsplash.com/photo-1614267862788-b6d83a7753b4',
            // Black plastic bottle (Elsa Olofsson)
            'https://images.unsplash.com/photo-1616537310763-50ea9833909b'
        ]
    };

    const pickList = images[type] || images.flower;
    // Deterministically vary image by product id so products of same type don't all show the same photo
    const idNum = parseInt(String(p.product_id || '').replace(/\D/g, ''), 10) || 0;
    const url = pickList[idNum % pickList.length] || pickList[0];

    // Add transformation params for consistent sizing and quality
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}auto=format&fit=crop&w=${w}&h=${h}&q=80`;
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <div class="product-image has-image"><img src="${getProductImage(product)}" alt="${product.name}" onerror="this.onerror=null; this.style.display='none'; this.parentElement.classList.remove('has-image');"></div>
        <h3 class="product-name">${product.name}</h3>
        <div class="product-brand">${product.brand}</div>
        <div class="product-type">${product.type}</div>
        
        <div class="product-details">
            <div class="product-detail-row">
                <span class="product-detail-label">THC:</span>
                <span>${product.thc_mg}mg</span>
            </div>
            <div class="product-detail-row">
                <span class="product-detail-label">CBD:</span>
                <span>${product.cbd_mg}mg</span>
            </div>
            <div class="product-detail-row">
                <span class="product-detail-label">Form:</span>
                <span>${product.dose_form}</span>
            </div>
        </div>
        
        <div class="product-effects">
            <div class="product-detail-row">
                <span class="product-detail-label">Effects:</span>
            </div>
            <div class="effects-tags">
                ${product.effects.split(',').map(effect => 
                    `<span class="effect-tag">${effect.trim()}</span>`
                ).join('')}
            </div>
        </div>
        
        <div class="product-price">${product.price_usd}</div>
    `;

    // Add click event to show product details
    card.addEventListener('click', () => {
        showProductDetails(product);
    });

    return card;
}

// Search and Filter Functionality
function initCatalogFunctionality() {
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const brandFilter = document.getElementById('brand-filter');
    const effectsFilter = document.getElementById('effects-filter');
    const backToTopBtn = document.getElementById('back-to-top');
    const modalClose = document.getElementById('modal-close');
    const productModal = document.getElementById('product-modal');

    // Populate brand filter
    const brands = [...new Set(heroicaProducts.map(p => p.brand))];
    brands.forEach(brand => {
        const option = document.createElement('option');
        option.value = brand.toLowerCase();
        option.textContent = brand;
        brandFilter.appendChild(option);
    });

    // Populate effects filter
    const allEffects = [...new Set(heroicaProducts.flatMap(p => 
        p.effects.split(',').map(e => e.trim())
    ))];
    allEffects.forEach(effect => {
        const option = document.createElement('option');
        option.value = effect.toLowerCase();
        option.textContent = effect;
        effectsFilter.appendChild(option);
    });

    // Event listeners for search and filters
    searchInput.addEventListener('input', filterProducts);
    typeFilter.addEventListener('change', filterProducts);
    brandFilter.addEventListener('change', filterProducts);
    effectsFilter.addEventListener('change', filterProducts);

    // Back to top button
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Show/hide back to top button based on scroll
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            backToTopBtn.style.display = 'block';
        } else {
            backToTopBtn.style.display = 'none';
        }
    });

    // Modal close button
    modalClose.addEventListener('click', () => {
        productModal.classList.add('hidden');
    });

    // Close modal when clicking outside
    productModal.addEventListener('click', (e) => {
        if (e.target === productModal) {
            productModal.classList.add('hidden');
        }
    });

    // Close modal with ESC key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !productModal.classList.contains('hidden')) {
            productModal.classList.add('hidden');
        }
    });
}

function filterProducts() {
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const brandFilter = document.getElementById('brand-filter');
    const effectsFilter = document.getElementById('effects-filter');
    const productGrid = document.getElementById('product-grid');
    const noResults = document.getElementById('no-results');

    const searchTerm = searchInput.value.toLowerCase();
    const typeValue = typeFilter.value;
    const brandValue = brandFilter.value;
    const effectsValue = effectsFilter.value;

    const filteredProducts = heroicaProducts.filter(product => {
        // Search term filter
        const matchesSearch = searchTerm === '' || 
            product.name.toLowerCase().includes(searchTerm) ||
            product.brand.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm);

        // Type filter
        const matchesType = typeValue === '' || product.type === typeValue;

        // Brand filter
        const matchesBrand = brandValue === '' || product.brand.toLowerCase() === brandValue;

        // Effects filter
        const matchesEffects = effectsValue === '' || 
            product.effects.toLowerCase().includes(effectsValue);

        return matchesSearch && matchesType && matchesBrand && matchesEffects;
    });

    // Clear and repopulate grid
    productGrid.innerHTML = '';
    
    if (filteredProducts.length > 0) {
        noResults.classList.add('hidden');
        filteredProducts.forEach(product => {
            const productCard = createProductCard(product);
            productGrid.appendChild(productCard);
        });
    } else {
        noResults.classList.remove('hidden');
    }
}

// Product Detail Modal
function showProductDetails(product) {
    const productModal = document.getElementById('product-modal');
    const productDetail = document.getElementById('product-detail');

    productDetail.innerHTML = `
        <div class="product-detail-image has-image"><img src="${getProductImage(product, 800, 500)}" alt="${product.name}" onerror="this.onerror=null; this.style.display='none'; this.parentElement.classList.remove('has-image');"></div>
        <h2 class="product-detail-name">${product.name}</h2>
        <div class="product-detail-brand">${product.brand}</div>
        
        <div class="product-detail-grid">
            <div class="product-detail-item">
                <div class="product-detail-label">Type</div>
                <div class="product-detail-value">${product.type}</div>
            </div>
            <div class="product-detail-item">
                <div class="product-detail-label">THC</div>
                <div class="product-detail-value">${product.thc_mg}mg</div>
            </div>
            <div class="product-detail-item">
                <div class="product-detail-label">CBD</div>
                <div class="product-detail-value">${product.cbd_mg}mg</div>
            </div>
            <div class="product-detail-item">
                <div class="product-detail-label">Form</div>
                <div class="product-detail-value">${product.dose_form}</div>
            </div>
            <div class="product-detail-item">
                <div class="product-detail-label">SKU</div>
                <div class="product-detail-value">${product.sku}</div>
            </div>
            <div class="product-detail-item">
                <div class="product-detail-label">Price</div>
                <div class="product-detail-value">${product.price_usd}</div>
            </div>
        </div>

        <div class="product-detail-item">
            <div class="product-detail-label">Terpenes</div>
            <div class="product-detail-value">${product.terpenes}</div>
        </div>

        <div class="product-detail-item">
            <div class="product-detail-label">Effects</div>
            <div class="effects-tags">
                ${product.effects.split(',').map(effect => 
                    `<span class="effect-tag">${effect.trim()}</span>`
                ).join('')}
            </div>
        </div>

        <div class="product-detail-description">
            ${product.description}
        </div>

        <div class="product-detail-store">
            <h3 class="store-name">${product.store_name}</h3>
            <div class="store-address">
                ${product.store_address}<br>
                ${product.store_city}, ${product.store_state} ${product.store_zip}
            </div>
            <div class="store-phone">${product.store_phone}</div>
        </div>
    `;

    productModal.classList.remove('hidden');
}

// Update the main page catalog button to link to the catalog page
document.addEventListener('DOMContentLoaded', function() {
    // This is for the main page catalog button
    const catalogBtn = document.getElementById('catalog-btn');
    if (catalogBtn) {
        catalogBtn.addEventListener('click', function() {
            window.location.href = 'catalog.html';
        });
    }
});
