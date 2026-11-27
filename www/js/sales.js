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
// 0d) Logout + My Account dropdown
//
//     NOTE: viewpayments.html and payableresipt.html currently use
//     id="openModal" for the Logout link instead of id="logoutBtn"
//     (addpurchase.html / debitnote.html use "logoutBtn" like the
//     Sales pages). Both are wired up here so Logout works
//     regardless of which id a given page uses.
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
// 1) Invoice / Ledger preview modal (#myModal / #modalBody) and
//    Print Ledger buttons — used by the print/ledger icons on
//    viewpayments.html and payableresipt.html.
// ---------------------------------------------------------------
$(document).ready(function () {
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
});


// ---------------------------------------------------------------
// 1b) GENERIC popup handling for the plain ".modal" popups
//     (#addnewCustomer, #addnewproduct, and any future ones built
//     the same way).
//
//     WHY THIS WAS ADDED: previously only #profileModal and
//     #changePasswordModal had open/close wiring. #addnewCustomer
//     and #addnewproduct had no JS opening them, and the old
//     ".close-btn" click handler further down this file was
//     hardcoded to only close #profileModal / #changePasswordModal
//     — so the "×" on Add New Customer / Add New Product did
//     nothing. This block:
//       - opens #addnewCustomer when "+ Add New Customer" is clicked
//       - opens #addnewproduct when "+ Add New Product" is clicked
//       - closes whichever modal a "×" belongs to (works for ANY
//         .modal, current or future, not just two hardcoded ids)
//       - closes on outside click and on Escape
// ---------------------------------------------------------------
$(document).ready(function () {

    function openPopup(modalSelector) {
        $(modalSelector).fadeIn();
    }

    function closePopup($modal) {
        $modal.fadeOut();
    }

    // Open "Add New Customer"
    $(document).on("click", "#addnewcustomer-link", function (e) {
        e.preventDefault();
        openPopup("#addnewCustomer");
    });

    // Open "Add New Product"
    $(document).on("click", "#addnewproduct-link", function (e) {
        e.preventDefault();
        openPopup("#addnewproduct");
    });

    // GENERIC close: works for every ".modal .close-btn", including
    // #addnewCustomer, #addnewproduct, #profileModal, #changePasswordModal.
    $(document).on("click", ".modal .close-btn", function () {
        closePopup($(this).closest(".modal"));
    });

    // Close when clicking the dark backdrop outside .modal-content
    $(document).on("click", ".modal", function (event) {
        if ($(event.target).is(".modal")) {
            closePopup($(this));
        }
    });

    // Close the topmost visible .modal on Escape
    $(document).on("keydown", function (e) {
        if (e.key === "Escape" || e.keyCode === 27) {
            $(".modal:visible").each(function () {
                closePopup($(this));
            });
        }
    });

});


// ---------------------------------------------------------------
// 2) Reusable SweetAlert validation helper
//
//    swAlert(type, title, text, focusEl) shows a SweetAlert popup
//    naming the field and the problem, then (once the user
//    dismisses it) refocuses the offending input so they can fix
//    it immediately. type is "warning" (missing/required field) or
//    "error" (value present but invalid).
// ---------------------------------------------------------------
function swAlert(type, title, text, focusEl) {
    Swal.fire({
        icon: type,
        title: title,
        text: text,
        confirmButtonColor: type === "error" ? "#d33" : "#0000AD",
        confirmButtonText: "OK"
    }).then(function () {
        if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
    });
}


