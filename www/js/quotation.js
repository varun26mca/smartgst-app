// =================================================================
// quotation.js — Quotation-module JS for pages that do NOT load
// dashboard.js
//
// Include this file on Quotation pages:
//   - addquote.html    (Add Quotation)
//   - viewquote.html   (Quotation Summary)
//
// Because dashboard.js is NOT loaded on these pages, this file also
// carries the shared chrome that used to live in dashboard.js:
// datepicker init, sidebar nav, My Account dropdown + Logout, the
// Profile / Change Password modals, and delete confirmation.
//
// It also consolidates scripts that were previously written INLINE
// in viewquote.html's <head>/<body> (confirmDelete, the Quotation
// Summary search filter, and the Quote preview/print/PDF modal) so
// there's a single source of truth instead of duplicated logic.
// If you're adopting this file, remove those inline <script> blocks
// from viewquote.html and load this file instead of dashboard.js.
//
// Section 3/4 (Add Quotation save + product-entry) are modeled on
// the same pattern used by addinvoicing.html / addpurchase.html,
// since addquote.html wasn't supplied — verify field ids match once
// you share that page, and I'll correct anything that doesn't.
// =================================================================


// ---------------------------------------------------------------
// 0) Date picker — SINGLE init point for all .datepicker fields
//    (Invoice Date, Start Date, End Date, etc.)
//    IMPORTANT: this must be the only place .datepicker() is called
//    on these pages — bootstrap-datepicker only honours the first
//    init call on an element.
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
// 0b) Sidebar navigation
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
// 0c) Sidebar navigation — show the page loader the moment a real
//     menu link is clicked. Requires js/loader.js loaded first;
//     no-ops safely if it isn't.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const navEl = document.querySelector("nav.mainnav");
    if (!navEl || typeof window.showPageLoader !== "function") return;

    navEl.querySelectorAll("a[href]").forEach(function (link) {
        const href = link.getAttribute("href");
        if (!href || href === "#" || link.classList.contains("has-submenu")) return;

        link.addEventListener("click", function () {
            window.showPageLoader();
        });
    });
});

// ---------------------------------------------------------------
// 0c-2) Table pagination — 15 rows per page by default
//       (the Sales Summary page sets window.ROWS_PER_PAGE = 10)
// ---------------------------------------------------------------
$(document).ready(function () {

    const $table = $("#tbleffect");
    const $pagination = $("#pagination");
    if (!$table.length || !$pagination.length || !$.fn.pagination) return;

    // Rows per page: 15 by default. A page can override it by setting
    // window.ROWS_PER_PAGE BEFORE this file loads (see js/salessummary.js).
    const itemsPerPage = parseInt(window.ROWS_PER_PAGE, 10) || 15;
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
// 0d) Logout + My Account dropdown
//
//     viewquote.html uses id="openModal" for the Logout link (same
//     as the Purchase view pages). addquote.html may use
//     "logoutBtn" instead (like the Add-X pages) — both are wired
//     up here so Logout works regardless of which id is present.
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
// 0e) Header profile button (mobile / top-right circle-user icon)
//     Toggles the #headerProfileMenu dropdown (Company Profile /
//     Change Password / Template Setting) open and closed.
// ---------------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
    const headerProfileBtn = document.getElementById('headerProfileBtn');
    const headerProfileMenu = document.getElementById('headerProfileMenu');

    if (headerProfileBtn && headerProfileMenu && !headerProfileBtn.dataset.bound) {
        headerProfileBtn.dataset.bound = 'true';

        headerProfileBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            headerProfileMenu.classList.toggle('show');
        });

        document.addEventListener('click', function (e) {
            if (!headerProfileMenu.contains(e.target) && e.target !== headerProfileBtn) {
                headerProfileMenu.classList.remove('show');
            }
        });
    }
});




// ---------------------------------------------------------------
// 1b) Quote preview / print / download-PDF popup (viewquote.html)
//
//     Consolidated from the inline script that used to live in
//     viewquote.html's <body>. Reuses the same #myModal popup as
//     the Ledger Book icon above. Only wires up if .QuotePreview
//     links exist on the page.
// ---------------------------------------------------------------
$(document).ready(function () {

    if (!$(".QuotePreview").length && !$("#modalPrintBtn").length) return;

    let currentQuoteId = null;

    function openQuotePopup(quoteId) {
        currentQuoteId = quoteId;
        const url = "previewquote.html?quote=" + encodeURIComponent(quoteId);

        $("#modalBody").load(url, function () {
            $("#myModal").modal("show");
        });
    }

    $(document).on("click", ".QuotePreview", function (e) {
        e.preventDefault();
        const quoteId = $(this).data("quote");
        openQuotePopup(quoteId);
    });

    $("#modalPrintBtn").on("click", function () {
        window.open("printquote.html?quote=" + encodeURIComponent(currentQuoteId), "_blank");
    });

    $("#modalPdfBtn").on("click", function () {
        window.open("downloadquote.html?quote=" + encodeURIComponent(currentQuoteId), "_blank");
    });

});


