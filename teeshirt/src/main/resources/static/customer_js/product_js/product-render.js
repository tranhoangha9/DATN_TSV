// Product Render Template Functions
class ProductRenderer {
    
    // Render single product
    static renderProduct(product) {
        console.log('Rendering product:', product);
        
        return `
            <div class="carousel-cell product" data-product-id="${product.id}">
                <!-- Product Image Container -->
                <div class="product-image">
                    <a href="/product/${product.slug}">
                        <img class="product-image-1" src="${product.images[0]}" alt="${product.name}">
                        <img class="product-image-2" src="${product.images[1] || product.images[0]}" alt="${product.name}">
                    </a>
                </div>
                
                <!-- Product Info -->
                <div class="product-info">
                    <a class="product-name" href="/product/${product.slug}">${product.name}</a>
                    <div class="product-price">
                        ${this.renderPrice(product)}
                    </div>
                </div>
                
                <!-- Product Actions (Hover) -->
                <div class="slide-in-left">
                    <button class="btn-wishlist" 
                            data-bs-toggle="tooltip" 
                            data-bs-placement="left"
                            title="Add to wishlist"
                            onclick="addToWishlist(${product.id})">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <g clip-path="url(#clip0_6716_674)">
                                <path d="M9 3.99964C7 -0.000363111 1 1.84964 1 5.99964C1 10.1496 4 13.9996 9 16.9996C14 13.9996 17 10.0696 17 5.99964C17 1.92964 11 -0.000363111 9 3.99964Z" stroke="#515167" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                            </g>
                            <defs>
                                <clipPath id="clip0_6716_674">
                                    <rect width="18" height="18" fill="white" />
                                </clipPath>
                            </defs>
                        </svg>
                    </button>
                    <button class="btn-quick-view" 
                            data-bs-toggle="tooltip" 
                            data-bs-placement="left"
                            title="Quick view"
                            onclick="quickView(${product.id})">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <g clip-path="url(#clip0_6716_627)">
                                <path d="M16.9 9C16.9 9 14 15 8.99998 15C3.99998 15 1.09998 9 1.09998 9C1.09998 9 3.99998 3 8.99998 3C14 3 16.9 9 16.9 9Z" stroke="#515167" stroke-width="1.5" stroke-miterlimit="10" stroke-linecap="round" />
                                <path d="M9 11C10.1046 11 11 10.1046 11 9C11 7.89543 10.1046 7 9 7C7.89543 7 7 7.89543 7 9C7 10.1046 7.89543 11 9 11Z" stroke="#515167" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                            </g>
                            <defs>
                                <clipPath id="clip0_6716_627">
                                    <rect width="18" height="18" fill="white" />
                                </clipPath>
                            </defs>
                        </svg>
                    </button>
                </div>
                
                <!-- Add to Cart Button (Hover) -->
                <div class="slide-in-top">
                    <button class="btn-add-to-cart" onclick="addToCart(${product.id})">
                        ${product.inStock ? 'Add To Cart' : 'Out of Stock'}
                    </button>
                </div>
                
                <!-- Product Badges -->
                <div class="product-badge">
                    ${this.renderBadges(product.badges)}
                </div>
            </div>
        `;
    }
    
    // Render price with discount
    static renderPrice(product) {
        const formatPrice = (price) => {
            return new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND'
            }).format(price);
        };
        
        if (product.discountPercentage > 0) {
            return `
                <del class="price-original">${formatPrice(product.originalPrice)}</del>
                <ins class="price-discount">${formatPrice(product.price)}</ins>
            `;
        } else {
            return `<span class="price-current">${formatPrice(product.price)}</span>`;
        }
    }
    
    // Render badges
    static renderBadges(badges) {
        if (!badges || badges.length === 0) return '';
        
        return badges.map(badge => {
            switch(badge.toLowerCase()) {
                case 'new':
                    return '<span class="badge-new">New</span>';
                case 'sale':
                    return '<span class="badge-sale">Sale</span>';
                case 'hot':
                    return '<span class="badge-hot">Hot</span>';
                default:
                    return `<span class="badge-${badge.toLowerCase()}">${badge}</span>`;
            }
        }).join('');
    }
    
    // Render product list
    static renderProductList(products, containerSelector) {
        console.log('renderProductList called with:', { products, containerSelector });
        
        const container = document.querySelector(containerSelector);
        console.log('Container found:', container);
        
        if (!container) {
            console.error('Container not found:', containerSelector);
            return;
        }
        
        if (!products || products.length === 0) {
            console.log('No products to render');
            container.innerHTML = '<div class="text-center">No products available</div>';
            return;
        }
        
        console.log('Rendering', products.length, 'products');
        const html = products.map(product => this.renderProduct(product)).join('');
        console.log('Generated HTML length:', html.length);
        
        container.innerHTML = html;
        
        // Reinitialize tooltips after rendering
        this.initializeTooltips();
        console.log('Product list rendered successfully');
    }
    
    // Render product slider (for New Arrivals)
    static renderProductSlider(products, containerSelector) {
        console.log('renderProductSlider called with:', { products, containerSelector });
        
        const container = document.querySelector(containerSelector);
        console.log('Slider Container found:', container);
        
        if (!container) {
            console.error('Slider Container not found:', containerSelector);
            return;
        }
        
        if (!products || products.length === 0) {
            console.log('No products to render in slider');
            container.innerHTML = '<div class="text-center" style="padding: 40px;">No products available</div>';
            return;
        }
        
        console.log('Rendering', products.length, 'products in slider');
        
        // Clear loading spinner first
        const loadingSpinner = container.querySelector('.loading-spinner');
        if (loadingSpinner) {
            loadingSpinner.remove();
        }
        
        const html = products.map(product => this.renderProduct(product)).join('');
        console.log('Generated slider HTML length:', html.length);
        
        container.innerHTML = html;
        
        // Initialize Flickity slider after a short delay
        setTimeout(() => {
            this.initializeSlider(container);
        }, 50);
        
        // Reinitialize tooltips after rendering
        this.initializeTooltips();
        console.log('Product slider rendered successfully');
    }
    
    // Initialize Flickity slider
    static initializeSlider(container) {
        // Wait a bit for DOM to be ready
        setTimeout(() => {
            // Destroy existing slider if any
            if (container.flickity) {
                container.flickity.destroy();
            }
            
            // Check if Flickity is available
            if (typeof Flickity === 'undefined') {
                console.error('Flickity is not loaded');
                return;
            }
            
            // Initialize new slider
            const flkty = new Flickity(container, {
                autoPlay: 3000,
                wrapAround: true,
                pageDots: true,
                prevNextButtons: true,
                cellAlign: 'left',
                contain: true,
                adaptiveHeight: false,
                groupCells: 4, // Show 4 products at once
                responsive: [
                    {
                        breakpoint: 768,
                        settings: {
                            groupCells: 2
                        }
                    },
                    {
                        breakpoint: 480,
                        settings: {
                            groupCells: 1
                        }
                    }
                ]
            });
            
            // Store reference
            container.flickity = flkty;
            console.log('Flickity slider initialized successfully');
        }, 100);
    }
    
    // Initialize Bootstrap tooltips
    static initializeTooltips() {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
}

