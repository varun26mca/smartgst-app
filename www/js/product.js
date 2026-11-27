// =================================================================
// product.js — self-contained JS for viewproducts.html & addproduct.html
//
// dashboard.js is NOT included on these two pages, so everything
// they need lives here instead: sidebar navigation, the "My Account"
// dropdown, the shared Profile / Change Password modals, the
// delete-confirmation dialog, the invoice preview modal(s), the
// Product Summary search box + autocomplete, table pagination/
// filter/sort, and the Add Product form validation (TinyMCE-aware).
//
// Include on both pages like this (single script tag):
//   <script src="js/product.js"></script>
//
// Note: addproduct.html also needs TinyMCE's own <script src=".../tinymce.min.js">
// tag and the tinymce.init(...) call — those stay in the page itself
// since they must run after the TinyMCE library script loads, and
// tinymce.init() is a one-line config call, not shared logic.
// =================================================================


// ---------------------------------------------------------------
// 1) Sidebar navigation — mobile drawer, collapse/expand, submenus
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const menuToggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector("nav.mainnav");
    const sidebarBackdrop = document.getElementById("sidebarBackdrop");

    if (!nav) return;

    function openMobileNav() {
        nav.classList.add("active");
        if (sidebarBackdrop) sidebarBackdrop.classList.add("active");
        document.body.classList.add("nav-open");
    }

    function closeMobileNav() {
        nav.classList.remove("active");
        if (sidebarBackdrop) sidebarBackdrop.classList.remove("active");
        document.body.classList.remove("nav-open");
    }

    if (menuToggle) {
        menuToggle.addEventListener("click", function () {
            nav.classList.contains("active") ? closeMobileNav() : openMobileNav();
        });
    }

    if (sidebarBackdrop) sidebarBackdrop.addEventListener("click", closeMobileNav);

    document.addEventListener("click", function (event) {
        if (window.innerWidth <= 768 &&
            !nav.contains(event.target) &&
            (!menuToggle || !menuToggle.contains(event.target))) {
            closeMobileNav();
        }
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 768) closeMobileNav();
    });

    // ---- Sidebar collapse / expand (desktop) ----
    const collapseBtn = document.getElementById("sidebarCollapseBtn");

    function setCollapsed(collapsed) {
        nav.classList.toggle("collapsed", collapsed);
        document.body.classList.toggle("sidebar-collapsed", collapsed);
        localStorage.setItem("sidebarCollapsed", collapsed ? "1" : "0");
        nav.querySelectorAll("li.open").forEach(function (li) { li.classList.remove("open"); });
        nav.querySelectorAll(".submenu.flyout-open").forEach(function (sm) { sm.classList.remove("flyout-open"); });
    }

    if (localStorage.getItem("sidebarCollapsed") === "1") setCollapsed(true);

    if (collapseBtn) {
        collapseBtn.addEventListener("click", function () {
            setCollapsed(!nav.classList.contains("collapsed"));
        });
    }

    // ---- Submenu handling (click-to-toggle accordion) ----
    nav.querySelectorAll(".has-submenu").forEach(function (link) {
        const parentLi = link.closest("li");
        const submenu = link.nextElementSibling;
        if (!submenu || !submenu.classList.contains("submenu")) return;

        link.addEventListener("click", function (e) {
            if (nav.classList.contains("collapsed") && window.innerWidth > 768) {
                // In collapsed/flyout mode, clicking just navigates (or no-op for # links)
                if (link.getAttribute("href") === "#") e.preventDefault();
                return;
            }

            e.preventDefault();
            const isOpen = parentLi.classList.contains("open");

            Array.from(parentLi.parentElement.children).forEach(function (sibling) {
                if (sibling !== parentLi) sibling.classList.remove("open");
            });

            parentLi.classList.toggle("open", !isOpen);
        });
    });

    // Close all open flyouts/accordion items when resizing
    window.addEventListener("resize", function () {
        nav.querySelectorAll(".submenu.flyout-open").forEach(function (sm) {
            sm.classList.remove("flyout-open");
        });
    });
});


