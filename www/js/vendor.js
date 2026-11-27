// =================================================================
// vendor.js — self-contained JS for viewvendor.html & addvendor.html
//
// dashboard.js is NOT included on these two pages, so everything
// they need lives here instead: sidebar navigation (click accordion
// + hover flyout when collapsed), the "My Account" dropdown, the
// shared Profile modal, the delete-confirmation dialog, the
// invoice/ledger preview modal, the Add Vendor form validation, the
// Vendor Summary search box + customer autocomplete, the ledger
// print link, and the vendor table's pagination/filter/sort.
//
// Include on both pages like this (single script tag):
//   <script src="js/vendor.js"></script>
// =================================================================


// ---------------------------------------------------------------
// 1) Sidebar navigation — mobile drawer, collapse/expand, submenus
//    (click-to-toggle accordion when expanded, hover-intent flyout
//    when collapsed on desktop)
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

    // ---- Submenu handling ----
    // Expanded sidebar: click-to-toggle accordion (inline).
    // Collapsed sidebar: hover-intent flyout, positioned via JS so it
    // always lines up beside the hovered item.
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

            // Close sibling menus at the same level
            Array.from(parentLi.parentElement.children).forEach(function (sibling) {
                if (sibling !== parentLi) sibling.classList.remove("open");
            });

            parentLi.classList.toggle("open", !isOpen);
        });

        // Hover-intent: works for the collapsed (flyout) sidebar state, so
        // mouse-over reliably opens the submenu and gives enough time to
        // move the cursor into it.
        let hideTimer = null;

        function openFlyout() {
            if (nav.classList.contains("collapsed") && window.innerWidth > 768) {
                clearTimeout(hideTimer);
                const rect = parentLi.getBoundingClientRect();
                submenu.style.left = rect.right + "px";
                submenu.style.top = rect.top + "px";
                submenu.classList.add("flyout-open");
            }
        }

        function scheduleClose() {
            hideTimer = setTimeout(function () {
                submenu.classList.remove("flyout-open");
                submenu.style.left = "";
                submenu.style.top = "";
            }, 300);
        }

        parentLi.addEventListener("mouseenter", openFlyout);
        parentLi.addEventListener("mouseleave", scheduleClose);
        submenu.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
        submenu.addEventListener("mouseleave", scheduleClose);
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
// 4) Shared modal: Profile
//    Mandatory-field validation uses SweetAlert2, and success
//    shows a SweetAlert2 popup instead of only the inline div.
// ---------------------------------------------------------------
$(document).ready(function () {

    function openModal(id) { $(id).fadeIn(); }
    function closeModal(id) { $(id).fadeOut(); }

    function firstMissingField(fields) {
        for (const f of fields) {
            if (!f.value || !f.value.trim()) return f.label;
        }
        return null;
    }

    $("#profile-link").on("click", function (e) {
        e.preventDefault();
        $("#successAlert").hide();
        openModal("#profileModal");
    });

    $(".close-btn").on("click", function () {
        closeModal("#profileModal");
    });

    $(window).on("click", function (event) {
        if ($(event.target).is("#profileModal")) closeModal("#profileModal");
    });

    $("#profileForm").on("submit", function (e) {
        e.preventDefault();
        $("#successAlert").hide();

        const missing = firstMissingField([
            { value: $("#userName").val(), label: "Full Name" },
            { value: $("#userEmail").val(), label: "Email address" },
            { value: $("#userMobile").val(), label: "Mobile Number" }
        ]);

        if (missing) {
            Swal.fire({
                icon: "warning",
                title: "Mandatory Field Missing",
                text: `Please fill in the "${missing}" field before submitting.`,
                confirmButtonColor: "#0000AD"
            });
            return;
        }

        Swal.fire({
            icon: "success",
            title: "Added Successfully!",
            text: "Profile details have been saved.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            closeModal("#profileModal");
        });

        $("#profileForm")[0].reset();
    });

});