// --- Toggle show/hide password (eye icons) ---
// (kept as plain JS so it works even before jQuery-based handlers
// below run; harmless to run twice since it only toggles state)
document.querySelectorAll('.toggle-password').forEach(function (icon) {
    icon.addEventListener('click', function () {
        var targetId = icon.getAttribute('data-target');
        var input = document.getElementById(targetId);
        if (!input) return;
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        }
    });
});


$(document).ready(function () {

    // profileForm submit — supports both the richer #profileSuccessAlert
    // (Sales/Purchase pages) and this page's simpler #successAlert.
    $("#profileForm").on("submit", function (e) {
        e.preventDefault();

        const fullName = $("#userName").val().trim();
        const email = $("#userEmail").val().trim();
        const userMobile = $("#userMobile").val().trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobilePattern = /^[0-9]{10}$/;

        if (!fullName) { swAlert("warning", "Full Name Required", "Please enter your Full Name.", document.getElementById("userName")); return; }
        if (!email) { swAlert("warning", "Email Required", "Please enter your Email Address.", document.getElementById("userEmail")); return; }
        if (!emailPattern.test(email)) { swAlert("error", "Invalid Email", "Please enter a valid email address (e.g. name@example.com).", document.getElementById("userEmail")); return; }
        if (!userMobile) { swAlert("warning", "Mobile Number Required", "Please enter your Mobile Number.", document.getElementById("userMobile")); return; }
        if (!mobilePattern.test(userMobile)) { swAlert("error", "Invalid Mobile Number", "Please enter a valid 10-digit mobile number (digits only).", document.getElementById("userMobile")); return; }

        Swal.fire({
            icon: "success", title: "Profile Updated",
            text: "Your profile has been updated successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#profileSuccessAlert, #successAlert").fadeIn();
        });
    });

    // --- Change Password: the SINGLE submit handler for this form ---
    // (This replaces the old duplicate vanilla-JS handler that
    // referenced undefined variables like oldPasswordInput /
    // validateNewPassword() and would throw a ReferenceError.)
    $("#changePasswordForm").on("submit", function (e) {
        e.preventDefault();

        const oldPassword = $("#oldPassword").val();
        const newPassword = $("#newPassword").val();
        const confirmPassword = $("#confirmPassword").val();

        if (!oldPassword) { swAlert("warning", "Old Password Required", "Please enter your Old Password.", document.getElementById("oldPassword")); return; }
        if (!newPassword) { swAlert("warning", "New Password Required", "Please enter a New Password.", document.getElementById("newPassword")); return; }
        if (newPassword.length < 6) { swAlert("error", "Password Too Short", "New Password must be at least 6 characters long.", document.getElementById("newPassword")); return; }
        if (!confirmPassword) { swAlert("warning", "Confirm Password Required", "Please re-enter your New Password to confirm.", document.getElementById("confirmPassword")); return; }
        if (newPassword !== confirmPassword) { swAlert("error", "Passwords Do Not Match", "New Password and Confirm Password must be identical.", document.getElementById("confirmPassword")); return; }

        // TODO: replace this with your actual API call to change the password
        // e.g. fetch('/api/change-password', { method: 'POST', body: ... })

        Swal.fire({
            icon: "success", title: "Password Changed",
            text: "Your password has been updated successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#changePasswordForm")[0].reset();
            closeModal("#changePasswordModal");
        });
    });

    $(".toggle-password").on("click", function () {
        const targetInput = $("#" + $(this).data("target"));
        if (targetInput.attr("type") === "password") {
            targetInput.attr("type", "text");
            $(this).removeClass("fa-eye-slash").addClass("fa-eye");
        } else {
            targetInput.attr("type", "password");
            $(this).removeClass("fa-eye").addClass("fa-eye-slash");
        }
    });

    $("#addCustomerForm").on("submit", function (e) {
        e.preventDefault();

        const customerName = $("#customerName").val().trim();
        const mobileNo = $("#mobileNo").val().trim();
        const gstNo = $("#gstNo").val().trim();
        const city = $("#city").val().trim();
        const pinCode = $("#pinCode").val().trim();
        const state = $("#state").val().trim();
        const address = $("#address").val().trim();
        const mobilePattern = /^[0-9]{10}$/;

        if (!customerName) { swAlert("warning", "Customer Name Required", "Please enter the Customer Name.", document.getElementById("customerName")); return; }
        if (!mobileNo) { swAlert("warning", "Mobile No Required", "Please enter the Mobile No.", document.getElementById("mobileNo")); return; }
        if (!mobilePattern.test(mobileNo)) { swAlert("error", "Invalid Mobile No", "Please enter a valid 10-digit mobile number (digits only).", document.getElementById("mobileNo")); return; }

        const clientTbody = $("#clientTable tbody");
        if (clientTbody.length) {
            const rowIndex = clientTbody.find("tr").length + 1;
            const newRow = `
                <tr>
                    <td data-label="S.No">${rowIndex}</td>
                    <td data-label="Customer Name">${customerName}</td>
                    <td data-label="Mobile No">${mobileNo}</td>
                    <td data-label="GST No">${gstNo || "-"}</td>
                    <td data-label="City">${city || "-"}</td>
                    <td data-label="Pin Code">${pinCode || "-"}</td>
                    <td data-label="State">${state || "-"}</td>
                    <td data-label="Address">${address || "-"}</td>
                    <td data-label="Action">
                        <div class="icon-container">
                            <a href="#" class="Ladgerdelete"
                               onclick="confirmDelete(); return false;">
                                <i class="fa fa-trash" title="Delete"></i>
                            </a>
                        </div>
                    </td>
                </tr>`;
            clientTbody.append(newRow);
        }

        Swal.fire({
            icon: "success", title: "Customer Added Successfully!",
            text: '"' + customerName + '" has been added to the Client Summary.',
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#addCustomerForm")[0].reset();
            closeModal("#addnewCustomer");
        });
    });

    $("#addProductForm").on("submit", function (e) {
        e.preventDefault();

        const productCode = $("#productCode").val().trim();
        const hsnCode = $("#hsnCode").val().trim();
        const serialNumber = $("#serialNumber").val().trim();
        const unitPrice = $("#unitPrice").val().trim();
        const gstPercent = $("#gstPercent").val();
        const stockQuantity = $("#stockQuantity").val().trim();
        const productDescription = $("#productDescription").val().trim();

        if (!productCode) { swAlert("warning", "Product Code Required", "Please enter the Product Code.", document.getElementById("productCode")); return; }
        if (!hsnCode) { swAlert("warning", "HSN Code Required", "Please enter the HSN Code.", document.getElementById("hsnCode")); return; }
        if (!/^\d+$/.test(hsnCode)) { swAlert("error", "Invalid HSN Code", "HSN Code must contain numeric digits only.", document.getElementById("hsnCode")); return; }
        if (!unitPrice) { swAlert("warning", "Unit Price Required", "Please enter the Unit Price.", document.getElementById("unitPrice")); return; }
        if (isNaN(unitPrice) || Number(unitPrice) <= 0) { swAlert("error", "Invalid Unit Price", "Unit Price must be a number greater than 0.", document.getElementById("unitPrice")); return; }
        if (!gstPercent) { swAlert("warning", "GST % Required", "Please select the GST %.", document.getElementById("gstPercent")); return; }
        if (!productDescription) { swAlert("warning", "Product Description Required", "Please enter the Product Description.", document.getElementById("productDescription")); return; }

        const productTbody = $("#productTable tbody");
        if (productTbody.length) {
            const rowIndex = productTbody.find("tr").length + 1;
            const newRow = `
                <tr>
                    <td data-label="S.No">${rowIndex}</td>
                    <td data-label="Product Code">${productCode}</td>
                    <td data-label="HSN Code">${hsnCode}</td>
                    <td data-label="Serial Number">${serialNumber || "-"}</td>
                    <td data-label="Unit Price">₹${Number(unitPrice).toFixed(2)}</td>
                    <td data-label="GST %">${gstPercent}%</td>
                    <td data-label="Stock Quantity">${stockQuantity || "0"}</td>
                    <td data-label="Description">${productDescription}</td>
                    <td data-label="Action">
                        <div class="icon-container">
                            <a href="#" class="Ladgerdelete"
                               onclick="confirmDelete(); return false;">
                                <i class="fa fa-trash" title="Delete"></i>
                            </a>
                        </div>
                    </td>
                </tr>`;
            productTbody.append(newRow);
        }

        Swal.fire({
            icon: "success", title: "Product Added Successfully!",
            text: '"' + productCode + '" has been added to the Product List.',
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#addProductForm")[0].reset();
            closeModal("#addnewproduct");
        });
    });

});