// ---------------------------------------------------------------
// 2b) Add New Customer modal + Add New Product modal — mandatory
//     field validation on submit.
//
//     FIX: this page's "Add New Customer" modal uses
//     <form id="addCustomerForm"> with fields #customerName,
//     #mobileNo, #gstNo, #city, #pinCode, #companystate, #address
//     (see #addnewCustomer in the HTML) — NOT #addVendorForm /
//     #vendorName / etc.
//
//     BUG FIXED HERE: the State dropdown's real id in the HTML is
//     "companystate" (<select id="companystate" name="State">),
//     but this code used to read "#state", which doesn't exist on
//     the page. $("#state").val() returned undefined, and calling
//     .trim() on undefined threw a JavaScript error — which
//     silently aborted the whole submit handler BEFORE any of the
//     mandatory-field SweetAlert checks below could run. That's
//     why "Add Customer" appeared to do nothing. Fixed by reading
//     "#companystate" and guarding against no selection.
//
//     Any missing required field (Customer Name, Mobile No) now
//     pops a SweetAlert naming exactly that field, and focuses it.
// ---------------------------------------------------------------
$(document).ready(function () {

    // ---- Add New Customer ----
    $("#addCustomerForm").on("submit", function (e) {
        e.preventDefault();

        const customerName = $("#customerName").val().trim();
        const mobileNo = $("#mobileNo").val().trim();
        const gstNo = $("#gstNo").val().trim();
        const city = $("#city").val().trim();
        const pinCode = $("#pinCode").val().trim();
        const state = $("#companystate").val() ? $("#companystate").val().trim() : "";
        const address = $("#address").val().trim();
        const mobilePattern = /^[0-9]{10}$/;

        if (!customerName) {
            swAlert("warning", "Customer Name Required", "Please enter the Customer Name.", document.getElementById("customerName"));
            return;
        }
        if (!mobileNo) {
            swAlert("warning", "Mobile No Required", "Please enter the Mobile No.", document.getElementById("mobileNo"));
            return;
        }
        if (!mobilePattern.test(mobileNo)) {
            swAlert("error", "Invalid Mobile No", "Please enter a valid 10-digit mobile number (digits only).", document.getElementById("mobileNo"));
            return;
        }

        // Append to a customer table if one exists on this page (harmless no-op otherwise)
        const customerTbody = $("#customerTable tbody");
        if (customerTbody.length) {
            const rowIndex = customerTbody.find("tr").length + 1;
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
            customerTbody.append(newRow);
        }

        Swal.fire({
            icon: "success", title: "Customer Added Successfully!",
            text: '"' + customerName + '" has been added.',
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#addCustomerForm")[0].reset();
            $("#addnewCustomer").fadeOut();
        });
    });

    // ---- Add New Product ----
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
            $("#addnewproduct").fadeOut();
        });
    });

});