// ---------------------------------------------------------------
// 2) "My Account" dropdown + Logout
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const logoutBtn = document.getElementById("logoutBtn") || document.getElementById("openModal");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function (event) {
            event.preventDefault();
            localStorage.removeItem("authToken");
            localStorage.removeItem("sidebarCollapsed");
            sessionStorage.clear();
            if (typeof window.showPageLoader === "function") {
                window.showPageLoader();
            }
            const href = logoutBtn.getAttribute("href");
            if (href) window.location.href = href;
        });
    }

    const accountItem = document.querySelector(".top-menu-item");
    const accountSubmenu = accountItem ? accountItem.querySelector(".top-submenu") : null;
    const overlay = document.querySelector(".overlay");

    if (accountItem && accountSubmenu) {
        accountItem.addEventListener("click", function (event) {
            const isTriggerClick = event.target.closest("a") && !event.target.closest(".top-submenu");
            if (!isTriggerClick) return;
            event.preventDefault();
            event.stopPropagation();
            const isOpen = accountSubmenu.classList.contains("open");
            accountSubmenu.classList.toggle("open", !isOpen);
            if (overlay) overlay.style.display = !isOpen ? "block" : "none";
        });

        document.addEventListener("click", function (event) {
            if (!accountItem.contains(event.target)) {
                accountSubmenu.classList.remove("open");
                if (overlay) overlay.style.display = "none";
            }
        });

        accountSubmenu.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                accountSubmenu.classList.remove("open");
                if (overlay) overlay.style.display = "none";
            });
        });
    }
});


// ---------------------------------------------------------------
// 3) Invoice preview modal(s)
//    - viewproducts.html: [id^="InvoiceopenModal-"] + [id^="PrintLedger-"]
//    - addproduct.html:   #InvoiceopenModal (single, static id)
//    Both are guarded so this file works safely on either page.
// ---------------------------------------------------------------
$(document).ready(function () {

    // Dynamic-id version (Product/Client/Vendor summary-style pages)
    $(document).on("click", '[id^="InvoiceopenModal-"]', function (e) {
        e.preventDefault();
        const url = "/clientledger.html";
        $("#modalBody").load(url, function () {
            $("#myModal").modal("show");
        });
    });

    $(document).on("click", '[id^="PrintLedger-"]', function (e) {
        e.preventDefault();
        const url = "/printclientledger.html";
        const printWindow = window.open(url, "_blank");
        if (printWindow) printWindow.document.close();
    });

    // Static single-id version (Add Product page)
    $("#InvoiceopenModal").on("click", function (e) {
        e.preventDefault();
        $("#modalBody").load("/invoice/red.aspx", function () {
            $("#myModal").modal("show");
        });
    });
});

// ---------------------------------------------------------------
// 5) Delete confirmation (used by viewproducts.html row-delete icons)
// ---------------------------------------------------------------
function confirmDelete() {
    Swal.fire({
        title: "Are you sure?",
        text: "You want to delete this record!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
        cancelButtonColor: "#3085d6",
        confirmButtonText: "Yes, Delete",
        cancelButtonText: "Cancel"
    }).then(function (result) {
        if (result.isConfirmed) {
            Swal.fire(
                "Deleted!",
                "The record has been deleted.",
                "success"
            );
        }
    });
}