// ---------------------------------------------------------------
// 2b) Delete confirmation
//     (consolidated — viewquote.html had this defined inline;
//     remove that inline copy if adopting this file)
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
// 3) Add Quotation form — Save (#btnAdd1) and Save & Print (#btnAdd2)
//
//    ASSUMPTION: modeled on addinvoicing.html / addpurchase.html —
//    #searchBox2 = Select Customer, #invoiceNo = Quotation No,
//    #financialYears, #invoiceDate = Quotation Date, #tbleffect =
//    item rows. Only wires up if #btnAdd1 exists on the page.
// ---------------------------------------------------------------
$(document).ready(function () {

    if (!$("#btnAdd1").length) return;

    $("#invoiceNo").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    $("#btnAdd1, #btnAdd2").on("click", function (e) {
        e.preventDefault();

        const isSaveAndPrint = $(this).attr("id") === "btnAdd2";

        const customer = $("#searchBox2").val().trim();
        const invoiceNo = $("#invoiceNo").val().trim();
        const finYear = $("#financialYears").val();
        const invoiceDate = $("#invoiceDate").val().trim();

        if (!customer) {
            Swal.fire({ icon: "warning", title: "Customer Required", text: "Please select or search for a Customer.", confirmButtonColor: "#0000AD" });
            $("#searchBox2").focus();
            return;
        }

        if (!invoiceNo) {
            Swal.fire({ icon: "warning", title: "Quotation No Required", text: "Please enter the Quotation No.", confirmButtonColor: "#0000AD" });
            $("#invoiceNo").focus();
            return;
        }
        if (!/^\d+$/.test(invoiceNo)) {
            Swal.fire({ icon: "error", title: "Invalid Quotation No", text: "Quotation No must contain numeric digits only.", confirmButtonColor: "#0000AD" });
            $("#invoiceNo").focus();
            return;
        }

        if (!finYear) {
            Swal.fire({ icon: "warning", title: "Financial Year Required", text: "Please select the Financial Year.", confirmButtonColor: "#0000AD" });
            $("#financialYears").focus();
            return;
        }

        if (!invoiceDate) {
            Swal.fire({ icon: "warning", title: "Quotation Date Required", text: "Please select the Quotation Date.", confirmButtonColor: "#0000AD" });
            $("#invoiceDate").focus();
            return;
        }

        if ($("#tbleffect tbody tr").length === 0) {
            Swal.fire({ icon: "warning", title: "No Items Added", text: "Please add at least one product to the quotation before saving.", confirmButtonColor: "#0000AD" });
            $("#searchBox").focus();
            return;
        }

        Swal.fire({
            icon: "success", title: "Quotation Saved!",
            text: "Quotation No " + invoiceNo + " has been " +
                (isSaveAndPrint ? "saved and sent to print" : "saved") + " successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            if (isSaveAndPrint) {
                const printUrl = "printquote.html?quote=" + encodeURIComponent(invoiceNo);
                window.open(printUrl, "_blank");
            }
            resetQuoteForm();
        });
    });

    function resetQuoteForm() {
        $("#searchBox2").val("");
        $("#autoCompleteList2").empty();

        $("#invoiceNo").val("");
        $("#financialYears").val("25-26");
        $("#invoiceDate").val("");

        $("#searchBox").val("");
        $("#autoCompleteprodcode").empty();
        $("#txtunitprice").val("");
        $("#txtqty").val("");
        $("#drpGSTRate").val("0.00");
        $("#drpDiscount").val("0.00");

        $("#tbleffect tbody").empty();
        $("#tbltaxeffect tbody").empty();

        $("#lblsubtotal").text("₹0.00");
        $("#lblcst").text("CGST: ₹0.00");
        $("#lblsgst").text("SGST: ₹0.00");
        $("#lblIgst").text("IGST: ₹0.00");
        $("#lblgrandgstamount").text("₹0.00");
        $("#lblnetpay").text("₹0.00");
        $("#lblroundedOff").text("₹0.00");
        $("#lbldiscountamount").text("₹0.00");

        const noteEditor = window.tinymce ? tinymce.get("proddescription") : null;
        if (noteEditor) {
            noteEditor.setContent("");
        } else {
            $("#proddescription").val("");
        }

        $("#searchBox2").focus();
    }

});