// ---------------------------------------------------------------
// 2c) Delete confirmation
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
// 3) Add Purchase / Debit Note form — Save (#btnAdd1) and
//    Save & Print (#btnAdd2)
//
//    HEADS-UP: on debitnote.html, #searchBox2 is "Select Invoice
//    No.", not the Vendor field (Vendor is #searchBox1 there) — so
//    the "Vendor Required" message below will actually be checking
//    Select Invoice No. on that page. This mirrors the same known
//    mismatch already present on creditnote.html and hasn't been
//    changed here; let me know if you'd like it corrected.
// ---------------------------------------------------------------
$(document).ready(function () {

    $("#invoiceNo").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    $("#btnAdd1, #btnAdd2").on("click", function (e) {
        e.preventDefault();

        const isSaveAndPrint = $(this).attr("id") === "btnAdd2";

        const vendor = $("#searchBox2").val().trim();
        const invoiceNo = $("#invoiceNo").val().trim();
        const finYear = $("#financialYears").val();
        const invoiceDate = $("#invoiceDate").val().trim();

        if (!vendor) {
            Swal.fire({ icon: "warning", title: "Vendor Required", text: "Please select or search for a Vendor.", confirmButtonColor: "#0000AD" });
            $("#searchBox2").focus();
            return;
        }

        if (!invoiceNo) {
            Swal.fire({ icon: "warning", title: "Invoice No Required", text: "Please enter the Invoice No.", confirmButtonColor: "#0000AD" });
            $("#invoiceNo").focus();
            return;
        }
        if (!/^\d+$/.test(invoiceNo)) {
            Swal.fire({ icon: "error", title: "Invalid Invoice No", text: "Invoice No must contain numeric digits only.", confirmButtonColor: "#0000AD" });
            $("#invoiceNo").focus();
            return;
        }

        if (!finYear) {
            Swal.fire({ icon: "warning", title: "Financial Year Required", text: "Please select the Financial Year.", confirmButtonColor: "#0000AD" });
            $("#financialYears").focus();
            return;
        }

        if (!invoiceDate) {
            Swal.fire({ icon: "warning", title: "Invoice Date Required", text: "Please select the Invoice Date.", confirmButtonColor: "#0000AD" });
            $("#invoiceDate").focus();
            return;
        }

        if ($("#tbleffect tbody tr").length === 0) {
            Swal.fire({ icon: "warning", title: "No Items Added", text: "Please add at least one product before saving.", confirmButtonColor: "#0000AD" });
            $("#searchBox").focus();
            return;
        }

        Swal.fire({
            icon: "success", title: "Purchase Saved!",
            text: "Invoice No " + invoiceNo + " has been " +
                (isSaveAndPrint ? "saved and sent to print" : "saved") + " successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            if (isSaveAndPrint) {
                const printUrl = "https://sm.smartgst.software/template/invoice/red.html"
                    + "?invoice=" + encodeURIComponent(invoiceNo);
                window.open(printUrl, "_blank");
            }
            resetPurchaseForm();
        });
    });

    function resetPurchaseForm() {
        $("#searchBox1").val("").trigger("change");
        $("#autoCompleteList1").empty();

        $("#searchBox2").val("");
        $("#autoCompleteList2").empty();

        $("#invoiceNo").val("");
        $("#financialYears").val("25-26");
        $("#invoiceDate").val("");
        $("#vehicleNo").val("");
        $("#deliverydate").val("");
        $("#modeOfDispatch").val("");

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
// 4) Add Purchase — product-entry "Add" button (#btnAdd)
// ---------------------------------------------------------------
$(document).ready(function () {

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

        const vendor = $("#searchBox2").val().trim();
        const productCode = $("#searchBox").val().trim();
        const unitPrice = $("#txtunitprice").val().trim();
        const qty = $("#txtqty").val().trim();
        const gstRate = $("#drpGSTRate").val();
        const discount = $("#drpDiscount").val();

        if (!vendor) {
            Swal.fire({ icon: "warning", title: "Vendor Required", text: "Please select a Vendor before adding a product.", confirmButtonColor: "#0000AD" });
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
// 5) Debit Note page — Select Vendor (#searchBox1) locks/unlocks
//    Select Invoice No. (#searchBox2), and Select Invoice No. only
//    accepts numeric input.
//
//    Only runs on pages that actually have #searchBox1
//    (debitnote.html). addpurchase.html has no #searchBox1, so this
//    block is a no-op there and won't interfere with #searchBox2's
//    "vendor" role on that page.
// ---------------------------------------------------------------
$(document).ready(function () {

    const $vendorBox = $("#searchBox1");
    const $invBox = $("#searchBox2");

    if (!$vendorBox.length || !$invBox.length) return;

    function lockInvoiceBox() {
        $invBox.val("").prop("disabled", true).attr("placeholder", "Select Vendor first");
        $("#autoCompleteList2").empty();
    }

    function unlockInvoiceBox() {
        $invBox.prop("disabled", false).attr("placeholder", "Search Invoice No.");
    }

    lockInvoiceBox();

    $vendorBox.on("input change", function () {
        if ($(this).val().trim()) {
            unlockInvoiceBox();
        } else {
            lockInvoiceBox();
        }
    });

    $invBox.on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

});


// ---------------------------------------------------------------
// 6) Customer autocomplete for #searchBoxCustomer — used on
//    viewpayments.html and payableresipt.html. Builds suggestions
//    from the 2nd column of #tbleffect and fills the box on click.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const custBox = document.getElementById("searchBoxCustomer");
    const custList = document.getElementById("autoCompleteListCustomer");
    if (!custBox || !custList) return;

    function getCustomerNames() {
        const cells = document.querySelectorAll("#tbleffect tbody tr td:nth-child(2)");
        const names = Array.from(cells).map(td => td.textContent.trim()).filter(Boolean);
        return Array.from(new Set(names));
    }

    custBox.addEventListener("input", function () {
        const query = this.value.trim().toLowerCase();
        custList.innerHTML = "";

        if (!query) {
            custList.style.display = "none";
            return;
        }

        const matches = getCustomerNames().filter(name => name.toLowerCase().includes(query));

        if (matches.length === 0) {
            custList.innerHTML = '<div class="no-results">No results found</div>';
            custList.style.display = "block";
            return;
        }

        custList.style.display = "block";
        matches.forEach(function (name) {
            const div = document.createElement("div");
            div.className = "autocomplete-item";
            div.textContent = name;
            div.addEventListener("click", function () {
                custBox.value = name;
                custList.style.display = "none";
            });
            custList.appendChild(div);
        });
    });

    document.addEventListener("click", function (e) {
        if (!custBox.contains(e.target) && !custList.contains(e.target)) {
            custList.style.display = "none";
        }
    });

});


// ---------------------------------------------------------------
// 7) Payable / Payments search (#searchSubmitBtn)
//
//    Click Submit → validate only the mandatory fields present on
//    the current page. If any are empty, show a warning popup and
//    focus that field. If all are filled, run the filter.
//
//    viewpayments.html requires: Customer, Start Date, End Date.
//    payableresipt.html requires: Customer, Transaction Type,
//    Payment Mode, Reference Number, Receipt Date, Amount.
//    Fields are only checked if they actually exist on the page.
// ---------------------------------------------------------------
function filterReceiptsOrPayments(criteria) {
    const table = document.getElementById("tbleffect");
    if (!table) {
        console.log("Search criteria:", criteria);
        return;
    }

    const rows = table.querySelectorAll("tbody tr");
    const nameQuery = (criteria.customer || "").trim().toLowerCase();
    let visibleCount = 0;

    rows.forEach(function (row) {
        row.classList.remove("search-match");

        const nameCell = row.querySelectorAll("td")[1];
        const rowName = nameCell ? nameCell.textContent.trim().toLowerCase() : "";
        const matches = !nameQuery || rowName.includes(nameQuery);

        row.style.display = matches ? "" : "none";
        if (matches) {
            visibleCount++;
            if (nameQuery) row.classList.add("search-match");
        }
    });

    const resultsSection = document.getElementById("tblclientdetails") || table;
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });

    Swal.fire({
        icon: "success",
        title: "Search Complete",
        text: visibleCount + " matching record(s) found.",
        confirmButtonColor: "#0000AD",
        timer: 1500,
        showConfirmButton: false
    });

    return visibleCount;
}

document.addEventListener("DOMContentLoaded", function () {

    const searchSubmitBtn = document.getElementById('searchSubmitBtn');
    if (!searchSubmitBtn) return;

    // Only fields that actually exist on the current page are
    // required — this lets the same button/handler be reused safely
    // across viewpayments.html and payableresipt.html even though
    // they have different field sets.
    const candidateFields = [
        { id: 'searchBoxCustomer', label: 'Select Customer' },
        { id: 'searchBoxTxnType', label: 'Select Transaction Type' },
        { id: 'searchBoxPayMode', label: 'Select Payment Mode' },
        { id: 'referenceNumber', label: 'Reference Number' },
        { id: 'receiptDate', label: 'Receipt / Start Date' },
        { id: 'amount', label: 'Amount' },
        { id: 'invoiceDate', label: 'End Date' }
    ];

    const presentFields = candidateFields.filter(f => document.getElementById(f.id) !== null);

    searchSubmitBtn.addEventListener('click', function (e) {
        e.preventDefault();

        const missing = presentFields.find(f => {
            const el = document.getElementById(f.id);
            return el.value.trim() === '';
        });

        if (missing) {
            Swal.fire({
                icon: 'warning',
                title: 'Missing Information',
                text: `Please fill in the "${missing.label}" field before submitting.`,
                confirmButtonColor: '#0000AD',
                confirmButtonText: 'OK'
            }).then(function () {
                document.getElementById(missing.id).focus();
            });
            return;
        }

        const searchCriteria = {
            customer: document.getElementById('searchBoxCustomer')
                ? document.getElementById('searchBoxCustomer').value.trim() : '',
            startDate: document.getElementById('receiptDate')
                ? document.getElementById('receiptDate').value.trim() : '',
            endDate: document.getElementById('invoiceDate')
                ? document.getElementById('invoiceDate').value.trim() : ''
        };

        filterReceiptsOrPayments(searchCriteria);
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


// ---------------------------------------------------------------
// Add Purchase — Cancel button
//    Clears the whole Add Purchase page (vendor/invoice/items 
//    section + payment section) after confirmation.
// ---------------------------------------------------------------
$(document).ready(function () {

    $('#btnCancelInvoice').on('click', function (e) {
        e.preventDefault();

        Swal.fire({
            title: "Cancel this purchase?",
            text: "All entered details will be cleared.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Yes, Clear It",
            cancelButtonText: "Keep Editing"
        }).then(function (result) {
            if (result.isConfirmed) {
                resetPurchaseForm();
                resetPaymentSection();
                Swal.fire({
                    icon: "success",
                    title: "Cancelled",
                    text: "The purchase has been cleared successfully.",
                    confirmButtonColor: "#0000AD"
                });
            }
        });
    });

    // ---- Clears Vendor / Invoice / Items section ----
    function resetPurchaseForm() {
        $("#searchBox2").val("");
        $("#autoCompleteList2").empty();

        $("#invoiceNo").val("");
        $("#financialYears").val("25-26");
        $("#invoiceDate").val("");

        $("#vehicleNo").val("");
        $("#modeOfDispatch").val("");
        $("#deliverydate").val("");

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

    // ---- Clears the Payment section ----
    function resetPaymentSection() {
        $('#CheckBox1').prop('checked', false);
        $('#txtamtpayment1').val('').prop('disabled', false);
        $('#paymentModeType').val('3');   // back to default "Cash"
        $('#paymentDate').val('');        // this page uses #paymentDate
        $('#txtrefpayment1').val('');
        $('#spnBalanceAmountDisplay').text('0.00');
        $('#spnTotalAmountDisplay').text('0.00');
    }

    // Expose globally in case other handlers (e.g. Save button, 
    // nav-away guard) need to trigger the same reset
    window.resetPurchaseForm = resetPurchaseForm;

});

// ---------------------------------------------------------------
// 10) Add Additional Description modal
//     Opens on #btnAddAdditionalDescription click, closes via its
//     own .close-btn or an outside click, and wires up the
//     contenteditable rich-text toolbar (data-cmd buttons).
// ---------------------------------------------------------------
$(document).ready(function () {
    const $descModal = $("#addAdditionalDescription");
    const $descEditor = $("#additionalDescription");

    // Open modal
    $("#btnAddAdditionalDescription").on("click", function (e) {
        e.preventDefault();
        $descModal.fadeIn();
        $descEditor.trigger("focus");
    });

    // Close modal via its own × button
    $descModal.find(".close-btn").on("click", function () {
        $descModal.fadeOut();
    });

    // Close modal when clicking outside its content box
    $(window).on("click", function (event) {
        if ($(event.target).is($descModal)) {
            $descModal.fadeOut();
        }
    });

    // Rich-text toolbar: Bold / Italic / Underline / Lists / Clear formatting
    $descModal.find(".text-edit-btn").on("click", function (e) {
        e.preventDefault();
        const cmd = $(this).data("cmd");
        document.execCommand(cmd, false, null);
        $descEditor.trigger("focus");
    });

    // Save / Add button — validate, show SweetAlert success, close modal
    $("#btnAddDescription").on("click", function () {
        const content = $descEditor.html().trim();

        // Required field validation
        if (!content || content === "") {
            Swal.fire({
                icon: "warning",
                title: "Required Field",
                text: "Additional Description is required.",
                confirmButtonColor: "#3085d6"
            });
            $descEditor.trigger("focus");
            return;
        }

        // TODO: send `content` to your server / push into a list here

        // Success popup
        Swal.fire({
            icon: "success",
            title: "Added Successfully",
            text: "Additional description has been added successfully.",
            timer: 2000,
            showConfirmButton: false
        }).then(function () {
            $descEditor.html("");   // clear editor
            $descModal.fadeOut();   // close modal
        });
    });
});


// ---------------------------------------------------------------
// 0) Date picker — SINGLE init point for all .datepicker fields
//    (Invoice Date, Delivery Date, etc.)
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

    // ---- Payment Date (.datepickerpay) ----
    if ($.fn.datepicker) {
        $('.datepickerpay').datepicker({
            format: 'dd-mm-yyyy',
            autoclose: true,
            todayHighlight: true,
            orientation: "top auto"   // opens above the field so it isn't cut off at the bottom of the page
        });
    } else {
        console.warn("bootstrap-datepicker library not loaded on this page — Payment Date will be a plain text input.");
    }
});


// ---------------------------------------------------------------
// 9b) Add Purchase — "Mark as fully paid" checkbox
//     Checking it locks Amount at 0.00 and disables the field;
//     unchecking it clears Amount and re-enables the field.
// ---------------------------------------------------------------
$(document).ready(function () {

    const $fullyPaidBox = $('#CheckBox1');
    const $amountField = $('#txtamtpayment1');

    $fullyPaidBox.on('change', function () {
        if (this.checked) {
            $amountField.val('0.00').prop('disabled', true);
        } else {
            $amountField.val('').prop('disabled', false);
        }
    });

});

$(document).ready(function () {
    let itemsPerPage = 15;
    let $tableRows = $("#tbleffect tbody tr");

    function showPage(page) {
        let start = (page - 1) * itemsPerPage;
        let end = start + itemsPerPage;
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
        let columnIndex = $(this).data("column");
        let filterValue = $(this).val().toLowerCase();

        $tableRows.each(function () {
            let cellText = $(this).find("td").eq(columnIndex).text().toLowerCase();
            $(this).toggle(cellText.includes(filterValue));
        });

        $("#pagination").pagination("updateItems", $("#tbleffect tbody tr:visible").length);
        showPage(1);
    });

    $("th").click(function () {
        let columnIndex = $(this).data("column");
        let rows = $tableRows.get();
        let isAscending = $(this).hasClass("sorted-asc");

        rows.sort((a, b) => {
            let valA = $(a).find("td").eq(columnIndex).text().toLowerCase();
            let valB = $(b).find("td").eq(columnIndex).text().toLowerCase();
            return isAscending ? valA.localeCompare(valB, undefined, { numeric: true }) : valB.localeCompare(valA, undefined, { numeric: true });
        });

        $(this).toggleClass("sorted-asc", !isAscending).toggleClass("sorted-desc", isAscending);
        $(this).siblings().removeClass("sorted-asc sorted-desc");

        $.each(rows, (i, row) => $("#tbleffect tbody").append(row));
        showPage(1);
    });
});

$(document).ready(function () {

    // Function to open modals
    function openModal(modalId) {
        $(modalId).fadeIn();
    }

    // Function to close modals
    function closeModal(modalId) {
        $(modalId).fadeOut();
    }

    // Open Profile Modal
    $("#profile-link").on("click", function (e) {
        e.preventDefault();
        $("#successAlert").hide(); // Hide success alert
        openModal("#profileModal");
    });

    // Open Change Password Modal
    $("#change-password-link").on("click", function (e) {
        e.preventDefault();
        $("#passwordSuccessAlert, #passwordErrorAlert").hide(); // Hide alerts
        openModal("#changePasswordModal");
    });

    // Kept for compatibility — harmless alongside the generic
    // ".modal .close-btn" handler added in block "1b" above.
    $(".close-btn").on("click", function () {
        closeModal("#profileModal");
        closeModal("#changePasswordModal");
    });

    // Close modal when clicking outside of the modal content
    $(window).on("click", function (event) {
        if ($(event.target).is("#profileModal")) closeModal("#profileModal");
        if ($(event.target).is("#changePasswordModal")) closeModal("#changePasswordModal");
    });

    // Handle Profile Form Submission
    $("#profileForm").on("submit", function (e) {
        e.preventDefault();

        const userName = $("#userName").val().trim();
        const userEmail = $("#userEmail").val().trim();
        const userMobile = $("#userMobile").val().trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobilePattern = /^[0-9]{10}$/;

        if (!userName) { swAlert("warning", "Full Name Required", "Please enter your Full Name.", document.getElementById("userName")); return; }
        if (!userEmail) { swAlert("warning", "Email Required", "Please enter your Email address.", document.getElementById("userEmail")); return; }
        if (!emailPattern.test(userEmail)) { swAlert("error", "Invalid Email", "Please enter a valid Email address.", document.getElementById("userEmail")); return; }
        if (!userMobile) { swAlert("warning", "Mobile Number Required", "Please enter your Mobile Number.", document.getElementById("userMobile")); return; }
        if (!mobilePattern.test(userMobile)) { swAlert("error", "Invalid Mobile Number", "Please enter a valid 10-digit Mobile Number.", document.getElementById("userMobile")); return; }

        $("#successAlert").fadeIn();
    });

    // Handle Change Password Form Submission
    $("#changePasswordForm").on("submit", function (e) {
        e.preventDefault();

        const oldPassword = $("#oldPassword").val().trim();
        const newPassword = $("#newPassword").val().trim();
        const confirmPassword = $("#confirmPassword").val().trim();

        if (!oldPassword) { swAlert("warning", "Old Password Required", "Please enter your Old Password.", document.getElementById("oldPassword")); return; }
        if (!newPassword) { swAlert("warning", "New Password Required", "Please enter a New Password.", document.getElementById("newPassword")); return; }
        if (newPassword.length < 6) { swAlert("error", "Password Too Short", "New Password must be at least 6 characters.", document.getElementById("newPassword")); return; }
        if (!confirmPassword) { swAlert("warning", "Confirm Password Required", "Please confirm your New Password.", document.getElementById("confirmPassword")); return; }

        if (newPassword === confirmPassword) {
            $("#passwordErrorAlert").hide();
            $("#passwordSuccessAlert").fadeIn();
        } else {
            $("#passwordSuccessAlert").hide();
            $("#passwordErrorAlert").fadeIn();
        }
    });

    // Toggle password visibility
    $(".toggle-password").on("click", function () {
        let targetInput = $("#" + $(this).data("target"));
        if (targetInput.attr("type") === "password") {
            targetInput.attr("type", "text");
            $(this).removeClass("fa-eye-slash").addClass("fa-eye"); // Change icon
        } else {
            targetInput.attr("type", "password");
            $(this).removeClass("fa-eye").addClass("fa-eye-slash"); // Change icon back
        }
    });

});

$(document).ready(function () {

    $(document).on('click', '[id^="InvoiceopenModal-"]', function (e) {
        e.preventDefault(); // Prevent default link behavior
        let dynamicId = $(this).attr('id').split('-')[1]; // Extract dynamic part
        let url = '/clientledger.html';

        $('#modalBody').load(url, function () {
            $('#myModal').modal('show');
        });
    });

    $(document).on('click', '[id^="PrintLedger-"]', function (e) {
        e.preventDefault();
        let dynamicId = $(this).attr('id').split('-')[1];
        let url = '/printclientledger.html';

        var printWindow = window.open(url, '_blank');
        printWindow.document.close();
    });

});

document.addEventListener("DOMContentLoaded", function () {

    const searchBox2 = document.getElementById("searchBox2");
    const autoCompleteList2 = document.getElementById("autoCompleteList2");
    const modalElement = document.getElementById("selectionModal");
    const selectedValueText = document.getElementById("selectedValueText");

    // Initialize Bootstrap Modal
    let modal = null;
    if (modalElement) {
        modal = new bootstrap.Modal(modalElement);
    }

    // First dropdown (with batch check)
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

    // Second dropdown (without batch check)
    const suggestionsNoBatch = [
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
            dropdownElement.innerHTML =
                '<div class="no-results">No results found</div>';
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
                div.textContent = item.batch
                    ? item.name + " (" + item.batch + ")"
                    : item.name;
            }

            div.addEventListener("click", function () {

                const selectedValue =
                    (typeof item === "string") ? item : item.name;

                searchBox2.value = selectedValue;

                dropdownElement.style.display = "none";

                // Show modal only when batch exists
                if (
                    isBatchCheck &&
                    typeof item !== "string" &&
                    item.batch &&
                    modal &&
                    selectedValueText
                ) {
                    selectedValueText.textContent =
                        "You selected: " +
                        item.name +
                        " from " +
                        item.batch;

                    modal.show();
                }
            });

            dropdownElement.appendChild(div);
        });
    }

    // Input event
    if (searchBox2 && autoCompleteList2) {

        searchBox2.addEventListener("input", function () {

            displayAutocompleteOptions(
                this.value.trim().toLowerCase(),
                autoCompleteList2,
                suggestionsNoBatch, // Change to suggestionsWithBatch if needed
                false               // Change to true if batch modal required
            );
        });

        // Hide dropdown when clicking outside
        document.addEventListener("click", function (e) {

            if (
                !searchBox2.contains(e.target) &&
                !autoCompleteList2.contains(e.target)
            ) {
                autoCompleteList2.style.display = "none";
            }
        });
    }

});