// ---------------------------------------------------------------
// 6) #searchBox2 autocomplete (Product Summary "Select Product"
//    field) with optional batch-selection modal
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const searchBox2 = document.getElementById("searchBox2");
    const autoCompleteList2 = document.getElementById("autoCompleteList2");
    const modalElement = document.getElementById("selectionModal");
    const selectedValueText = document.getElementById("selectedValueText");

    if (!searchBox2 || !autoCompleteList2) return;

    let modal = null;
    if (modalElement && window.bootstrap) {
        modal = new bootstrap.Modal(modalElement);
    }

    const suggestionsWithBatch = [
        { name: "Apple", batch: "Batch A" },
        { name: "Banana", batch: "Batch A" },
        { name: "Cherry", batch: "Batch B" },
        { name: "Date", batch: "Batch B" },
        { name: "Grapes", batch: "Batch C" },
        { name: "Mango", batch: "Batch C" },
        { name: "Orange", batch: "Batch D" },
        { name: "Peach", batch: "Batch D" },
        { name: "Strawberry", batch: "Batch E" },
        { name: "Pineapple", batch: "Batch E" },
        { name: "Peach", batch: null },
        { name: "Strawberry", batch: null },
        { name: "Pineapple", batch: null }
    ];

    const suggestionsNoBatch = [
        "Carrot", "Tomato", "Potato", "Cucumber", "Onion",
        "Garlic", "Spinach", "Pepper", "Broccoli", "Lettuce"
    ];

    function displayAutocompleteOptions(query, dropdownElement, suggestionsArray, isBatchCheck) {

        dropdownElement.innerHTML = "";

        if (!query) {
            dropdownElement.style.display = "none";
            return;
        }

        const filteredSuggestions = suggestionsArray.filter(item => {
            if (typeof item === "string") {
                return item.toLowerCase().includes(query);
            }
            return item.name.toLowerCase().includes(query);
        });

        if (filteredSuggestions.length === 0) {
            dropdownElement.innerHTML = '<div class="no-results">No results found</div>';
            dropdownElement.style.display = "block";
            return;
        }

        dropdownElement.style.display = "block";

        if (filteredSuggestions.length > 5) {
            dropdownElement.classList.add("custom-dropdown");
            dropdownElement.style.maxHeight = "300px";
        } else {
            dropdownElement.classList.remove("custom-dropdown");
            dropdownElement.style.maxHeight = "none";
        }

        filteredSuggestions.forEach(item => {

            const div = document.createElement("div");
            div.classList.add("autocomplete-item");

            if (typeof item === "string") {
                div.textContent = item;
            } else {
                div.textContent = item.batch ? item.name + " (" + item.batch + ")" : item.name;
            }

            div.addEventListener("click", function () {

                const selectedValue = (typeof item === "string") ? item : item.name;
                searchBox2.value = selectedValue;
                dropdownElement.style.display = "none";

                if (isBatchCheck && typeof item !== "string" && item.batch && modal && selectedValueText) {
                    selectedValueText.textContent = "You selected: " + item.name + " from " + item.batch;
                    modal.show();
                }
            });

            dropdownElement.appendChild(div);
        });
    }

    searchBox2.addEventListener("input", function () {
        displayAutocompleteOptions(
            this.value.trim().toLowerCase(),
            autoCompleteList2,
            suggestionsNoBatch, // swap to suggestionsWithBatch if batch data is needed
            false                // swap to true if batch modal required
        );
    });

    document.addEventListener("click", function (e) {
        if (!searchBox2.contains(e.target) && !autoCompleteList2.contains(e.target)) {
            autoCompleteList2.style.display = "none";
        }
    });
});