// ---------------------------------------------------------------
// 4) Add Quotation — product-entry "Add" button (#btnAdd)
//    Same assumption as section 3.
// ---------------------------------------------------------------
$(document).ready(function () {

    if (!$("#btnAdd").length || $("#btnAdd").closest("form").length === 0) return;

    // Unit Price — digits and a single decimal point only
    $("#txtunitprice").on("input", function () {
        let val = this.value.replace(/[^0-9.]/g, "");
        const firstDot = val.indexOf(".");
        if (firstDot !== -1) {
            val = val.slice(0, firstDot + 1) + val.slice(firstDot + 1).replace(/\./g, "");
        }
        this.value = val;
    });

    // Quantity — whole numbers only
    $("#txtqty").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    $("#btnAdd").on("click", function (e) {
        e.preventDefault();

        const customer = $("#searchBox2").val().trim();
        const productCode = $("#searchBox").val().trim();
        const unitPrice = $("#txtunitprice").val().trim();
        const qty = $("#txtqty").val().trim();
        const gstRate = $("#drpGSTRate").val();
        const discount = $("#drpDiscount").val();

        if (!customer) {
            Swal.fire({ icon: "warning", title: "Customer Required", text: "Please select a Customer before adding a product.", confirmButtonColor: "#0000AD" });
            $("#searchBox2").focus();
            return;
        }

        if (!productCode) {
            Swal.fire({ icon: "warning", title: "Product Code Required", text: "Please select or enter a Product Code.", confirmButtonColor: "#0000AD" });
            $("#searchBox").focus();
            return;
        }

        if (!unitPrice) {
            Swal.fire({ icon: "warning", title: "Unit Price Required", text: "Please enter the Unit Price.", confirmButtonColor: "#0000AD" });
            $("#txtunitprice").focus();
            return;
        }
        if (isNaN(unitPrice) || Number(unitPrice) <= 0) {
            Swal.fire({ icon: "error", title: "Invalid Unit Price", text: "Unit Price must be a number greater than 0.", confirmButtonColor: "#0000AD" });
            $("#txtunitprice").focus();
            return;
        }

        if (!qty) {
            Swal.fire({ icon: "warning", title: "Quantity Required", text: "Please enter the Quantity.", confirmButtonColor: "#0000AD" });
            $("#txtqty").focus();
            return;
        }
        if (isNaN(qty) || Number(qty) <= 0) {
            Swal.fire({ icon: "error", title: "Invalid Quantity", text: "Quantity must be a number greater than 0.", confirmButtonColor: "#0000AD" });
            $("#txtqty").focus();
            return;
        }

        const priceNum = Number(unitPrice);
        const qtyNum = Number(qty);
        const gstPct = Number(gstRate) || 0;
        const discPct = Number(discount) || 0;

        const baseAmount = priceNum * qtyNum;
        const discountAmt = baseAmount * (discPct / 100);
        const taxableAmount = baseAmount - discountAmt;
        const gstAmt = taxableAmount * (gstPct / 100);
        const lineTotal = (taxableAmount + gstAmt).toFixed(2);

        const itemsTbody = $("#tbleffect tbody");
        const rowIndex = itemsTbody.find("tr").length + 1;

        const newRow = `
            <tr>
                <td data-label="S.No">${rowIndex}</td>
                <td data-label="Description">${productCode}</td>
                <td data-label="HSN Code">-</td>
                <td data-label="Unit Price">${priceNum.toFixed(2)}</td>
                <td data-label="Unit">No's</td>
                <td data-label="Qty">${qtyNum}</td>
                <td data-label="Discount">${discPct.toFixed(2)}</td>
                <td data-label="GST">${gstPct.toFixed(2)}</td>
                <td data-label="Amount">${lineTotal}</td>
                <td data-label="Action">
                    <div class="icon-container">
                        <a href="#" class="Ladgerdelete" onclick="confirmDelete(); return false;">
                            <i class="fa fa-trash" title="Delete"></i>
                        </a>
                    </div>
                </td>
            </tr>`;
        itemsTbody.append(newRow);

        $("#searchBox").val("");
        $("#txtunitprice").val("");
        $("#txtqty").val("");
        $("#drpGSTRate").val("0.00");
        $("#drpDiscount").val("0.00");
        $("#searchBox").focus();
    });

});