// API Functions
class ProductAPI {
    
    // Fetch products from API
    static async fetchProducts(category = null, limit = 8) {
        try {
            let url = '/api/product/home';
            const params = new URLSearchParams();
            
            if (category) params.append('category', category);
            if (limit) params.append('limit', limit);
            
            if (params.toString()) {
                url += '?' + params.toString();
            }
            
            console.log('Fetching products from URL:', url);
            const response = await fetch(url);
            console.log('Response status:', response.status);
            
            if (!response.ok) throw new Error('Failed to fetch products');
            
            const result = await response.json();
            console.log('API Response:', result);
            
            if (result.status === 'ok') {
                console.log('Products fetched successfully:', result.data);
                return result.data || [];
            } else {
                console.error('API Error:', result.message);
                return [];
            }
        } catch (error) {
            console.error('Error fetching products:', error);
            return [];
        }
    }
    
    // Fetch new arrivals
    static async fetchNewArrivals() {
        return await this.fetchProducts('new-arrivals', 8);
    }
    
    // Fetch trending products
    static async fetchTrendingProducts() {
        return await this.fetchProducts('trending', 8);
    }
    
    // Fetch sale products
    static async fetchSaleProducts() {
        try {
            const response = await fetch('/api/product/sale?limit=8');
            if (!response.ok) throw new Error('Failed to fetch sale products');
            
            const result = await response.json();
            console.log(result.data);
            if (result.status === 'ok') {
                return result.data || [];
            } else {
                console.error('API Error:', result.message);
                return [];
            }
        } catch (error) {
            console.error('Error fetching sale products:', error);
            return [];
        }
    }
    
    // Fetch products by category
    static async fetchProductsByCategory(categoryId, limit = 12) {
        try {
            const response = await fetch(`/api/product/category/${categoryId}?limit=${limit}`);
            if (!response.ok) throw new Error('Failed to fetch category products');
            
            const result = await response.json();
            if (result.status === 'ok') {
                return result.data || [];
            } else {
                console.error('API Error:', result.message);
                return [];
            }
        } catch (error) {
            console.error('Error fetching category products:', error);
            return [];
        }
    }
}

// Event Handlers
function addToCart(productId) {
    // Implement add to cart functionality
    console.log('Adding product to cart:', productId);
    // Call your cart API here
}

function addToWishlist(productId) {
    // Implement add to wishlist functionality
    console.log('Adding product to wishlist:', productId);
    // Call your wishlist API here
}

function quickView(productId) {
    // Implement quick view functionality
    console.log('Quick view product:', productId);
    // Show modal with product details
}

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    console.log('DOM Content Loaded - Starting product initialization...');
    
    try {
        // Debug: Check if containers exist
        const newArrivalsContainer = document.querySelector('.new-arrivals .new-arrivals-slider');
        const trendingContainer = document.querySelector('.trending-products .product-list');
        
        console.log('New Arrivals Container:', newArrivalsContainer);
        console.log('Trending Container:', trendingContainer);
        
        // Load new arrivals (as slider)
        console.log('Fetching new arrivals...');
        const newArrivals = await ProductAPI.fetchNewArrivals();
        console.log('New Arrivals Data:', newArrivals);
        
        if (newArrivalsContainer && newArrivals.length > 0) {
            ProductRenderer.renderProductSlider(newArrivals, '.new-arrivals .new-arrivals-slider');
            console.log('New arrivals slider rendered successfully');
        } else {
            console.log('New arrivals container not found or no data');
        }
        
        // Load trending products (as grid)
        console.log('Fetching trending products...');
        const trendingProducts = await ProductAPI.fetchTrendingProducts();
        console.log('Trending Products Data:', trendingProducts);
        
        if (trendingContainer && trendingProducts.length > 0) {
            ProductRenderer.renderProductList(trendingProducts, '.trending-products .product-list');
            console.log('Trending products grid rendered successfully');
        } else {
            console.log('Trending container not found or no data');
        }
        
    } catch (error) {
        console.error('Error initializing products:', error);
    }
});

// Export for use in other files
window.ProductRenderer = ProductRenderer;
window.ProductAPI = ProductAPI; 