// ---------------------------------------------------------------
// 7) Product table pagination + per-column filter/sort
//    (#tbleffect / #pagination on the Product Summary page)
// ---------------------------------------------------------------
$(document).ready(function () {

    const $table = $("#tbleffect");
    const $pagination = $("#pagination");
    if (!$table.length || !$pagination.length || !$.fn.pagination) return;

    const itemsPerPage = 15;
    const $tableRows = $table.find("tbody tr");

    function showPage(page) {
        const start = (page - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        $tableRows.hide().slice(start, end).show();
    }

    $pagination.pagination({
        items: $tableRows.length,
        itemsOnPage: itemsPerPage,
        cssStyle: "light-theme",
        onPageClick: function (pageNumber) {
            showPage(pageNumber);
        }
    });

    showPage(1);

    $(".filter-input").on("keyup", function () {
        const columnIndex = $(this).data("column");
        const filterValue = $(this).val().toLowerCase();

        $tableRows.each(function () {
            const cellText = $(this).find("td").eq(columnIndex).text().toLowerCase();
            $(this).toggle(cellText.includes(filterValue));
        });

        $pagination.pagination("updateItems", $table.find("tbody tr:visible").length);
        showPage(1);
    });

    $("th").on("click", function () {
        const columnIndex = $(this).data("column");
        const rows = $tableRows.get();
        const isAscending = $(this).hasClass("sorted-asc");

        rows.sort(function (a, b) {
            const valA = $(a).find("td").eq(columnIndex).text().toLowerCase();
            const valB = $(b).find("td").eq(columnIndex).text().toLowerCase();
            return isAscending
                ? valA.localeCompare(valB, undefined, { numeric: true })
                : valB.localeCompare(valA, undefined, { numeric: true });
        });

        $(this).toggleClass("sorted-asc", !isAscending).toggleClass("sorted-desc", isAscending);
        $(this).siblings().removeClass("sorted-asc sorted-desc");

        $.each(rows, function (i, row) { $table.find("tbody").append(row); });
        showPage(1);
    });
});


// ---------------------------------------------------------------
// 8) Add Product page (addproduct.html) — full form validation on
//    #btnSubmit, HSN-code digit restriction, TinyMCE-aware
//    description check.
//
//    Guarded so it only runs on pages that actually have these
//    fields (productcode / hsncode / unityprice / gst).
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("complaintForm");
    const addButton = document.getElementById("btnSubmit");
    const productCode = document.getElementById("productcode");
    const hsnCode = document.getElementById("hsncode");
    const unitPrice = document.getElementById("unityprice");
    const gstRate = document.getElementById("gst");

    if (!form || !addButton || !productCode || !hsnCode || !unitPrice || !gstRate) return;

    // HSN Code: block alphabets/symbols as the user types or pastes
    hsnCode.addEventListener("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    addButton.addEventListener("click", function (event) {
        event.preventDefault();

        if (!productCode.value.trim()) {
            Swal.fire({ icon: "warning", title: "Product Code Required", text: "Please enter the Product Code." });
            productCode.focus();
            return;
        }

        if (!hsnCode.value.trim()) {
            Swal.fire({ icon: "warning", title: "HSN Code Required", text: "Please enter the HSN Code." });
            hsnCode.focus();
            return;
        }
        if (!/^\d+$/.test(hsnCode.value.trim())) {
            Swal.fire({ icon: "error", title: "Invalid HSN Code", text: "HSN Code should contain numeric digits only." });
            hsnCode.focus();
            return;
        }

        if (!unitPrice.value.trim()) {
            Swal.fire({ icon: "warning", title: "Unit Price Required", text: "Please enter the Unit Price." });
            unitPrice.focus();
            return;
        }
        if (isNaN(unitPrice.value) || Number(unitPrice.value) < 0) {
            Swal.fire({ icon: "error", title: "Invalid Unit Price", text: "Please enter a valid unit price." });
            unitPrice.focus();
            return;
        }

        if (!gstRate.value) {
            Swal.fire({ icon: "warning", title: "GST Rate Required", text: "Please select the GST Rate." });
            gstRate.focus();
            return;
        }

        const editor = window.tinymce ? tinymce.get("proddescription") : null;
        const description = editor
            ? editor.getContent({ format: "text" }).trim()
            : document.getElementById("proddescription").value.trim();

        if (!description) {
            Swal.fire({ icon: "warning", title: "Product Description Required", text: "Please enter the Product Description." });
            if (editor) { editor.focus(); } else { document.getElementById("proddescription").focus(); }
            return;
        }

        if (typeof form.requestSubmit === "function") {
            form.dispatchEvent(new Event("submit", { cancelable: true }));
        } else {
            form.dispatchEvent(new Event("submit", { cancelable: true }));
        }
    });
});

if (window.tinymce) {
    tinymce.init({
        selector: '#proddescription',
        plugins: 'fontsize',
        toolbar: 'undo redo | fontsizeselect | bold italic underline | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help',
        fontsize_formats: '8px 10px 12px 14px 16px 18px 24px 36px 48px 72px',
        height: 150,
        statusbar: false,
        menubar: false,
        content_css: '/css/tinymce.css',
    });
}