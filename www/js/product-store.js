/* =====================================================================
   SmartGST Shared Product Store (localStorage: "smartgst_products")
   Syncs products across Add Product, Edit Product, Product Summary,
   and POS Billing (including barcode lookup).
   ===================================================================== */
(function (window) {
    'use strict';

    var STORAGE_KEY = 'smartgst_products';
    var DEFAULT_IMAGE = 'images/default-product.svg';

    function safeParse(raw) {
        try {
            var parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function normalizeProduct(p) {
        if (!p || typeof p !== 'object') return null;
        var code = String(p.code || '').trim();
        var barcode = String(p.barcode || p.code || '').trim();
        if (!code && barcode) code = barcode;
        if (!code) return null;

        return {
            code: code,
            barcode: barcode || code,
            name: String(p.name || code).trim(),
            hsn: String(p.hsn || '').trim(),
            serial: String(p.serial || '').trim(),
            price: parseFloat(p.price) || 0,
            gst: isNaN(parseFloat(p.gst)) ? 0 : parseFloat(p.gst),
            discount: isNaN(parseFloat(p.discount)) ? 0 : parseFloat(p.discount),
            stock: p.stock !== undefined && p.stock !== null ? String(p.stock).trim() : '',
            description: String(p.description || '').trim(),
            category: String(p.category || 'Others').trim() || 'Others',
            img: String(p.img || '').trim()
        };
    }

    function getProducts() {
        return safeParse(localStorage.getItem(STORAGE_KEY))
            .map(normalizeProduct)
            .filter(Boolean);
    }

    function setProducts(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function saveProduct(product) {
        var normalized = normalizeProduct(product);
        if (!normalized) return null;
        var list = getProducts();
        var idx = list.findIndex(function (item) {
            return item.code.toLowerCase() === normalized.code.toLowerCase();
        });
        if (idx > -1) {
            list[idx] = normalized;
        } else {
            list.push(normalized);
        }
        setProducts(list);
        return normalized;
    }

    function deleteProduct(code) {
        var target = String(code || '').trim().toLowerCase();
        if (!target) return false;
        var list = getProducts();
        var next = list.filter(function (item) {
            return item.code.toLowerCase() !== target;
        });
        setProducts(next);
        return next.length !== list.length;
    }

    function findProduct(query) {
        var q = String(query || '').trim().toLowerCase();
        if (!q) return null;
        var list = getProducts();
        return list.find(function (item) {
            return (
                item.barcode.toLowerCase() === q ||
                item.code.toLowerCase() === q ||
                (item.serial && item.serial.toLowerCase() === q)
            );
        }) || null;
    }

    window.SmartGstProductStore = {
        STORAGE_KEY: STORAGE_KEY,
        DEFAULT_IMAGE: DEFAULT_IMAGE,
        getProducts: getProducts,
        saveProduct: saveProduct,
        deleteProduct: deleteProduct,
        findProduct: findProduct,
        normalizeProduct: normalizeProduct
    };
})(window);
