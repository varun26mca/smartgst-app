// =================================================================
// expenses.js — page-specific script for addexpenses.html
// (Add Expenses page)
// =================================================================


// ---------------------------------------------------------------
// 1) Bootstrap datepicker — Start Date / End Date
// ---------------------------------------------------------------
$(document).ready(function () {
    if ($.fn.datepicker) {
        $('.datepicker').datepicker({
            format: 'dd-mm-yyyy',
            autoclose: true,
            todayHighlight: true,
            orientation: "bottom auto"
        });
    } else {
        console.warn("bootstrap-datepicker library not loaded on this page — date fields will be plain text inputs.");
    }
});


// ---------------------------------------------------------------
// 2) Sidebar navigation (mobile off-canvas + collapse/expand)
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
        nav.querySelectorAll("li.open").forEach(li => li.classList.remove("open"));
        nav.querySelectorAll(".submenu.flyout-open").forEach(sm => sm.classList.remove("flyout-open"));
    }

    if (localStorage.getItem("sidebarCollapsed") === "1") setCollapsed(true);

    if (collapseBtn) {
        collapseBtn.addEventListener("click", function () {
            setCollapsed(!nav.classList.contains("collapsed"));
        });
    }

    // ---- Submenu handling (accordion when expanded, flyout when collapsed) ----
    const allSubmenus = nav.querySelectorAll(".submenu");

    function hideSubmenu(sm) {
        sm.classList.remove("open-inline", "flyout-open");
        sm.style.display = "";
        sm.style.left = "";
        sm.style.top = "";
    }

    function closeAllSubmenus() {
        allSubmenus.forEach(hideSubmenu);
        nav.querySelectorAll("li.open").forEach(li => li.classList.remove("open"));
    }

    closeAllSubmenus();

    nav.querySelectorAll(".has-submenu").forEach(function (link) {
        const parentLi = link.closest("li");
        const submenu = link.nextElementSibling;
        if (!submenu || !submenu.classList.contains("submenu")) return;

        link.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();

            const collapsedFlyout = nav.classList.contains("collapsed") && window.innerWidth > 768;
            const isOpen = submenu.style.display === "block";

            if (collapsedFlyout) {
                allSubmenus.forEach(sm => { if (sm !== submenu) hideSubmenu(sm); });
                if (isOpen) {
                    hideSubmenu(submenu);
                } else {
                    const rect = parentLi.getBoundingClientRect();
                    submenu.style.left = rect.right + "px";
                    submenu.style.top = rect.top + "px";
                    submenu.classList.add("flyout-open");
                    submenu.style.display = "block";
                }
            } else {
                Array.from(parentLi.parentElement.children).forEach(function (sibling) {
                    if (sibling === parentLi) return;
                    const sib = sibling.querySelector(":scope > .submenu");
                    if (sib) hideSubmenu(sib);
                    sibling.classList.remove("open");
                });
                if (isOpen) {
                    hideSubmenu(submenu);
                    parentLi.classList.remove("open");
                } else {
                    submenu.classList.add("open-inline");
                    submenu.style.display = "block";
                    parentLi.classList.add("open");
                }
            }
        });
    });

    document.addEventListener("click", function (event) {
        if (!nav.contains(event.target)) closeAllSubmenus();
    });

    window.addEventListener("resize", closeAllSubmenus);
});


// ---------------------------------------------------------------
// 3) "My Account" top-right dropdown (click to open/close)
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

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
// 5) Add Expenses form validation (#searchSubmitBtn)
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {
    const addBtn = document.getElementById("searchSubmitBtn");
    if (!addBtn) return;

    const fields = [
        { id: "searchBoxTxnType", label: "Expenses Type", required: true },
        { id: "searchBoxCustomer", label: "Customer", required: false },
        { id: "startDate", label: "Start Date", required: true },
        { id: "endDate", label: "End Date", required: true },
        { id: "searchBoxPayMode", label: "Payment Mode", required: true },
        { id: "amount", label: "Expenses Amount", required: true },
        { id: "expensesDescription", label: "Expenses Description", required: true }
    ];

    addBtn.addEventListener("click", function () {
        for (const field of fields) {
            if (!field.required) continue;
            const el = document.getElementById(field.id);
            const value = el ? el.value.trim() : "";
            if (!value) {
                Swal.fire({
                    icon: "warning",
                    title: field.label + " Required",
                    text: "Please enter the " + field.label + "."
                });
                if (el) el.focus();
                return;
            }
        }

        Swal.fire({
            icon: "success",
            title: "Expenses Added",
            text: "Expense details have been saved successfully."
        });

        fields.forEach(function (field) {
            const el = document.getElementById(field.id);
            if (el) el.value = "";
        });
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