// ---------------------------------------------------------------
// 5) Quotation Summary search filter (viewquote.html)
//
//    Consolidated from the inline script that used to live in
//    viewquote.html's <head>. Filters #tbleffect rows by Customer
//    Name, Status, Quotation ID, and Start/End Date range. Only
//    wires up if #btnSearch exists on the page.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const searchBtn = document.getElementById("btnSearch");
    if (!searchBtn) return;

    const searchCustomerName = document.getElementById("searchBoxCustomerName");
    const searchStatus = document.getElementById("searchBoxStatus");
    const searchQuotationId = document.getElementById("searchBoxQuotationId");
    const searchStartDate = document.getElementById("startDate");
    const searchEndDate = document.getElementById("endDate");
    const tableRows = document.querySelectorAll("#tbleffect tbody tr");

    function parseDMY(str) {
        if (!str) return null;
        const parts = str.trim().split("-");
        if (parts.length !== 3) return null;
        return new Date(parts[2], parts[1] - 1, parts[0]);
    }

    function applyFilter() {
        const nameVal = searchCustomerName ? searchCustomerName.value.trim().toLowerCase() : "";
        const statusVal = searchStatus ? searchStatus.value.trim().toLowerCase() : "";
        const idVal = searchQuotationId ? searchQuotationId.value.trim().toLowerCase() : "";
        const startVal = searchStartDate ? parseDMY(searchStartDate.value) : null;
        const endVal = searchEndDate ? parseDMY(searchEndDate.value) : null;

        tableRows.forEach(function (row) {
            const cells = row.querySelectorAll("td");
            const customerName = cells[1] ? cells[1].textContent.trim().toLowerCase() : "";
            const quotationId = cells[2] ? cells[2].textContent.trim().toLowerCase() : "";
            const quotationDate = parseDMY(cells[3] ? cells[3].textContent.trim() : "");
            const status = cells[6] ? cells[6].textContent.trim().toLowerCase() : "";

            const matchesName = !nameVal || customerName.indexOf(nameVal) !== -1;
            const matchesId = !idVal || quotationId.indexOf(idVal) !== -1;
            const matchesStatus = !statusVal || status.indexOf(statusVal) !== -1;
            const matchesStart = !startVal || (quotationDate && quotationDate >= startVal);
            const matchesEnd = !endVal || (quotationDate && quotationDate <= endVal);

            row.style.display = (matchesName && matchesId && matchesStatus && matchesStart && matchesEnd) ? "" : "none";
        });
    }

    searchBtn.addEventListener("click", function (event) {
        event.preventDefault();
        applyFilter();
    });

    [searchCustomerName, searchStatus, searchQuotationId].forEach(function (input) {
        if (!input) return;
        input.addEventListener("keyup", function (event) {
            if (event.key === "Enter") applyFilter();
        });
    });

    document.querySelectorAll(".ledger-link").forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            window.open("clientledger.html", "_blank");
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


