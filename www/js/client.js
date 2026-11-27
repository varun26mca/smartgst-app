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

    // ---- Submenu handling ----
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
// 3) Invoice / ledger preview modal — [id^="InvoiceopenModal-"]
// ---------------------------------------------------------------
$(document).ready(function () {
    $(document).on("click", '[id^="InvoiceopenModal-"]', function (e) {
        e.preventDefault();
        const url = "/clientledger.html";
        $("#modalBody").load(url, function () {
            $("#myModal").modal("show");
        });
    });
});


 
// ---------------------------------------------------------------
// 5) Delete confirmation (used by viewclient.html row-delete icons)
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
// 6) Clients Summary — top search box (name + financial year) with
//    reset, and the "ledger" icon link. Only wires up if the
//    matching elements exist on the page.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const clientTable = document.getElementById("clientTable") || document.getElementById("tbleffect");
    if (!clientTable) return;

    const searchName = document.getElementById("searchCustomerName");
    const searchFY = document.getElementById("searchFinancialYear");
    const searchBtn = document.getElementById("btnSearch");
    const resetBtn = document.getElementById("btnReset");

    function getRows() {
        return clientTable.querySelectorAll("tbody tr");
    }

    function applyFilter() {
        const nameVal = searchName ? searchName.value.trim().toLowerCase() : "";
        getRows().forEach(function (row) {
            const cell = row.querySelector('[data-label="Customer Name"]') || row.querySelectorAll("td")[1];
            const name = cell ? cell.textContent.trim().toLowerCase() : "";
            row.style.display = (!nameVal || name.indexOf(nameVal) !== -1) ? "" : "none";
        });
    }

    if (searchBtn) searchBtn.addEventListener("click", function (e) { e.preventDefault(); applyFilter(); });
    if (searchName) searchName.addEventListener("keyup", function (e) { if (e.key === "Enter") applyFilter(); });

    if (resetBtn) {
        resetBtn.addEventListener("click", function (e) {
            e.preventDefault();
            if (searchName) searchName.value = "";
            if (searchFY) searchFY.selectedIndex = 0;
            getRows().forEach(function (row) { row.style.display = ""; });
        });
    }

    document.querySelectorAll(".ledger-link").forEach(function (link) {
        link.addEventListener("click", function (e) {
            e.preventDefault();
            window.open("clientledger.html", "_blank");
        });
    });

});


// ---------------------------------------------------------------
// 7) #searchBox2 autocomplete (Clients Summary "Select Customer"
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
// 8) Ledger print link — [id^="PrintLedger-"]
// ---------------------------------------------------------------
$(document).ready(function () {
    $(document).on("click", '[id^="PrintLedger-"]', function (e) {
        e.preventDefault();
        const url = "/printclientledger.html";
        const printWindow = window.open(url, "_blank");
        if (printWindow) printWindow.document.close();
    });
});


