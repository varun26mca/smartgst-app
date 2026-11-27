// =================================================================
// inventory.js — page-specific script for viewinventory.html
// (Inventory / Product Summary page)
//
// Source of each section is noted below. Two blocks that existed in
// the page's old inline <script> — the "client table" search/reset
// logic (#searchCustomerName, #clientTable) and the ledger/invoice
// modal openers (.ledger-link, [id^="InvoiceopenModal-"]) — were
// NOT carried over here, because this page has no elements with
// those IDs/classes. They belonged to a different page's markup and
// were dead code here (their listeners just never fired).
// =================================================================


// ---------------------------------------------------------------
// 1) Sidebar navigation (mobile off-canvas + collapse/expand)
//    Source: dashboard.js, section 1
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
// 2) "My Account" top-right dropdown (click to open/close)
//    Source: dashboard.js, section 2 (account-menu half only —
//    the logout-button half was omitted, this page's header has
//    no #logoutBtn element)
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
// 4) Product search autocomplete (#searchBox2 / #autoCompleteList2)
//    Source: page's own inline <script>. Trimmed down to just the
//    "no batch" list, since that's the one actually wired up to the
//    input (the "with batch" list + its modal-popup code was dead —
//    never referenced by the live call below).
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const searchBox2 = document.getElementById("searchBox2");
    const autoCompleteList2 = document.getElementById("autoCompleteList2");
    if (!searchBox2 || !autoCompleteList2) return;

    // TODO: replace with real product list / an AJAX call
    const productSuggestions = [
        "Carrot",
        "Tomato",
        "Potato",
        "Cucumber",
        "Onion",
        "Garlic",
        "Spinach",
        "Pepper",
        "Broccoli",
        "Lettuce"
    ];

    function displayAutocompleteOptions(query) {

        autoCompleteList2.innerHTML = "";

        if (!query) {
            autoCompleteList2.style.display = "none";
            return;
        }

        const filtered = productSuggestions.filter(item =>
            item.toLowerCase().includes(query)
        );

        if (filtered.length === 0) {
            autoCompleteList2.innerHTML = '<div class="no-results">No results found</div>';
            autoCompleteList2.style.display = "block";
            return;
        }

        autoCompleteList2.style.display = "block";

        if (filtered.length > 5) {
            autoCompleteList2.classList.add("custom-dropdown");
            autoCompleteList2.style.maxHeight = "300px";
        } else {
            autoCompleteList2.classList.remove("custom-dropdown");
            autoCompleteList2.style.maxHeight = "none";
        }

        filtered.forEach(function (item) {
            const div = document.createElement("div");
            div.classList.add("autocomplete-item");
            div.textContent = item;

            div.addEventListener("click", function () {
                searchBox2.value = item;
                autoCompleteList2.style.display = "none";
            });

            autoCompleteList2.appendChild(div);
        });
    }

    searchBox2.addEventListener("input", function () {
        displayAutocompleteOptions(this.value.trim().toLowerCase());
    });

    document.addEventListener("click", function (e) {
        if (!searchBox2.contains(e.target) && !autoCompleteList2.contains(e.target)) {
            autoCompleteList2.style.display = "none";
        }
    });
});


// ---------------------------------------------------------------
// 5) Delete confirmation
//    Source: dashboard.js, section 8 (used by the Edit/Delete
//    icons in the product table)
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
            Swal.fire({ icon: "success", title: "Deleted!", text: "The record has been deleted.", confirmButtonColor: "#0000AD" });
        }
    });
}


// ---------------------------------------------------------------
// 6) Product table: pagination, column sort, and per-column filter
//    Source: page's own inline <script> at the bottom of the file
// ---------------------------------------------------------------
$(document).ready(function () {

    const $table = $("#tbleffect");
    if (!$table.length) return;

    const itemsPerPage = 15;
    let $tableRows = $table.find("tbody tr");

    function showPage(page) {
        const start = (page - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        $tableRows.hide().slice(start, end).show();
    }

    $("#pagination").pagination({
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

        $("#pagination").pagination("updateItems", $table.find("tbody tr:visible").length);
        showPage(1);
    });

    $table.find("th").on("click", function () {
        const columnIndex = $(this).data("column");
        const rows = $tableRows.get();
        const isAscending = $(this).hasClass("sorted-asc");

        rows.sort((a, b) => {
            const valA = $(a).find("td").eq(columnIndex).text().toLowerCase();
            const valB = $(b).find("td").eq(columnIndex).text().toLowerCase();
            return isAscending
                ? valA.localeCompare(valB, undefined, { numeric: true })
                : valB.localeCompare(valA, undefined, { numeric: true });
        });

        $(this).toggleClass("sorted-asc", !isAscending).toggleClass("sorted-desc", isAscending);
        $(this).siblings().removeClass("sorted-asc sorted-desc");

        $.each(rows, (i, row) => $table.find("tbody").append(row));
        showPage(1);
    });

});