(function () {
    function closeAllDropdowns() {
        document.querySelectorAll('.salesdropdown-content.show').forEach(function (dd) {
            dd.classList.remove('show');
        });
        document.querySelectorAll('.salesdropbtn.active').forEach(function (btn) {
            btn.classList.remove('active');
        });
    }

    function positionDropdown(btn, dropdown) {
        const rect = btn.getBoundingClientRect();

        // Match dropdown width to the button's width
        dropdown.style.width = rect.width + 'px';

        const menuWidth = dropdown.offsetWidth || 200;
        // Right-align the menu to the button, but keep it on-screen
        let left = rect.right - menuWidth;
        if (left < 8) left = 8;
        if (left + menuWidth > window.innerWidth - 9) {
            left = window.innerWidth - menuWidth - 9;
        }

        let top = rect.bottom + 4;
        // If there's not enough room below, open upward instead
        const menuHeight = dropdown.offsetHeight || 200;
        if (top + menuHeight > window.innerHeight - 8) {
            top = rect.top - menuHeight - 4;
        }

        dropdown.style.left = left + 'px';
        dropdown.style.top = top + 'px';
    }

    document.addEventListener('click', function (e) {
        const clickedBtn = e.target.closest('.salesdropbtn');

        // Close every open dropdown except the one just clicked
        document.querySelectorAll('.salesdropdown-content.show').forEach(function (dd) {
            const ownerBtn = dd.previousElementSibling;
            if (!clickedBtn || ownerBtn !== clickedBtn) {
                dd.classList.remove('show');
                if (ownerBtn) ownerBtn.classList.remove('active');
            }
        });

        if (clickedBtn) {
            const dropdown = clickedBtn.nextElementSibling;
            if (dropdown && dropdown.classList.contains('salesdropdown-content')) {
                const isOpening = !dropdown.classList.contains('show');
                dropdown.classList.toggle('show');
                clickedBtn.classList.toggle('active');
                if (isOpening) {
                    // Make it visible first so offsetWidth/offsetHeight are accurate, then position it
                    positionDropdown(clickedBtn, dropdown);
                }
            }
        }
    });

    // Reposition (by closing) the open dropdown if the window scrolls or resizes
    window.addEventListener('scroll', closeAllDropdowns, true);
    window.addEventListener('resize', closeAllDropdowns);

    // Close dropdown on Escape key
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeAllDropdowns();
        }
    });
})();