// ---------------------------------------------------------------
// 9) Client table pagination + per-column filter/sort
//    (#tbleffect / #pagination on the Clients Summary page)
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
// 10) Add Client page (addclient.html) — GST toggle, mobile-digit
//     restriction, and full form validation on #btnSubmit
//
//     Validation is now GENERIC: it scans every input/textarea/select
//     that has the HTML `required` attribute (in the order they
//     appear on the page) and shows a SweetAlert naming the first
//     empty one. Add `required` to any new field in addclient.html
//     and it will automatically be validated here too — no JS
//     changes needed.
// ---------------------------------------------------------------
$(document).ready(function () {

    const $gstTextBox = $("#gstTextBox");
    const $radioYes = $("#radioYes");
    const $radioNo = $("#radioNo");
    const $addClientForm = $("#companyName").length ? $("#companyName").closest("form") : $();

    if (!$addClientForm.length) return;

    function applyGstToggle() {
        if ($radioYes.is(":checked")) {
            $gstTextBox.prop("disabled", false);
            $gstTextBox.focus();
        } else {
            $gstTextBox.prop("disabled", true);
        }
    }

    applyGstToggle();

    $radioYes.on("change", applyGstToggle);
    $radioNo.on("change", applyGstToggle);

    function restrictToDigits(maxLen) {
        return function () {
            let digits = this.value.replace(/[^0-9]/g, "");
            if (maxLen && digits.length > maxLen) {
                digits = digits.slice(0, maxLen);
            }
            this.value = digits;
        };
    }

    $("#CustomerMobileNumer").on("input", restrictToDigits(10));
    $("#contactNumber").on("input", restrictToDigits(10));

    // Friendly names for fields whose id doesn't read nicely as-is,
    // used only as a fallback when no <label for="..."> is found.
    const friendlyNames = {
        companyName: "Company Name",
        CustomerName: "Customer Name",
        CustomerMobileNumer: "Customer Mobile Number"
    };

    function getFieldLabel($field) {
        const $label = $('label[for="' + $field.attr("id") + '"]');
        if ($label.length) {
            // Strip any nested elements (e.g. the red "*" span) and just keep the text
            return $label.clone().children().remove().end().text().trim();
        }
        return friendlyNames[$field.attr("id")] || $field.attr("id");
    }

    function showMissingFieldAlert($field) {
        const label = getFieldLabel($field);
        Swal.fire({
            icon: "warning",
            title: label + " Required",
            text: "Please enter the " + label + ".",
            confirmButtonColor: "#0000AD"
        }).then(function () { $field.focus(); });
    }

    $("#btnSubmit").on("click", function (e) {
        // Guard: this same #btnSubmit id is also used on other forms
        // (e.g. Add Product). Only run this validation when the Add
        // Client form fields are actually present on the page.
        if (!$("#companyName").length) return;

        e.preventDefault();

        const mobilePattern = /^[0-9]{10}$/;
        const gstSelected = $radioYes.is(":checked");

        // 1. Generic pass: loop through every required field, top-to-bottom,
        //    and stop at the first one that's empty.
        const $requiredFields = $addClientForm.find("input[required], textarea[required], select[required]");
        for (let i = 0; i < $requiredFields.length; i++) {
            const $field = $($requiredFields[i]);
            const val = $field.val() ? $field.val().toString().trim() : "";
            if (!val) {
                showMissingFieldAlert($field);
                return;
            }
        }

        // 2. Mobile number format check (already confirmed non-empty above)
        const mobileNo = $("#CustomerMobileNumer").val().trim();
        if (!mobilePattern.test(mobileNo)) {
            Swal.fire({
                icon: "error",
                title: "Invalid Mobile No",
                text: "Please enter a valid 10-digit mobile number (digits only).",
                confirmButtonColor: "#0000AD"
            }).then(function () { $("#CustomerMobileNumer").focus(); });
            return;
        }

        // 3. GST No is only mandatory when GST = "Yes"
        const gstNo = $gstTextBox.val().trim();
        if (gstSelected && !gstNo) {
            Swal.fire({
                icon: "warning",
                title: "GST No Required",
                text: "You selected \"Yes\" for GST — please enter the GST No.",
                confirmButtonColor: "#0000AD"
            }).then(function () { $gstTextBox.focus(); });
            return;
        }

        // 4. All good — success
        const customerName = $("#CustomerName").val().trim();
        Swal.fire({
            icon: "success",
            title: "Client Added",
            text: "\"" + customerName + "\" has been saved successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $addClientForm[0].reset();
            $radioNo.prop("checked", true);
            applyGstToggle();
        });
    });

});
/* ---------------------------------------------------
   6. MOBILE BOTTOM NAV — highlight current page on load
   Compares each link's filename against the current
   page's filename so "active" (blue) always lands on
   the right item on page load, regardless of what's
   hardcoded in the HTML.
   --------------------------------------------------- */
var bottomNav = document.querySelector('.mobile-bottom-nav');
if (bottomNav) {
    var currentFile = location.pathname.split('/').pop().split('?')[0].toLowerCase() || 'index.html';

    bottomNav.querySelectorAll('a[href]').forEach(function (link) {
        link.classList.remove('active');

        var hrefFile = link.getAttribute('href').split('/').pop().split('?')[0].toLowerCase();
        if (hrefFile === currentFile) {
            link.classList.add('active');
        }
    });
}

/* ---------------------------------------------------
   7. MOBILE BOTTOM NAV — instant blue-on-tap
   Marks the tapped tab active immediately, before the
   page even finishes navigating, so there's no lag
   between tapping and seeing the blue highlight.
   --------------------------------------------------- */
if (bottomNav) {
    bottomNav.querySelectorAll('a.mnav-item, a.mnav-fab').forEach(function (link) {
        link.addEventListener('click', function () {
            bottomNav.querySelectorAll('.mnav-item, .mnav-fab').forEach(function (el) {
                el.classList.remove('active');
            });
            link.classList.add('active');
        });
    });
}