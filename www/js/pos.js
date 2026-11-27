/* =====================================================================
   SmartGST POS Billing — pos.js
   Wires up all interactive behaviour for pos-billing.html:
     - product search + category tab filtering
     - Add Product modal (mandatory-field validation via SweetAlert2,
       shows the missing field NAMES in the alert)
     - numeric-only enforcement for Discount %, Unit Price, GST %,
       and Mobile Number fields
     - inline "New category" add (updates select + adds a grid tab)
     - barcode scanner input (Enter to add / not-found alert)
     - "Including Tax" checkbox -> CGST/SGST shown but not re-added
     - cart (right-side selected product list) with Edit / Delete
     - Add Customer modal (mandatory-field validation, named alerts)
       + name/mobile suggestions typed on the main page
     - "More details" toggle in Order Summary
     - Print (opens Print Preview -> Save & Print), Cancel, Draft

   NOTE (fix): cart table <td> cells now carry a data-label attribute
   matching each column's header text (S.No / Description / Unit Price /
   Qty / Discount / Amount / Action). The mobile stacked-row CSS at the
   max-width:992px breakpoint (#tbleffect td::before { content:
   attr(data-label); }) was already written to expect this, but the
   markup never set it, so the mobile cart view showed values with no
   field names. See renderCartTable() below.

   Include this AFTER SweetAlert2 and the rest of pos-billing.html's
   scripts, e.g.:
       <script src="js/dashboard.js"></script>
       <script src="js/loader.js"></script>
       <script src="js/pos.js"></script>
   ===================================================================== */