// ---------------------------------------------------------------
// 5b) Quotation Summary — status filter tabs (All / Pending /
//     Paid / Cancelled / Draft). Only wires up if .finalbtn-add
//     buttons with [data-status] exist on the page (viewquote.html).
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const statusTabs = document.querySelectorAll(".finalbtn-add[data-status]");
    if (!statusTabs.length) return;

    const tableRows = document.querySelectorAll("#tbleffect tbody tr");
    const searchStatusSelect = document.getElementById("searchBoxStatus");

    function filterByStatus(status) {
        tableRows.forEach(function (row) {
            const cells = row.querySelectorAll("td");
            const rowStatus = cells[6] ? cells[6].textContent.trim().toLowerCase() : "";
            row.style.display = (status === "all" || rowStatus === status) ? "" : "none";
        });
    }

    statusTabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            statusTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            const status = tab.getAttribute("data-status");
            filterByStatus(status);

            if (searchStatusSelect) {
                searchStatusSelect.value = status === "all" ? "" : status;
            }
        });
    });

});


$("#addAdditionalDescriptionForm").on("submit", function (e) {
    e.preventDefault();

    const $editor = $("#additionalDescription");
    const description = $editor.html().trim();
    const plainText = $editor.text().trim();

    if (!plainText) {
        swAlert("warning", "Description Required", "Please enter the additional description.", document.getElementById("additionalDescription"));
        return;
    }

    const today = new Date();
    const dd = String(today.getDate()).padStart(2, "0");
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const yyyy = today.getFullYear();
    const formattedDate = `${dd}-${mm}-${yyyy}`;

    const noteRow = `
            <div class="additional-note-item">
                <span class="note-date">${formattedDate}</span>
                <span class="note-text">${description}</span>
            </div>`;

    $("#productAdditionalNotes").append(noteRow);

    Swal.fire({
        icon: "success", title: "Description Added",
        text: "Additional description has been added successfully.",
        confirmButtonColor: "#0000AD"
    }).then(function () {
        $editor.html("");
        closeModal("#addAdditionalDescription");
    });
});



function openPrintPage() {

    var printContent = document.getElementById("printArea").innerHTML;

    // Open a new window
    var printWindow = window.open('', '_blank');

    // Write the content into the new window
    printWindow.document.write(`
    <html>
    <head>
    <title>Print Page</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="../css/popupmodel.css" rel="stylesheet" />
    <style>
    @media screen {
                                                                    * {
                                                                        - webkit - print - color - adjust: exact;
                                                                    }
                                                                    }

    @media print {
                                                                    * {
                                                                        - webkit - print - color - adjust: exact;
                                                                    }
    </style>
    </head>
    <body>
    <div>
    ${printContent}
    </div>
    <script>
    window.onload = function() {
    window.print();
    window.close();

                                                        };
    <\/script>
    </body>
    </html>
    `);

    printWindow.document.close(); // Close document writing

    // Remove print area content from the current page
    //document.getElementById("printArea").innerHTML = "";

    //var modal = bootstrap.Modal.getInstance(document.getElementById('myModal'));
    //modal.hide();
}