// ---------------------------------------------------------------
// 5) Delete confirmation (used by viewvendor.html row-delete icons)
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
// 6) Vendor Summary — top search box (name + financial year) with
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
// 7) #searchBox2 autocomplete (Vendor Summary "Select Customer"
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
// 9) Vendor table pagination + per-column filter/sort
//    (#tbleffect / #pagination on the Vendor Summary page)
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
// 10) Add Vendor page (addvendor.html) — GST toggle, mobile-digit
//     restriction, and full form validation on #btnSubmit
//
//     FIXED: this used to look for "#companyName" — but that id
//     belongs to a <div> in the sidebar (id="companyNameDisplay" now),
//     while the actual Company Name input on this form is
//     "#vendorCompanyName". Because of that mismatch,
//     `.closest("form")` never found the form, so the whole block
//     returned early and #btnSubmit never got a click handler at
//     all — that's why no SweetAlert (mandatory or otherwise) ever
//     appeared.
// ---------------------------------------------------------------
$(document).ready(function () {

    const $companyNameField = $("#vendorCompanyName");
    const $gstTextBox = $("#gstTextBox");
    const $gstRequiredMark = $("#gstRequiredMark");
    const $radioYes = $("#radioYes");
    const $radioNo = $("#radioNo");
    const $addVendorForm = $companyNameField.length ? $companyNameField.closest("form") : $();

    if (!$addVendorForm.length) return;

    function applyGstToggle() {
        if ($radioYes.is(":checked")) {
            $gstTextBox.prop("disabled", false);
            $gstTextBox.prop("required", true);
            $gstRequiredMark.show();
            $gstTextBox.focus();
        } else {
            $gstTextBox.prop("disabled", true);
            $gstTextBox.prop("required", false);
            $gstTextBox.val("");
            $gstRequiredMark.hide();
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

    $("#btnSubmit").on("click", function (e) {
        // Guard: this same #btnSubmit id is also used on other forms
        // (e.g. Add Product). Only run this validation when the Add
        // Vendor form fields are actually present on the page.
        if (!$companyNameField.length) return;

        e.preventDefault();

        const companyName = $companyNameField.val().trim();
        const customerName = $("#CustomerName").val().trim();
        const mobileNo = $("#CustomerMobileNumer").val().trim();
        const gstSelected = $radioYes.is(":checked");
        const gstNo = $gstTextBox.val().trim();
        const mobilePattern = /^[0-9]{10}$/;

        if (!companyName) {
            Swal.fire({ icon: "warning", title: "Company Name Required", text: "Please enter the Company Name.", confirmButtonColor: "#0000AD" }).then(function () { $companyNameField.focus(); });
            return;
        }

        if (!customerName) {
            Swal.fire({ icon: "warning", title: "Customer Name Required", text: "Please enter the Customer Name.", confirmButtonColor: "#0000AD" }).then(function () { $("#CustomerName").focus(); });
            return;
        }

        if (!mobileNo) {
            Swal.fire({ icon: "warning", title: "Mobile No Required", text: "Please enter the Customer Mobile Number.", confirmButtonColor: "#0000AD" }).then(function () { $("#CustomerMobileNumer").focus(); });
            return;
        }

        if (!mobilePattern.test(mobileNo)) {
            Swal.fire({ icon: "error", title: "Invalid Mobile No", text: "Please enter a valid 10-digit mobile number (digits only).", confirmButtonColor: "#0000AD" }).then(function () { $("#CustomerMobileNumer").focus(); });
            return;
        }

        if (gstSelected && !gstNo) {
            Swal.fire({ icon: "warning", title: "GST No Required", text: "You selected \"Yes\" for GST — please enter the GST No.", confirmButtonColor: "#0000AD" }).then(function () { $gstTextBox.focus(); });
            return;
        }

        Swal.fire({
            icon: "success", title: "Vendor Added",
            text: "\"" + customerName + "\" has been saved successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $addVendorForm[0].reset();
            $radioNo.prop("checked", true);
            applyGstToggle();
        });
    });

});