(function () {
    'use strict';

    // ---------------------------------------------------------------
    // State
    // ---------------------------------------------------------------
    let cart = [];              // { key, code, name, hsn, price, gstPercent, qty, discountPercent }
    let cartCounter = 0;
    let customers = safeParse(localStorage.getItem('posCustomers')) || [];

    // Keyboard-navigation state:
    //  - gridFocusIndex: index into the currently VISIBLE product cards
    //  - cartFocusIndex: index into cart[] for the keyboard-selected row
    let gridFocusIndex = -1;
    let cartFocusIndex = -1;

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        injectDynamicStyles();
        setupCategoryTabs();
        setupCustomerSuggestions();
        setupModalCloseBehaviour();
        bindProductFormSubmit();
        bindCustomerFormSubmit();
        bindTopLevelButtons();
        setupProductGridKeyboardNav();
        setupCartKeyboardNav();
        enableEnterNavigation(document.getElementById('addProductForm'));
        enableEnterNavigation(document.getElementById('addCustomerForm'));

        const detailsPanel = document.getElementById('orderSummaryDetails');
        if (detailsPanel) detailsPanel.style.display = 'none';

        loadStoredProductsIntoGrid();
        renderCartTable();
        calculateTotals();
    }

    function ensureCategoryExists(categoryName) {
        if (!categoryName) return;
        const select = document.getElementById('productCategory');
        if (select) {
            const already = Array.prototype.some.call(select.options, function (o) {
                return o.value.toLowerCase() === categoryName.toLowerCase();
            });
            if (!already) {
                let otherGroup = Array.prototype.filter.call(select.querySelectorAll('optgroup'), function (g) {
                    return g.label === 'Other';
                })[0];
                if (!otherGroup) {
                    otherGroup = document.createElement('optgroup');
                    otherGroup.label = 'Other';
                    select.appendChild(otherGroup);
                }
                const opt = document.createElement('option');
                opt.value = categoryName;
                opt.textContent = categoryName;
                otherGroup.insertBefore(opt, otherGroup.firstChild);
            }
        }

        const tabsContainer = document.getElementById('categoryTabs');
        if (tabsContainer) {
            const tabExists = Array.prototype.some.call(tabsContainer.querySelectorAll('.category-tab'), function (t) {
                return (t.getAttribute('data-category') || '').toLowerCase() === categoryName.toLowerCase();
            });
            if (!tabExists) {
                const tab = document.createElement('div');
                tab.className = 'category-tab';
                tab.setAttribute('data-category', categoryName);
                tab.innerHTML = '<i class="fa-solid fa-tag cat-tab-icon"></i><span class="cat-tab-text">' + escapeHtml(categoryName) + '</span>';
                bindCategoryTab(tab);
                tabsContainer.appendChild(tab);
            }
        }
    }

    function createProductCardElement(prod) {
        const defaultImg = (window.SmartGstProductStore && window.SmartGstProductStore.DEFAULT_IMAGE) || 'images/default-product.svg';
        const imgSrc = prod.img ? prod.img : defaultImg;
        const barcodeVal = prod.barcode || prod.code;

        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-code', prod.code);
        card.setAttribute('data-barcode', barcodeVal);
        card.setAttribute('data-name', (prod.name || prod.code).toLowerCase());
        card.setAttribute('data-category', prod.category || 'Others');
        card.setAttribute('data-price', prod.price);
        card.setAttribute('data-gst', prod.gst);
        card.setAttribute('data-hsn', prod.hsn || '');
        card.setAttribute('data-discount', prod.discount || 0);
        card.setAttribute('onclick', "addProductFromGrid('" + prod.code.replace(/'/g, "\\'") + "')");
        card.innerHTML =
            '<div class="p-add-badge"><i class="fa-solid fa-plus"></i></div>' +
            '<img src="' + imgSrc + '" alt="' + escapeHtml(prod.name) + '" loading="lazy">' +
            '<div class="p-name" title="' + escapeHtml(prod.name) + '">' + escapeHtml(prod.name) + '</div>' +
            '<div class="p-hsn">' + (prod.hsn ? 'HSN ' + escapeHtml(prod.hsn) : escapeHtml(barcodeVal)) + '</div>' +
            '<div class="p-price">' + formatCurrency(parseFloat(prod.price) || 0) + '</div>' +
            '<div class="p-cat">' + escapeHtml(prod.category || 'Others') + '</div>';
        return card;
    }

    function loadStoredProductsIntoGrid() {
        const grid = document.getElementById('productGrid');
        if (!grid || !window.SmartGstProductStore) return;
        const stored = window.SmartGstProductStore.getProducts();
        stored.forEach(function (prod) {
            ensureCategoryExists(prod.category);
            const existingCard = findProductCardByCodeOnly(prod.code);
            const newCard = createProductCardElement(prod);
            if (existingCard) {
                grid.replaceChild(newCard, existingCard);
            } else {
                grid.appendChild(newCard);
            }
        });
    }

    // =================================================================
    // NUMERIC-ONLY INPUT HELPERS
    // Used by: Discount % and Unit Price (decimal allowed), and
    // Mobile Number (digits only) — wired via onkeypress + oninput on
    // the relevant <input> tags in pos-billing.html.
    // =================================================================
    window.allowNumericKeypress = function (e, allowDecimal) {
        const charCode = e.which ? e.which : e.keyCode;

        // Never swallow Enter — Discount %, Unit Price, GST % and Mobile
        // Number all use this handler, and without this the Enter
        // keypress on those fields was silently blocked (return false),
        // which stopped the surrounding form from ever submitting on Enter.
        if (charCode === 13) return true;

        // Allow a single decimal point when decimals are permitted
        if (allowDecimal && charCode === 46) {
            return e.target.value.indexOf('.') === -1;
        }

        // Digits only (0-9)
        if (charCode < 48 || charCode > 57) return false;
        return true;
    };

    window.sanitizeNumericInput = function (el, allowDecimal) {
        let v = el.value;
        if (allowDecimal) {
            v = v.replace(/[^0-9.]/g, '');
            const parts = v.split('.');
            if (parts.length > 2) {
                v = parts[0] + '.' + parts.slice(1).join('');
            }
        } else {
            v = v.replace(/\D/g, '');
        }
        el.value = v;
    };

    // =================================================================
    // SEARCH + CATEGORY FILTER  (window-scoped: called via inline oninput)
    // =================================================================
    window.filterProductGrid = function () {
        const searchBox = document.getElementById('productSearchBox');
        const term = (searchBox ? searchBox.value : '').trim().toLowerCase();
        const activeTab = document.querySelector('#categoryTabs .category-tab.active');
        const activeCategory = activeTab ? activeTab.getAttribute('data-category') : 'All';

        document.querySelectorAll('#productGrid .product-card').forEach(function (card) {
            const name = (card.getAttribute('data-name') || '').toLowerCase();
            const code = (card.getAttribute('data-code') || '').toLowerCase();
            const barcode = (card.getAttribute('data-barcode') || '').toLowerCase();
            const cat = card.getAttribute('data-category') || '';
            const matchesTerm = !term || name.indexOf(term) !== -1 || code.indexOf(term) !== -1 || barcode.indexOf(term) !== -1;
            const matchesCat = activeCategory === 'All' || cat === activeCategory;
            card.style.display = (matchesTerm && matchesCat) ? '' : 'none';
        });

        // The visible card set just changed — drop any keyboard focus so
        // the next arrow-key press starts fresh from a card that's
        // actually still on screen.
        gridFocusIndex = -1;
        document.querySelectorAll('#productGrid .product-card.grid-focused').forEach(function (c) {
            c.classList.remove('grid-focused');
        });
    };

    function setupCategoryTabs() {
        document.querySelectorAll('#categoryTabs .category-tab').forEach(bindCategoryTab);
    }

    function bindCategoryTab(tab) {
        tab.addEventListener('click', function () {
            document.querySelectorAll('#categoryTabs .category-tab').forEach(function (t) {
                t.classList.remove('active');
            });
            tab.classList.add('active');
            window.filterProductGrid();
        });
    }

    // =================================================================
    // ADD PRODUCT MODAL
    // =================================================================
    window.openAddProductModal = function (prefillBarcode) {
        const form = document.getElementById('addProductForm');
        if (form) form.reset();
        clearFormInvalids(form);
        const previewRow = document.getElementById('productImagePreviewRow');
        if (previewRow) previewRow.style.display = 'none';
        if (typeof prefillBarcode === 'string' && prefillBarcode.trim()) {
            const cleaned = prefillBarcode.trim();
            setValue('productBarcode', cleaned);
            setValue('productCode', cleaned);
        }
        show('addnewproduct');
    };

    window.scanBarcodeForProductModal = function () {
        if (!window.SmartGstBarcodeScanner) {
            Swal.fire({ icon: 'error', title: 'Scanner unavailable', text: 'Barcode scanner module failed to load.' });
            return;
        }
        window.SmartGstBarcodeScanner.open({
            mode: 'field',
            continuous: false,
            title: 'Scan Product Barcode',
            subtitle: 'Scan barcode to assign it to this product',
            onScan: function (code) {
                setValue('productBarcode', code);
                if (!val('productCode')) {
                    setValue('productCode', code);
                }
                const barcodeInput = document.getElementById('productBarcode');
                if (barcodeInput) barcodeInput.focus();
                return 'close';
            }
        });
    };

    window.previewProductImage = function () {
        const fileInput = document.getElementById('productImageFile');
        const row = document.getElementById('productImagePreviewRow');
        const img = document.getElementById('productImagePreview');
        if (fileInput && fileInput.files && fileInput.files[0]) {
            const reader = new FileReader();
            reader.onload = function (e) {
                img.src = e.target.result;
                row.style.display = 'block';
            };
            reader.readAsDataURL(fileInput.files[0]);
        } else if (row) {
            row.style.display = 'none';
        }
    };

    window.toggleInlineAddCategory = function () {
        const sec = document.getElementById('inlineAddCategorySection');
        if (!sec) return;
        sec.style.display = (sec.style.display === 'none') ? 'block' : 'none';
    };

    window.openAddCategoryFromHeader = function () {
        window.openAddProductModal();
        const sec = document.getElementById('inlineAddCategorySection');
        if (sec) sec.style.display = 'block';
        const input = document.getElementById('newCategoryName');
        if (input) input.focus();
    };

    window.addNewCategoryOption = function () {
        const input = document.getElementById('newCategoryName');
        const name = input ? input.value.trim() : '';

        if (!name) {
            Swal.fire({ icon: 'warning', title: 'Category name required', text: 'Please enter a category name before adding.' });
            return;
        }

        const select = document.getElementById('productCategory');
        const already = Array.prototype.some.call(select.options, function (o) {
            return o.value.toLowerCase() === name.toLowerCase();
        });

        if (!already) {
            let otherGroup = Array.prototype.filter.call(select.querySelectorAll('optgroup'), function (g) {
                return g.label === 'Other';
            })[0];
            if (!otherGroup) {
                otherGroup = document.createElement('optgroup');
                otherGroup.label = 'Other';
                select.appendChild(otherGroup);
            }
            const opt = document.createElement('option');
            opt.value = name;
            opt.textContent = name;
            otherGroup.insertBefore(opt, otherGroup.firstChild);
        }
        select.value = name;

        const tabsContainer = document.getElementById('categoryTabs');
        const tabExists = Array.prototype.some.call(tabsContainer.querySelectorAll('.category-tab'), function (t) {
            return t.getAttribute('data-category') === name;
        });
        if (!tabExists) {
            const tab = document.createElement('div');
            tab.className = 'category-tab';
            tab.setAttribute('data-category', name);
            tab.innerHTML = '<i class="fa-solid fa-tag cat-tab-icon"></i><span class="cat-tab-text">' + escapeHtml(name) + '</span>';
            bindCategoryTab(tab);
            tabsContainer.appendChild(tab);
        }

        input.value = '';
        Swal.fire({ icon: 'success', title: 'Category added', timer: 1200, showConfirmButton: false });
    };

    function bindProductFormSubmit() {
        const form = document.getElementById('addProductForm');
        if (!form) return;
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            const name = val('productName');
            const code = val('productCode');
            const barcode = val('productBarcode') || code;
            const discount = val('discountPercent'); // optional numeric field
            const hsn = val('hsnCode');
            const price = val('unitPrice');
            const gst = val('gstPercent');
            const category = val('productCategory');
            const description = val('productDescription');
            const imgEl = document.getElementById('productImagePreview');

            clearFormInvalids(form);

            // Mandatory fields — each carries a human-readable label so the
            // "missing field" alert can list exactly which ones are empty.
            const fields = [
                { id: 'productName', value: name, label: 'Product Name' },
                { id: 'productCode', value: code, label: 'Product Code' },
                { id: 'hsnCode', value: hsn, label: 'HSN Code' },
                { id: 'unitPrice', value: price, label: 'Unit Price' },
                { id: 'gstPercent', value: gst, label: 'GST %' },
                { id: 'productCategory', value: category, label: 'Category' }
            ];
            let firstInvalid = null;
            const missingLabels = [];
            fields.forEach(function (f) {
                if (!f.value) {
                    markFieldInvalid(f.id, 'Please fill it');
                    missingLabels.push(f.label);
                    if (!firstInvalid) firstInvalid = f.id;
                }
            });

            if (firstInvalid) {
                const firstMissingLabel = missingLabels[0];
                Swal.fire({
                    icon: 'warning',
                    title: 'Mandatory field missing',
                    text: 'Please fill: ' + firstMissingLabel + '.'
                });
                document.getElementById(firstInvalid).focus();
                return;
            }

            // Numeric sanity checks (defense in depth beyond keypress filtering)
            if (isNaN(price) || parseFloat(price) < 0) {
                markFieldInvalid('unitPrice', 'Enter a valid price');
                Swal.fire({ icon: 'warning', title: 'Invalid unit price', text: 'Unit Price must be a valid non-negative number.' });
                document.getElementById('unitPrice').focus();
                return;
            }

            if (discount && (isNaN(discount) || parseFloat(discount) < 0 || parseFloat(discount) > 100)) {
                markFieldInvalid('discountPercent', 'Enter 0-100');
                Swal.fire({ icon: 'warning', title: 'Invalid discount', text: 'Discount % must be a number between 0 and 100.' });
                document.getElementById('discountPercent').focus();
                return;
            }

            if (findProductCardByCodeOnly(code)) {
                Swal.fire({ icon: 'error', title: 'Duplicate product code', text: 'A product with code "' + code + '" already exists.' });
                return;
            }

            const defaultImg = (window.SmartGstProductStore && window.SmartGstProductStore.DEFAULT_IMAGE) || 'images/default-product.svg';
            const imgSrc = (imgEl && imgEl.src && imgEl.src.indexOf('data:') === 0) ? imgEl.src : defaultImg;
            const discountVal = discount ? parseFloat(discount) : 0;

            const savedProd = {
                code: code,
                barcode: barcode,
                name: name,
                hsn: hsn,
                price: parseFloat(price),
                gst: parseFloat(gst) || 0,
                discount: discountVal,
                description: description,
                category: category,
                img: imgSrc === defaultImg ? '' : imgSrc
            };

            if (window.SmartGstProductStore) {
                window.SmartGstProductStore.saveProduct(savedProd);
            }

            ensureCategoryExists(category);
            const card = createProductCardElement(Object.assign({}, savedProd, { img: imgSrc }));
            document.getElementById('productGrid').appendChild(card);

            hide('addnewproduct');
            form.reset();
            const previewRow = document.getElementById('productImagePreviewRow');
            if (previewRow) previewRow.style.display = 'none';

            Swal.fire({ icon: 'success', title: 'Product added', text: name + ' has been added to the product list.', timer: 1500, showConfirmButton: false });

            window.filterProductGrid();
        });
    }

    // =================================================================
    // BARCODE SCANNER (Input box + Mobile Camera)
    // =================================================================
    function findProductCardByCodeOnly(code) {
        const target = String(code || '').trim().toLowerCase();
        if (!target) return null;
        return Array.prototype.filter.call(document.querySelectorAll('#productGrid .product-card'), function (c) {
            return (c.getAttribute('data-code') || '').trim().toLowerCase() === target;
        })[0] || null;
    }

    function findProductCardByBarcodeOrCode(value) {
        const target = String(value || '').trim().toLowerCase();
        if (!target) return null;

        const cards = document.querySelectorAll('#productGrid .product-card');
        let match = Array.prototype.filter.call(cards, function (c) {
            return (c.getAttribute('data-barcode') || '').trim().toLowerCase() === target;
        })[0];

        if (!match) {
            match = Array.prototype.filter.call(cards, function (c) {
                return (c.getAttribute('data-code') || '').trim().toLowerCase() === target;
            })[0];
        }

        if (!match && window.SmartGstProductStore) {
            const storedProd = window.SmartGstProductStore.findProduct(value);
            if (storedProd) {
                ensureCategoryExists(storedProd.category);
                match = createProductCardElement(storedProd);
                document.getElementById('productGrid').appendChild(match);
            }
        }
        return match || null;
    }

    function addScannedBarcodeToCart(rawValue, options) {
        const value = String(rawValue || '').trim();
        if (!value) return { ok: false, message: 'Empty barcode' };

        const card = findProductCardByBarcodeOrCode(value);
        if (card) {
            const cardCode = card.getAttribute('data-code');
            const pName = (card.querySelector('.p-name') && card.querySelector('.p-name').textContent.trim()) || cardCode;
            const beforeItem = cart.filter(function (i) { return i.code === cardCode; })[0];
            const prevQty = beforeItem ? beforeItem.qty : 0;

            window.addProductFromGrid(cardCode);

            const afterItem = cart.filter(function (i) { return i.code === cardCode; })[0];
            const newQty = afterItem ? afterItem.qty : prevQty;
            return {
                ok: true,
                message: 'Added to cart: ' + pName + ' (Qty: ' + newQty + ')'
            };
        }

        if (!options || !options.fromContinuousCamera) {
            Swal.fire({
                icon: 'warning',
                title: 'Product not found',
                text: 'No product matches barcode "' + value + '". Add this product now?',
                showCancelButton: true,
                confirmButtonText: 'Add Product',
                cancelButtonText: 'Close'
            }).then(function (res) {
                if (res.isConfirmed) {
                    window.openAddProductModal(value);
                }
            });
        }
        return {
            ok: false,
            message: 'No product found for barcode: ' + value
        };
    }

    window.handleBarcodeKeydown = function (event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();

        const input = document.getElementById('barcodeScanInput');
        const value = input.value.trim();
        if (!value) return;

        addScannedBarcodeToCart(value, { fromContinuousCamera: false });

        input.value = '';
        input.focus();
    };

    window.openPosCameraScanner = function () {
        if (!window.SmartGstBarcodeScanner) {
            Swal.fire({ icon: 'error', title: 'Scanner unavailable', text: 'Barcode scanner module failed to load.' });
            return;
        }
        window.SmartGstBarcodeScanner.open({
            mode: 'pos',
            continuous: true,
            title: 'Scan Product to Cart',
            subtitle: 'Use mobile camera to scan item barcode for billing',
            onScan: function (code, ctx) {
                const res = addScannedBarcodeToCart(code, { fromContinuousCamera: ctx && ctx.continuous });
                if (!res.ok && ctx && ctx.continuous) {
                    return res;
                }
                return res;
            }
        });
    };

    // =================================================================
    // CART  (product grid click -> right-side selected product list)
    // =================================================================
    window.addProductFromGrid = function (code) {
        const card = document.querySelector('#productGrid .product-card[data-code="' + cssEscape(code) + '"]');
        if (!card) return;

        const nameEl = card.querySelector('.p-name');
        const name = nameEl ? (nameEl.getAttribute('title') || nameEl.textContent.trim()) : (card.getAttribute('data-name') || code);

        const price = card.getAttribute('data-price')
            ? parseFloat(card.getAttribute('data-price'))
            : parseFloat((card.querySelector('.p-price') && card.querySelector('.p-price').textContent || '0').replace(/[^\d.]/g, '')) || 0;

        const hsn = card.getAttribute('data-hsn')
            || (card.querySelector('.p-hsn') && card.querySelector('.p-hsn').textContent.replace('HSN', '').trim())
            || '-';

        const gstPercent = card.getAttribute('data-gst')
            ? parseFloat(card.getAttribute('data-gst'))
            : (price <= 1000 ? 5 : 12); // standard apparel GST slab fallback for demo cards

        // Product-level discount % set when the product was created (Add
        // Product modal). Used as the default discount for new cart lines;
        // still editable per-line via Edit Cart Item.
        const productDiscount = card.getAttribute('data-discount')
            ? parseFloat(card.getAttribute('data-discount'))
            : 0;

        const existing = cart.filter(function (item) { return item.code === code; })[0];
        if (existing) {
            if (existing.qty >= 10) {
                Swal.fire({ icon: 'warning', title: 'Maximum quantity reached', text: 'You can add up to 10 units of ' + existing.name + ' per bill.' });
                return;
            }
            existing.qty += 1;
        } else {
            cart.push({
                key: 'c' + (++cartCounter),
                code: code,
                name: name,
                hsn: hsn,
                price: price,
                gstPercent: gstPercent,
                qty: 1,
                discountPercent: productDiscount   // discount is a % of the line total
            });
        }

        renderCartTable();
        calculateTotals();
    };

    function renderCartTable() {
        const tbody = document.getElementById('tbleffectBody');
        if (!tbody) return;

        if (!cart.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="pos-cart-empty">No products selected. Click a product on the left to add it here.</td></tr>';
            cartFocusIndex = -1;
        } else {
            if (cartFocusIndex >= cart.length) cartFocusIndex = cart.length - 1;
            tbody.innerHTML = cart.map(function (item, idx) {
                const lineGross = item.price * item.qty;
                const discountAmount = lineGross * (item.discountPercent || 0) / 100;
                const amount = lineGross - discountAmount;
                // NOTE: data-label on every <td> below matches the desktop
                // <th> text 1:1 (S.No / Description / Unit Price / Qty /
                // Discount / Amount / Action). This is what the mobile
                // stacked-row CSS rule reads via ::before{content:
                // attr(data-label)} — without it the label is simply blank,
                // which is what was happening before this fix.
                return '<tr>' +
                    '<td data-label="S.No">' + (idx + 1) + '</td>' +
                    '<td data-label="Description">' + escapeHtml(item.name) + '</td>' +
                    '<td data-label="Unit Price">' + formatCurrency(item.price) + '</td>' +
                    '<td data-label="Qty">' + item.qty + '</td>' +
                    '<td data-label="Discount">' + (item.discountPercent || 0) + '%</td>' +
                    '<td data-label="Amount">' + formatCurrency(amount) + '</td>' +
                    '<td data-label="Action" class="pos-cart-actions">' +
                    '<span class="pos-cart-actions-btns">' +
                    '<button type="button" class="btn-cart-edit" onclick="editCartItem(' + idx + ')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
                    '<button type="button" class="btn-cart-delete" onclick="removeCartItem(' + idx + ')" title="Delete"><i class="fa-solid fa-trash"></i></button>' +
                    '</span>' +
                    '</td>' +
                    '</tr>';
            }).join('');
        }

        syncGridBadges();
        highlightCartFocus();
    }

    function syncGridBadges() {
        document.querySelectorAll('#productGrid .product-card').forEach(function (card) {
            const code = card.getAttribute('data-code');
            const badge = card.querySelector('.p-add-badge');
            const item = cart.filter(function (i) { return i.code === code; })[0];
            if (item) {
                card.classList.add('in-cart');
                if (badge) badge.innerHTML = item.qty;
            } else {
                card.classList.remove('in-cart');
                if (badge) badge.innerHTML = '<i class="fa-solid fa-plus"></i>';
            }
        });
    }

    // =================================================================
    // KEYBOARD NAVIGATION — product grid
    // Arrow Up/Down/Left/Right moves a focus ring between visible product
    // cards; Enter adds the focused product to the cart (same as a click).
    // =================================================================
    function setupProductGridKeyboardNav() {
        const grid = document.getElementById('productGrid');
        if (!grid) return;
        grid.setAttribute('tabindex', '0');

        grid.addEventListener('keydown', function (e) {
            const navKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
            if (navKeys.indexOf(e.key) === -1) return;

            const cards = getVisibleProductCards();
            if (!cards.length) return;

            e.preventDefault();

            if (gridFocusIndex === -1 || gridFocusIndex >= cards.length) {
                // Nothing focused yet — first press just picks the first card.
                gridFocusIndex = 0;
            } else if (e.key === 'Enter') {
                const code = cards[gridFocusIndex].getAttribute('data-code');
                window.addProductFromGrid(code);
                return; // adding refreshes badges only, focus ring stays put
            } else {
                const cols = getGridColumnCount(grid);
                if (e.key === 'ArrowRight') gridFocusIndex = Math.min(gridFocusIndex + 1, cards.length - 1);
                else if (e.key === 'ArrowLeft') gridFocusIndex = Math.max(gridFocusIndex - 1, 0);
                else if (e.key === 'ArrowDown') gridFocusIndex = Math.min(gridFocusIndex + cols, cards.length - 1);
                else if (e.key === 'ArrowUp') gridFocusIndex = Math.max(gridFocusIndex - cols, 0);
            }

            highlightGridFocus(cards);
        });

        // Clicking a card with the mouse keeps keyboard nav in sync, so
        // the next arrow-key press continues from wherever was last clicked.
        grid.addEventListener('click', function (e) {
            const card = e.target.closest('.product-card');
            if (!card) return;
            const cards = getVisibleProductCards();
            gridFocusIndex = cards.indexOf(card);
            highlightGridFocus(cards);
        });
    }

    function getVisibleProductCards() {
        return Array.prototype.filter.call(
            document.querySelectorAll('#productGrid .product-card'),
            function (c) { return c.style.display !== 'none'; }
        );
    }

    function getGridColumnCount(grid) {
        const cols = window.getComputedStyle(grid).getPropertyValue('grid-template-columns').split(' ').filter(Boolean);
        return cols.length || 1;
    }

    function highlightGridFocus(cards) {
        cards.forEach(function (c, i) {
            c.classList.toggle('grid-focused', i === gridFocusIndex);
        });
        if (cards[gridFocusIndex]) {
            cards[gridFocusIndex].scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    }

    // =================================================================
    // KEYBOARD NAVIGATION — cart / selected-items table
    // Arrow Up/Down moves the selected row; Delete/Backspace removes the
    // selected item (same confirm dialog as the trash-can button); Enter
    // opens Print Preview (same as clicking Print).
    // =================================================================
    function setupCartKeyboardNav() {
        const container = document.getElementById('cartTableContainer');
        if (!container) return;
        container.setAttribute('tabindex', '0');

        container.addEventListener('keydown', function (e) {
            const navKeys = ['ArrowUp', 'ArrowDown', 'Enter', 'Delete', 'Backspace'];
            if (navKeys.indexOf(e.key) === -1) return;
            if (!cart.length) return;

            e.preventDefault();

            if (e.key === 'Enter') {
                onPrintClick();
                return;
            }
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (cartFocusIndex === -1) cartFocusIndex = 0;
                window.removeCartItem(cartFocusIndex);
                return;
            }

            if (cartFocusIndex === -1 || cartFocusIndex >= cart.length) {
                cartFocusIndex = 0;
            } else if (e.key === 'ArrowDown') {
                cartFocusIndex = Math.min(cartFocusIndex + 1, cart.length - 1);
            } else if (e.key === 'ArrowUp') {
                cartFocusIndex = Math.max(cartFocusIndex - 1, 0);
            }

            highlightCartFocus();
        });

        // Clicking a row with the mouse keeps keyboard nav in sync. Clicks
        // on the Edit/Delete icons are left alone so they keep working
        // exactly as before.
        container.addEventListener('click', function (e) {
            if (!cart.length) return;
            if (e.target.closest('.pos-cart-actions')) return;
            const row = e.target.closest('#tbleffectBody tr');
            if (!row) return;
            const rows = Array.prototype.slice.call(document.querySelectorAll('#tbleffectBody tr'));
            cartFocusIndex = rows.indexOf(row);
            highlightCartFocus();
        });
    }

    function highlightCartFocus() {
        const rows = document.querySelectorAll('#tbleffectBody tr');
        rows.forEach(function (r, i) {
            r.classList.toggle('cart-row-selected', i === cartFocusIndex);
        });
        if (rows[cartFocusIndex]) {
            rows[cartFocusIndex].scrollIntoView({ block: 'nearest' });
        }
    }

    // =================================================================
    // ENTER-TO-ADVANCE for Add Product / Add Customer forms
    // Pressing Enter in a field moves to the next field; pressing Enter
    // in the last field submits the form (same as clicking Add).
    // =================================================================
    function enableEnterNavigation(form) {
        if (!form) return;
        form.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            const el = e.target;
            if (!el) return;
            if (el.tagName === 'TEXTAREA') return; // allow multi-line description as-is
            if (el.tagName === 'BUTTON') return;    // let the button handle its own click
            if (el.type === 'file') return;         // let the browser open the file picker

            e.preventDefault();

            const focusable = Array.prototype.slice.call(
                form.querySelectorAll('input, select, textarea')
            ).filter(function (f) {
                return !f.disabled && f.offsetParent !== null;
            });

            const idx = focusable.indexOf(el);
            const next = idx > -1 ? focusable[idx + 1] : null;

            if (next) {
                next.focus();
                if (typeof next.select === 'function') next.select();
            } else if (typeof form.requestSubmit === 'function') {
                form.requestSubmit();
            } else {
                form.dispatchEvent(new Event('submit', { cancelable: true }));
            }
        });
    }

    window.editCartItem = function (idx) {
        const item = cart[idx];
        if (!item) return;

        Swal.fire({
            title: 'Edit ' + item.name,
            html:
                '<div style="text-align:left">' +
                '<div style="display:flex;gap:10px;">' +
                '<div style="flex:1;">' +
                '<label style="font-size:12px;">Quantity</label>' +
                '<input type="number" id="swalQty" class="swal2-input" style="margin:4px 0 0;width:100%;" min="1" max="10" value="' + item.qty + '">' +
                '</div>' +
                '<div style="flex:1;">' +
                '<label style="font-size:12px;">Price (₹)</label>' +
                '<input type="number" id="swalPrice" class="swal2-input" style="margin:4px 0 0;width:100%;" min="0" step="0.01" value="' + item.price + '">' +
                '</div>' +
                '</div>' +
                '<label style="font-size:12px;">Discount (%)</label>' +
                '<input type="number" id="swalDiscount" class="swal2-input" min="0" max="100" step="0.01" value="' + (item.discountPercent || 0) + '">' +
                '</div>',
            showCancelButton: true,
            confirmButtonText: 'Update',
            preConfirm: function () {
                const qty = parseInt(document.getElementById('swalQty').value, 10);
                const price = parseFloat(document.getElementById('swalPrice').value);
                const discountPercent = parseFloat(document.getElementById('swalDiscount').value);
                if (!qty || qty < 1) {
                    Swal.showValidationMessage('Quantity must be at least 1');
                    return false;
                }
                if (qty > 10) {
                    Swal.showValidationMessage('Maximum quantity is 10 per product');
                    return false;
                }
                if (isNaN(price) || price < 0) {
                    Swal.showValidationMessage('Price cannot be negative');
                    return false;
                }
                if (isNaN(discountPercent) || discountPercent < 0 || discountPercent > 100) {
                    Swal.showValidationMessage('Discount must be between 0 and 100%');
                    return false;
                }
                return { qty: qty, price: price, discountPercent: discountPercent };
            }
        }).then(function (result) {
            if (result.isConfirmed) {
                item.qty = result.value.qty;
                item.price = result.value.price;
                item.discountPercent = result.value.discountPercent;
                renderCartTable();
                calculateTotals();
            }
        });
    };

    window.removeCartItem = function (idx) {
        const item = cart[idx];
        if (!item) return;

        Swal.fire({
            icon: 'warning',
            title: 'Remove item?',
            text: 'Remove ' + item.name + ' from the cart?',
            showCancelButton: true,
            confirmButtonText: 'Remove'
        }).then(function (res) {
            if (res.isConfirmed) {
                cart.splice(idx, 1);
                renderCartTable();
                calculateTotals();
            }
        });
    };

    // =================================================================
    // TOTALS  (Including Tax checkbox: GST shown/broken out, not re-added)
    // =================================================================
    function calculateTotals() {
        const includingTaxEl = document.getElementById('barcodeIncludingTax');
        const includingTax = !!(includingTaxEl && includingTaxEl.checked);

        let itemCount = cart.length;
        let qtyTotal = 0;
        let grossTotal = 0;
        let discountTotal = 0;
        let cgst = 0;
        let sgst = 0;
        const delivery = 0;

        cart.forEach(function (item) {
            const lineGross = item.price * item.qty;
            const lineDiscount = lineGross * (item.discountPercent || 0) / 100;
            qtyTotal += item.qty;
            grossTotal += lineGross;
            discountTotal += lineDiscount;

            const taxableBase = lineGross - lineDiscount;
            const rate = item.gstPercent || 0;

            let taxPortion;
            if (includingTax) {
                // Price already includes GST -> extract it for display, don't add again
                const base = taxableBase / (1 + rate / 100);
                taxPortion = taxableBase - base;
            } else {
                taxPortion = taxableBase * (rate / 100);
            }
            cgst += taxPortion / 2;
            sgst += taxPortion / 2;
        });

        const subtotal = includingTax
            ? (grossTotal - discountTotal) + delivery
            : (grossTotal - discountTotal) + cgst + sgst + delivery;

        setText('lblitemcount', itemCount);
        setText('lblqtytotal', qtyTotal);
        setText('lbltotal', formatCurrency(grossTotal));
        setText('lblcgst', formatCurrency(cgst));
        setText('lblsgst', formatCurrency(sgst));
        setText('lbldiscountamount', formatCurrency(discountTotal));
        setText('lbldelivery', formatCurrency(delivery));
        setText('lblsubtotal', formatCurrency(subtotal));

        return { itemCount: itemCount, qtyTotal: qtyTotal, total: grossTotal, cgst: cgst, sgst: sgst, discountTotal: discountTotal, delivery: delivery, subtotal: subtotal, includingTax: includingTax };
    }

    document.addEventListener('change', function (e) {
        if (e.target && e.target.id === 'barcodeIncludingTax') calculateTotals();
    });

    // =================================================================
    // "More details" toggle
    // =================================================================
    window.toggleOrderDetails = function () {
        const details = document.getElementById('orderSummaryDetails');
        const chevron = document.getElementById('orderDetailsChevron');
        const text = document.getElementById('orderDetailsToggleText');
        if (!details) return;

        const isOpen = details.style.display === 'block';
        details.style.display = isOpen ? 'none' : 'block';
        if (chevron) {
            chevron.classList.toggle('fa-chevron-down', isOpen);
            chevron.classList.toggle('fa-chevron-up', !isOpen);
        }
        if (text) text.textContent = isOpen ? 'More details' : 'Less details';
    };

    // =================================================================
    // ADD CUSTOMER MODAL + main-page name/mobile suggestions
    // =================================================================
    window.openAddCustomerModal = function () {
        const form = document.getElementById('addCustomerForm');
        if (form) form.reset();
        clearFormInvalids(form);

        const mainName = val('txtCustomerName');
        const mainMobile = val('txtCustomerMobile');
        if (mainName) document.getElementById('newCustomerName').value = mainName;
        if (mainMobile) document.getElementById('newCustomerMobile').value = mainMobile;

        show('addnewcustomer');
    };

    function bindCustomerFormSubmit() {
        const form = document.getElementById('addCustomerForm');
        if (!form) return;

        form.addEventListener('submit', function (e) {
            e.preventDefault();

            const name = val('newCustomerName');
            const mobile = val('newCustomerMobile');
            const email = val('newCustomerEmail');
            const gstin = val('newCustomerGstin');

            clearFormInvalids(form);

            const fields = [
                { id: 'newCustomerName', value: name, label: 'Customer Name' },
                { id: 'newCustomerMobile', value: mobile, label: 'Mobile Number' }
            ];
            let firstInvalid = null;
            const missingLabels = [];
            fields.forEach(function (f) {
                if (!f.value) {
                    markFieldInvalid(f.id, 'Please fill it');
                    missingLabels.push(f.label);
                    if (!firstInvalid) firstInvalid = f.id;
                }
            });

            if (firstInvalid) {
                const firstMissingLabel = missingLabels[0];
                Swal.fire({
                    icon: 'warning',
                    title: 'Mandatory field missing',
                    text: 'Please fill: ' + firstMissingLabel + '.'
                });
                document.getElementById(firstInvalid).focus();
                return;
            }

            if (!/^\d{10}$/.test(mobile)) {
                markFieldInvalid('newCustomerMobile', 'Please enter a valid 10-digit number');
                Swal.fire({ icon: 'warning', title: 'Invalid mobile number', text: 'Mobile number must be exactly 10 digits.' });
                document.getElementById('newCustomerMobile').focus();
                return;
            }

            const customer = { name: name, mobile: mobile, email: email, gstin: gstin };
            const exists = customers.filter(function (c) { return c.mobile === mobile; })[0];
            if (!exists) {
                customers.push(customer);
                localStorage.setItem('posCustomers', JSON.stringify(customers));
                refreshCustomerSuggestions();
            }

            document.getElementById('txtCustomerName').value = name;
            document.getElementById('txtCustomerMobile').value = mobile;

            hide('addnewcustomer');
            form.reset();

            Swal.fire({ icon: 'success', title: 'Customer added', text: name + ' has been saved.', timer: 1500, showConfirmButton: false });
        });
    }

    function setupCustomerSuggestions() {
        ensureDatalist('customerNameSuggestions');
        ensureDatalist('customerMobileSuggestions');

        const nameField = document.getElementById('txtCustomerName');
        const mobileField = document.getElementById('txtCustomerMobile');
        if (nameField) {
            nameField.setAttribute('list', 'customerNameSuggestions');
            nameField.addEventListener('change', function () {
                const match = customers.filter(function (c) { return c.name.toLowerCase() === nameField.value.trim().toLowerCase(); })[0];
                if (match) mobileField.value = match.mobile;
            });
        }
        if (mobileField) {
            mobileField.setAttribute('list', 'customerMobileSuggestions');
            mobileField.addEventListener('change', function () {
                const match = customers.filter(function (c) { return c.mobile === mobileField.value.trim(); })[0];
                if (match) nameField.value = match.name;
            });
        }

        refreshCustomerSuggestions();
    }

    function ensureDatalist(id) {
        if (!document.getElementById(id)) {
            const dl = document.createElement('datalist');
            dl.id = id;
            document.body.appendChild(dl);
        }
    }

    function refreshCustomerSuggestions() {
        const nameList = document.getElementById('customerNameSuggestions');
        const mobileList = document.getElementById('customerMobileSuggestions');
        if (nameList) nameList.innerHTML = customers.map(function (c) { return '<option value="' + escapeHtml(c.name) + '">'; }).join('');
        if (mobileList) mobileList.innerHTML = customers.map(function (c) { return '<option value="' + escapeHtml(c.mobile) + '">'; }).join('');
    }

    // =================================================================
    // Generic modal close (× button + click-outside) for all `.modal` popups
    // =================================================================
    function setupModalCloseBehaviour() {
        document.querySelectorAll('.modal .close-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const modal = btn.closest('.modal');
                if (modal) {
                    modal.style.display = 'none';
                    modal.classList.remove('pos-modal-open');
                    document.body.style.overflow = '';
                }
            });
        });
        window.addEventListener('click', function (e) {
            document.querySelectorAll('.modal').forEach(function (modal) {
                if (e.target === modal) {
                    modal.style.display = 'none';
                    modal.classList.remove('pos-modal-open');
                    document.body.style.overflow = '';
                }
            });
        });
    }

    // =================================================================
    // PRINT PREVIEW  /  PRINT  /  CANCEL  /  DRAFT
    // =================================================================
    function bindTopLevelButtons() {
        bindClick('btnAdd2', onPrintClick);
        bindClick('btnCancelInvoice', onCancelInvoiceClick);
        bindClick('btnSaveDraft', onSaveDraftClick);
        bindClick('navAddCustomer', window.openAddCustomerModal);
        bindClick('navAddProductBtn', window.openAddProductModal);
        bindClick('navGoBilling', function () { /* already on billing page */ });
    }

    function onPrintClick() {
        if (!cart.length) {
            Swal.fire({ icon: 'warning', title: 'Please select product', text: 'Add at least one product to the cart before printing.' });
            return;
        }
        openPrintPreviewModal();
    }

    function openPrintPreviewModal() {
        const totals = calculateTotals();
        const custName = val('txtCustomerName') || 'Walk-in Customer';
        const custMobile = val('txtCustomerMobile') || '-';

        setText('ppmCustomerName', custName);
        setText('ppmCustomerMobile', custMobile);
        setText('ppmItemCount', totals.itemCount);
        setText('ppmQtyTotal', totals.qtyTotal);
        setText('ppmTotal', formatCurrency(totals.total));
        setText('ppmCgst', formatCurrency(totals.cgst));
        setText('ppmSgst', formatCurrency(totals.sgst));
        setText('ppmDiscount', formatCurrency(totals.discountTotal));
        setText('ppmSubtotal', formatCurrency(totals.subtotal));

        const fullyPaidEl = document.getElementById('ppmFullyPaid');
        const amountEl = document.getElementById('ppmAmountPaid');
        if (fullyPaidEl) fullyPaidEl.checked = false;
        if (amountEl) { amountEl.value = ''; amountEl.disabled = false; }
        setValue('ppmPaymentType', 'Cash');
        setValue('ppmReferenceNote', '');
        setValue('ppmPaymentDate', formatToday());

        window.ppmRecalc();
        openModalCentered('printPreviewModal');
    }

    window.closePrintPreviewModal = function () {
        closeModalCentered('printPreviewModal');
    };

    function openModalCentered(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('pos-modal-open');
        el.style.display = '';
        document.body.style.overflow = 'hidden';
        window.scrollTo(0, 0);
    }

    function closeModalCentered(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('pos-modal-open');
        el.style.display = 'none';
        document.body.style.overflow = '';
    }

    window.ppmToggleFullyPaid = function () {
        const checked = document.getElementById('ppmFullyPaid').checked;
        const amountInput = document.getElementById('ppmAmountPaid');
        if (checked) {
            const subtotal = parseFloat((document.getElementById('ppmSubtotal').textContent || '0').replace(/[^\d.]/g, '')) || 0;
            amountInput.value = subtotal.toFixed(2);
            amountInput.disabled = true;
        } else {
            amountInput.disabled = false;
        }
        window.ppmRecalc();
    };

    window.ppmRecalc = function () {
        const subtotal = parseFloat((document.getElementById('ppmSubtotal').textContent || '0').replace(/[^\d.]/g, '')) || 0;
        const paid = parseFloat(document.getElementById('ppmAmountPaid').value) || 0;
        const due = Math.max(subtotal - paid, 0);
        const change = Math.max(paid - subtotal, 0);
        setText('ppmDue', formatCurrency(due));
        setText('ppmChange', formatCurrency(change));
        const dueCell = document.getElementById('ppmDueCell');
        const changeCell = document.getElementById('ppmChangeCell');
        if (dueCell) dueCell.style.opacity = due > 0 ? '1' : '0.4';
        if (changeCell) changeCell.style.opacity = change > 0 ? '1' : '0.4';
    };

    window.formatDateInputDDMMYYYY = function (el) {
        const digits = el.value.replace(/\D/g, '').slice(0, 8);
        let out = digits;
        if (digits.length > 4) out = digits.slice(0, 2) + '-' + digits.slice(2, 4) + '-' + digits.slice(4);
        else if (digits.length > 2) out = digits.slice(0, 2) + '-' + digits.slice(2);
        el.value = out;
    };

    window.confirmPrintFromModal = function () {
        const paymentDate = val('ppmPaymentDate');
        if (!/^\d{2}-\d{2}-\d{4}$/.test(paymentDate)) {
            Swal.fire({ icon: 'warning', title: 'Invalid payment date', text: 'Please enter the payment date as dd-mm-yyyy.' });
            return;
        }

        const totals = calculateTotals();
        const paid = parseFloat(document.getElementById('ppmAmountPaid').value) || 0;
        const due = Math.max(totals.subtotal - paid, 0);
        const change = Math.max(paid - totals.subtotal, 0);

        populatePrintArea(totals, paid, due, change);
        window.print();

        Swal.fire({ icon: 'success', title: 'Saved & Printed', text: 'The invoice has been saved and sent to print successfully.', timer: 1800, showConfirmButton: false })
            .then(function () {
                window.closePrintPreviewModal();
                resetInvoice();
            });
    };

    function populatePrintArea(totals, paid, due, change) {
        const custName = val('txtCustomerName') || 'Walk-in Customer';
        const custMobile = val('txtCustomerMobile') || '-';
        const paymentType = document.getElementById('ppmPaymentType').value;

        setText('printCustomerName', custName);
        setText('printCustomerMobile', custMobile);
        setText('printPaymentType', paymentType);
        setText('printInvoiceDate', 'Date: ' + formatToday());
        setText('printInvoiceTotal', formatCurrency(totals.subtotal));
        setText('printAmountPaid', formatCurrency(paid));
        setText('printDue', formatCurrency(due));
        setText('printChange', formatCurrency(change));

        const body = document.getElementById('printInvoiceBody');
        if (body) {
            body.innerHTML = cart.map(function (item) {
                const lineGross = item.price * item.qty;
                const lineDiscount = lineGross * (item.discountPercent || 0) / 100;
                return '<tr>' +
                    '<td>' + escapeHtml(item.name) + '</td>' +
                    '<td>' + formatCurrency(item.price) + '</td>' +
                    '<td>' + item.qty + '</td>' +
                    '<td>' + (item.discountPercent || 0) + '%</td>' +
                    '<td>' + formatCurrency(lineGross - lineDiscount) + '</td>' +
                    '</tr>';
            }).join('');
        }
    }

    window.cancelInvoiceFromModal = function () {
        Swal.fire({
            icon: 'warning',
            title: 'Cancel this invoice?',
            text: 'All selected products will be cleared.',
            showCancelButton: true,
            confirmButtonText: 'Yes, cancel it'
        }).then(function (res) {
            if (res.isConfirmed) {
                window.closePrintPreviewModal();
                resetInvoice();
                Swal.fire({ icon: 'success', title: 'Invoice cancelled', timer: 1200, showConfirmButton: false });
            }
        });
    };

    function onCancelInvoiceClick() {
        if (!cart.length) { resetInvoice(); return; }
        Swal.fire({
            icon: 'warning',
            title: 'Cancel this bill?',
            text: 'All selected products will be removed from the cart.',
            showCancelButton: true,
            confirmButtonText: 'Yes, clear it'
        }).then(function (res) {
            if (res.isConfirmed) {
                resetInvoice();
                Swal.fire({ icon: 'success', title: 'Cart cleared', timer: 1200, showConfirmButton: false });
            }
        });
    }

    function onSaveDraftClick() {
        if (!cart.length) {
            Swal.fire({ icon: 'warning', title: 'Please select product', text: 'Add at least one product before saving a draft.' });
            return;
        }

        const totals = calculateTotals();
        const draft = {
            id: 'draft_' + Date.now(),
            date: new Date().toISOString(),
            customerName: val('txtCustomerName') || 'Walk-in Customer',
            customerMobile: val('txtCustomerMobile'),
            items: JSON.parse(JSON.stringify(cart)),
            totals: totals
        };

        const drafts = safeParse(localStorage.getItem('posDrafts')) || [];
        drafts.push(draft);
        localStorage.setItem('posDrafts', JSON.stringify(drafts));

        Swal.fire({ icon: 'success', title: 'Draft saved', text: 'This bill has been saved as a draft.', timer: 1500, showConfirmButton: false })
            .then(function () { resetInvoice(); });
    }

    function resetInvoice() {
        cart = [];
        renderCartTable();
        calculateTotals();
        setValue('txtCustomerName', '');
        setValue('txtCustomerMobile', '');
    }

    // =================================================================
    // Small helpers
    // =================================================================
    function markFieldInvalid(id, message) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('field-invalid');
        let msg = document.getElementById(id + '_error');
        if (!msg) {
            msg = document.createElement('small');
            msg.id = id + '_error';
            msg.className = 'field-invalid-msg';
            el.insertAdjacentElement('afterend', msg);
        }
        msg.textContent = message;
    }
    function clearFieldInvalid(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('field-invalid');
        const msg = document.getElementById(id + '_error');
        if (msg) msg.remove();
    }
    function clearFormInvalids(formEl) {
        if (!formEl) return;
        formEl.querySelectorAll('.field-invalid').forEach(function (el) { el.classList.remove('field-invalid'); });
        formEl.querySelectorAll('.field-invalid-msg').forEach(function (el) { el.remove(); });
    }
    document.addEventListener('input', clearOnFix);
    document.addEventListener('change', clearOnFix);
    function clearOnFix(e) {
        if (e.target && e.target.id && e.target.classList && e.target.classList.contains('field-invalid')) {
            clearFieldInvalid(e.target.id);
        }
    }

    function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
    function setValue(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
    function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
    function show(id) { const el = document.getElementById(id); if (el) el.style.display = 'block'; }
    function hide(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    function bindClick(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
    function formatCurrency(n) { return '\u20B9' + Math.round(Number(n) || 0); }
    function safeParse(s) { try { return JSON.parse(s); } catch (e) { return null; } }
    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (s) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s];
        });
    }
    function cssEscape(str) {
        return window.CSS && CSS.escape ? CSS.escape(str) : String(str).replace(/["\\]/g, '\\$&');
    }
    function formatToday() {
        const d = new Date();
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return dd + '-' + mm + '-' + d.getFullYear();
    }

    function injectDynamicStyles() {
        if (document.getElementById('posDynamicStyles')) return;
        const style = document.createElement('style');
        style.id = 'posDynamicStyles';
        style.textContent =
            '.pos-cart-empty{text-align:center;color:#9ca3af;padding:18px 0;}' +
            /* Action cell: icons packed tightly next to each other, left-
               aligned by default (desktop). Right-alignment for mobile is
               handled separately via a media query in pos.css so desktop
               is untouched. */
            '.pos-cart-actions{white-space:nowrap;display:flex !important;align-items:center;justify-content:flex-start;gap:2px;}' +
            '.pos-cart-actions-btns{display:flex;align-items:center;gap:2px;margin-left:auto;}' +
            '.btn-cart-edit,.btn-cart-delete{border:none;background:none;cursor:pointer;padding:4px 6px;border-radius:4px;font-size:13px;}' +
            '.btn-cart-edit{color:#2563eb;} .btn-cart-edit:hover{background:#eff6ff;}' +
            '.btn-cart-delete{color:#dc2626;} .btn-cart-delete:hover{background:#fef2f2;}' +
            '.field-invalid{border-color:#dc2626 !important;box-shadow:0 0 0 1px #dc2626 !important;}' +
            '.field-invalid-msg{color:#dc2626;font-size:11px;margin:2px 0 0;display:block;}' +
            '#printPreviewModal.modal{position:fixed !important;top:0 !important;left:0 !important;right:0;bottom:0;width:100% !important;height:100%;margin:0;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:24px 12px;z-index:2000;display:none;}' +
            '#printPreviewModal.modal.pos-modal-open{display:flex !important;align-items:flex-start;justify-content:center;}' +
            '#printPreviewModal .modal-content{margin:auto;position:relative;top:auto;left:auto;}';
        document.head.appendChild(style);
    }

})();