// ---------------------------------------------------------------
// 5) Quotation Summary search filter (viewquote.html)
//    - All fields are mandatory (SweetAlert on missing/invalid input)
//    - Search filters the table, then clears all the fields
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const searchBtn = document.getElementById("btnSearch");
    if (!searchBtn) return;

    const searchCustomerName = document.getElementById("searchBoxCustomerName");
    const searchStatus = document.getElementById("searchBoxStatus");
    const searchQuotationId = document.getElementById("searchBoxQuotationId");
    const searchStartDate = document.getElementById("startDate");
    const searchEndDate = document.getElementById("endDate");
    const tableRows = document.querySelectorAll("#tbleffect tbody tr");

    const REQUIRED_FIELDS = [
        { el: searchCustomerName, title: "Customer Name Required", text: "Please select or type a Customer Name." },
        { el: searchStatus, title: "Status Required", text: "Please select a Status." },
        { el: searchQuotationId, title: "Quotation ID Required", text: "Please select or type a Quotation ID." },
        { el: searchStartDate, title: "Start Date Required", text: "Please select the Start Date." },
        { el: searchEndDate, title: "End Date Required", text: "Please select the End Date." }
    ];

    function parseDMY(str) {
        if (!str) return null;
        const parts = str.trim().split("-");
        if (parts.length !== 3) return null;
        return new Date(parts[2], parts[1] - 1, parts[0]);
    }

    function showAlert(icon, title, text, focusEl) {
        Swal.fire({
            icon: icon,
            title: title,
            text: text,
            confirmButtonColor: "#0000AD"
        }).then(function () {
            if (focusEl) focusEl.focus();
        });
    }

    function validateSearch() {
        for (const field of REQUIRED_FIELDS) {
            if (field.el && !field.el.value.trim()) {
                showAlert("warning", field.title, field.text, field.el);
                return false;
            }
        }

        const startVal = parseDMY(searchStartDate.value);
        const endVal = parseDMY(searchEndDate.value);
        if (startVal && endVal && endVal < startVal) {
            showAlert("error", "Invalid Date Range", "End Date cannot be earlier than Start Date.", searchEndDate);
            return false;
        }

        return true;
    }

    // Filters the rows and returns how many are visible
    function applyFilter() {
        const nameVal = searchCustomerName.value.trim().toLowerCase();
        const statusVal = searchStatus.value.trim().toLowerCase();
        const idVal = searchQuotationId.value.trim().toLowerCase();
        const startVal = parseDMY(searchStartDate.value);
        const endVal = parseDMY(searchEndDate.value);

        let visibleCount = 0;

        tableRows.forEach(function (row) {
            const cells = row.querySelectorAll("td");
            const customerName = cells[1] ? cells[1].textContent.trim().toLowerCase() : "";
            const quotationId = cells[2] ? cells[2].textContent.trim().toLowerCase() : "";
            const quotationDate = parseDMY(cells[3] ? cells[3].textContent.trim() : "");
            const status = cells[6] ? cells[6].textContent.trim().toLowerCase() : "";

            const matchesName = !nameVal || customerName.indexOf(nameVal) !== -1;
            const matchesId = !idVal || quotationId.indexOf(idVal) !== -1;
            const matchesStatus = !statusVal || status.indexOf(statusVal) !== -1;
            const matchesStart = !startVal || (quotationDate && quotationDate >= startVal);
            const matchesEnd = !endVal || (quotationDate && quotationDate <= endVal);

            const show = matchesName && matchesId && matchesStatus && matchesStart && matchesEnd;
            row.style.display = show ? "" : "none";
            if (show) visibleCount++;
        });

        return visibleCount;
    }

    // Empties every search field and its suggestion dropdown
    function clearFields() {
        [searchCustomerName, searchStatus, searchQuotationId, searchStartDate, searchEndDate].forEach(function (el) {
            if (el) el.value = "";
        });

        ["autoCompleteListCustomerName", "autoCompleteListStatus", "autoCompleteListQuotationId"].forEach(function (id) {
            const list = document.getElementById(id);
            if (list) list.innerHTML = "";
        });

        // Reset the datepicker's internal date so it doesn't re-fill the field
        if (window.jQuery && jQuery.fn.datepicker) {
            jQuery("#startDate, #endDate").datepicker("clearDates");
        }
    }

    function handleSearch() {
        if (!validateSearch()) return;   // missing/invalid input: fields stay so the user can fix them

        const count = applyFilter();

        // Always clear the fields once a valid search has run
        clearFields();

        if (count === 0) {
            showAlert("info", "No Records Found", "No quotations match the selected details.", searchCustomerName);
        }
    }

    searchBtn.addEventListener("click", function (event) {
        event.preventDefault();
        handleSearch();
    });

    [searchCustomerName, searchStatus, searchQuotationId].forEach(function (input) {
        if (!input) return;
        input.addEventListener("keyup", function (event) {
            if (event.key === "Enter") handleSearch();
        });
    });

    document.querySelectorAll(".ledger-link").forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            window.open("clientledger.html", "_blank");
        });
    });

});