/* =================================================================
   deliveryaddress.js  (addinvoicing.html)

   - "Delivery Address" switch is OFF by default.
   - Turning it ON opens a popup listing the customer's saved
     delivery addresses (max 5). Pick one and press "Select Address".
   - The chosen address is shown beside "To: (Buyer)" as a 2nd column.
   - Turning the switch OFF hides that column and clears the choice.

   Load AFTER sales.js:  <script src="js/deliveryaddress.js"></script>

   Hook for real data (call it when a customer is chosen / loaded
   from your API):
       DeliveryAddressUI.setAddresses("Customer Name", [
           { area: "Anna Nagar", address: "12 Main St", city: "Salem", state: "Tamil Nadu", pincode: "636005" }
       ]);
   On save, read the choice with:  DeliveryAddressUI.getSelected()
   ================================================================= */
(function ($) {
    "use strict";

    var MAX_ADDRESSES = 5;
    var STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
        "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
        "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
        "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

    var $sw = $("#flexSwitchCheckDefault");
    var $modal = $("#deliveryAddressModal");
    if (!$sw.length || !$modal.length) return;

    var $list = $("#deliveryList");
    var $form = $("#deliveryAddForm");
    var $btnShowForm = $("#btnShowDeliveryForm");
    var $btnSelect = $("#btnSelectDelivery");
    var $col = $("#deliveryShipTo");
    var $customerBox = $("#searchBox2");

    var store = {};        // customerKey -> [ {id,address,city,state,pincode} ]
    var selected = null;   // { key, addr }
    var pickedId = null;   // radio currently ticked in the popup
    var seq = 1;

    /* ---------- helpers ---------- */
    function esc(s) {
        return $("<div>").text(s == null ? "" : String(s)).html();
    }
    function customerName() {
        return ($customerBox.val() || "").trim();
    }
    function customerKey() {
        return customerName().toLowerCase();
    }
    function listFor(key) {
        if (!store[key]) store[key] = [];
        return store[key];
    }
    function toast(icon, title, text) {
        if (window.Swal) {
            Swal.fire({ icon: icon, title: title, text: text, confirmButtonColor: "#0000AD" });
        } else {
            alert(title + "\n" + text);
        }
    }

    // fill state dropdown in the popup form
    var opts = "";
    STATES.forEach(function (s) {
        opts += '<option value="' + s + '"' + (s === "Tamil Nadu" ? " selected" : "") + ">" + s + "</option>";
    });
    $("#dlvState").html(opts);

    /* ---------- popup rendering ---------- */
    function renderList() {
        var key = customerKey();
        var items = listFor(key);
        var html = "";

        if (!items.length) {
            html = '<div class="delivery-empty">No delivery address saved for this customer yet.<br>Click "Add New Address" below.</div>';
        } else {
            items.forEach(function (a, i) {
                var checked = (a.id === pickedId) ? " checked" : "";
                html += '<label class="delivery-option' + (checked ? " selected" : "") + '">' +
                    '<input type="radio" name="deliveryPick" value="' + a.id + '"' + checked + '>' +
                    '<span class="dlv-text"><span class="dlv-title">' + esc(a.area || ("Address " + (i + 1))) + "</span>" +
                    esc(a.address) + "<br>" + esc(a.city) + ", " + esc(a.state) + " - " + esc(a.pincode) +
                    "</span></label>";
            });
        }
        $list.html(html);

        var full = items.length >= MAX_ADDRESSES;
        $btnShowForm.prop("disabled", full).html(full
            ? '<i class="fa-solid fa-ban"></i> Max 5 Addresses'
            : '<i class="fa-solid fa-plus"></i> Add New Address');

        $btnSelect.prop("disabled", !pickedId);
    }

    function openModal() {
        var key = customerKey();
        var items = listFor(key);
        $("#deliveryCustomerName").text(customerName());

        // pre-tick the current selection, else the first address
        pickedId = (selected && selected.key === key) ? selected.addr.id : (items.length ? items[0].id : null);

        $form.hide();
        clearForm();
        renderList();
        if (!items.length) $form.show();   // nothing saved yet: go straight to the form

        $modal.addClass("show");
    }

    function closeModal() {
        $modal.removeClass("show");
        // closed without ever choosing an address -> switch back OFF
        if (!selected) $sw.prop("checked", false);
    }

    function clearForm() {
        $("#dlvArea, #dlvAddress, #dlvCity, #dlvPincode").val("");
        $("#dlvState").val("Tamil Nadu");
    }

    /* ---------- ship-to column ---------- */
    function showShipTo() {
        var a = selected.addr;
        $("#shipToTitle").html("<strong>" + esc(customerName()) + "</strong>");
        $("#shipToAddress").text((a.area ? a.area + ", " : "") + a.address);
        $("#shipToCityState").text(a.city + ", " + a.state + " " + a.pincode + ", India");
        $col.show();
    }

    function resetAll() {
        selected = null;
        pickedId = null;
        $col.hide();
        $sw.prop("checked", false);
    }

    /* ---------- events ---------- */
    // Switch ON -> popup; OFF -> hide section
    $sw.on("change", function () {
        if (this.checked) {
            if (!customerName()) {
                this.checked = false;
                toast("warning", "Select Customer", "Please select a customer first to choose a delivery address.");
                return;
            }
            openModal();
        } else {
            selected = null;
            $col.hide();
        }
    });

    // "Change" link under the ship-to column
    $("#btnChangeDelivery").on("click", function () {
        openModal();
    });

    // radio selection
    $list.on("change", "input[name='deliveryPick']", function () {
        pickedId = parseInt(this.value, 10);
        $list.find(".delivery-option").removeClass("selected");
        $(this).closest(".delivery-option").addClass("selected");
        $btnSelect.prop("disabled", false);
    });

    // confirm choice
    $btnSelect.on("click", function () {
        var key = customerKey();
        var found = null;
        listFor(key).forEach(function (a) { if (a.id === pickedId) found = a; });
        if (!found) return;
        selected = { key: key, addr: found };
        showShipTo();
        $modal.removeClass("show");
    });

    // show / hide add form
    $btnShowForm.on("click", function () {
        if (listFor(customerKey()).length >= MAX_ADDRESSES) return;
        $form.slideDown(150);
        $("#dlvArea").focus();
    });
    $("#btnCancelDeliveryForm").on("click", function () {
        $form.slideUp(150);
        clearForm();
    });

    // pincode digits only
    $("#dlvPincode").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "").slice(0, 6);
    });

    // save a new address from the popup
    $("#btnSaveDeliveryAddr").on("click", function () {
        var key = customerKey();
        var items = listFor(key);
        if (items.length >= MAX_ADDRESSES) {
            toast("info", "Limit Reached", "Maximum 5 delivery addresses allowed.");
            return;
        }
        var area = $.trim($("#dlvArea").val());
        var addr = $.trim($("#dlvAddress").val());
        var city = $.trim($("#dlvCity").val());
        var state = $("#dlvState").val();
        var pin = $.trim($("#dlvPincode").val());

        if (!area) { toast("warning", "Area Required", "Please enter the area."); return; }
        if (!addr) { toast("warning", "Address Required", "Please enter the delivery address."); return; }
        if (!city) { toast("warning", "City Required", "Please enter the city."); return; }
        if (!/^[0-9]{6}$/.test(pin)) { toast("error", "Invalid Pincode", "Please enter a valid 6-digit pincode."); return; }

        var rec = { id: seq++, area: area, address: addr, city: city, state: state, pincode: pin };
        items.push(rec);
        pickedId = rec.id;           // auto-tick the new one
        clearForm();
        $form.hide();
        renderList();
    });

    // close popup (X, click on dark backdrop)
    $modal.on("click", ".delivery-close", closeModal);
    $modal.on("click", function (e) {
        if (e.target === this) closeModal();
    });
    $(document).on("keydown", function (e) {
        if (e.key === "Escape" && $modal.hasClass("show")) closeModal();
    });

    // if the customer changes, the old delivery choice is no longer valid
    function checkCustomerChanged() {
        if (selected && selected.key !== customerKey()) resetAll();
    }
    $customerBox.on("input change", checkCustomerChanged);
    $(document).on("click", "#autoCompleteList2 *", function () {
        setTimeout(checkCustomerChanged, 0);   // autocomplete sets the value after the click
    });

    // initial state: OFF
    $sw.prop("checked", false);
    $col.hide();

    /* ---------- public API ---------- */
    window.DeliveryAddressUI = {
        // load saved addresses for a customer (e.g. from your API)
        setAddresses: function (name, arr) {
            var key = (name || "").trim().toLowerCase();
            store[key] = (arr || []).slice(0, MAX_ADDRESSES).map(function (a) {
                return { id: seq++, area: a.area || "", address: a.address, city: a.city, state: a.state, pincode: a.pincode };
            });
        },
        // selected delivery address (or null when switch is OFF)
        getSelected: function () {
            return selected ? $.extend({ customer: customerName() }, selected.addr) : null;
        }
    };

})(jQuery);