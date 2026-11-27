$(document).ready(function () {
    if ($.fn.datepicker) {
        $('.datepicker').datepicker({
            format: 'dd-mm-yyyy',
            autoclose: true,
            todayHighlight: true,
            orientation: "bottom auto"
        });
    } else {
        // FIX: bootstrap-datepicker wasn't loaded on some pages, which
        // used to throw "$(...).datepicker is not a function". Guarding
        // it means a missing library on a page degrades gracefully
        // instead of throwing.
        console.warn("bootstrap-datepicker library not loaded on this page — date fields will be plain text inputs.");
    }
});


// ---------------------------------------------------------------
// 1) Sidebar navigation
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
// 1b) Sidebar navigation — show the page loader (loading.gif) the
//     moment a real menu link is clicked, so there's visible
//     feedback while the next page loads.
//
//     Requires js/loader.js to be included BEFORE this file (it
//     provides window.showPageLoader / window.hidePageLoader).
//
//     Only links that actually navigate somewhere get the loader:
//     - links whose href is "#" (submenu togglers, modal openers,
//       action buttons like "Add New Customer") are skipped
//     - the click is NOT prevented, so normal navigation still
//       happens; the loader just overlays the page until the
//       browser finishes loading the destination, which then hides
//       it itself via loader.js's own DOMContentLoaded handler.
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
// 2) Logout + My Account dropdown
//
//    FIX (My Account not clicking): this used to also be duplicated
//    by an inline <script> in some page HTML files (e.g.
//    viewreceipts.html), which attached a second, identical click
//    listener to .top-menu-item. With two listeners toggling the
//    same class in the same click event, the menu opened and then
//    immediately closed again, so clicking looked like it did
//    nothing. Those duplicate inline scripts have been removed from
//    the HTML — this is now the single place that wires up the
//    "My Account" dropdown.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function (event) {
            event.preventDefault();
            localStorage.removeItem("authToken");
            localStorage.removeItem("sidebarCollapsed");
            sessionStorage.clear();
            if (typeof window.showPageLoader === "function") {
                window.showPageLoader();
            }
            window.location.href = logoutBtn.getAttribute("href");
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
// 3) Invoice preview modal
// ---------------------------------------------------------------
$(document).ready(function () {
    $(document).on("click", '[id^="InvoiceopenModal-"]', function (e) {
        e.preventDefault();
        const url = "https://sm.smartgst.software/template/invoice/red.html";
        $("#modalBody").load(url, function () {
            $("#myModal").modal("show");
        });
    });
});


// ---------------------------------------------------------------
// 4) Modals: Add New Customer · Add New Product
//
//    NOTE: Your Profile, Change Password, and Company Profile modals
//    used to also be wired up in this same block. That created
//    duplicate submit handlers on pages that also load account.js
//    (double SweetAlert popups, double resets). Those three modals
//    are now handled exclusively by account.js — this block only
//    covers Add New Customer and Add New Product.
// ---------------------------------------------------------------
$(document).ready(function () {

    function openModal(id) { $(id).fadeIn(); }
    function closeModal(id) { $(id).fadeOut(); }

    $("#addnewcustomer-link").on("click", function (e) {
        e.preventDefault();
        $("#addCustomerForm")[0].reset();
        openModal("#addnewCustomer");
    });

    $("#addnewproduct-link").on("click", function (e) {
        e.preventDefault();
        $("#addProductForm")[0].reset();
        openModal("#addnewproduct");
    });

    // ---------------- Close modals ----------------
    $(".close-btn").on("click", function () {
        closeModal("#addnewCustomer");
        closeModal("#addnewproduct");
    });

    $(window).on("click", function (event) {
        if ($(event.target).is("#addnewCustomer")) closeModal("#addnewCustomer");
        if ($(event.target).is("#addnewproduct")) closeModal("#addnewproduct");
    });

    // ---------------- Digit-only input restrictions ----------------
    $("#hsnCode").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    $("#mobileNo").on("input", function () {
        let digits = this.value.replace(/[^0-9]/g, "");
        if (digits.length > 10) digits = digits.slice(0, 10);
        this.value = digits;
    });

    // ---------------- Add New Customer form ----------------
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

        if (!customerName) { Swal.fire({ icon: "warning", title: "Customer Name Required", text: "Please enter the Customer Name.", confirmButtonColor: "#0000AD" }); document.getElementById("customerName").focus(); return; }
        if (!mobileNo) { Swal.fire({ icon: "warning", title: "Mobile No Required", text: "Please enter the Mobile No.", confirmButtonColor: "#0000AD" }); document.getElementById("mobileNo").focus(); return; }
        if (!mobilePattern.test(mobileNo)) { Swal.fire({ icon: "error", title: "Invalid Mobile No", text: "Please enter a valid 10-digit mobile number (digits only).", confirmButtonColor: "#0000AD" }); document.getElementById("mobileNo").focus(); return; }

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

    // ---------------- Add New Product form ----------------
    $("#addProductForm").on("submit", function (e) {
        e.preventDefault();

        const productCode = $("#productCode").val().trim();
        const hsnCode = $("#hsnCode").val().trim();
        const serialNumber = $("#serialNumber").val().trim();
        const unitPrice = $("#unitPrice").val().trim();
        const gstPercent = $("#gstPercent").val();
        const stockQuantity = $("#stockQuantity").val().trim();
        const productDescription = $("#productDescription").val().trim();

        if (!productCode) { Swal.fire({ icon: "warning", title: "Product Code Required", text: "Please enter the Product Code.", confirmButtonColor: "#0000AD" }); document.getElementById("productCode").focus(); return; }
        if (!hsnCode) { Swal.fire({ icon: "warning", title: "HSN Code Required", text: "Please enter the HSN Code.", confirmButtonColor: "#0000AD" }); document.getElementById("hsnCode").focus(); return; }
        if (!/^\d+$/.test(hsnCode)) { Swal.fire({ icon: "error", title: "Invalid HSN Code", text: "HSN Code must contain numeric digits only.", confirmButtonColor: "#0000AD" }); document.getElementById("hsnCode").focus(); return; }
        if (!unitPrice) { Swal.fire({ icon: "warning", title: "Unit Price Required", text: "Please enter the Unit Price.", confirmButtonColor: "#0000AD" }); document.getElementById("unitPrice").focus(); return; }
        if (isNaN(unitPrice) || Number(unitPrice) <= 0) { Swal.fire({ icon: "error", title: "Invalid Unit Price", text: "Unit Price must be a number greater than 0.", confirmButtonColor: "#0000AD" }); document.getElementById("unitPrice").focus(); return; }
        if (!gstPercent) { Swal.fire({ icon: "warning", title: "GST % Required", text: "Please select the GST %.", confirmButtonColor: "#0000AD" }); document.getElementById("gstPercent").focus(); return; }
        if (!productDescription) { Swal.fire({ icon: "warning", title: "Product Description Required", text: "Please enter the Product Description.", confirmButtonColor: "#0000AD" }); document.getElementById("productDescription").focus(); return; }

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
// 5) Dashboard "Last 12 Months Sales" chart
// ---------------------------------------------------------------
var salesChartCanvas = document.getElementById("salesChart");
if (salesChartCanvas) {
    var ctx = salesChartCanvas.getContext("2d");
    new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
            datasets: [{
                label: "Sales (₹)",
                data: [5000, 7000, 8000, 6000, 9000, 11000, 5000, 7000, 8000, 6000, 9000, 11000],
                backgroundColor: "rgba(54, 162, 235, 0.5)"
            }]
        },
        options: { responsive: true }
    });
}


// ---------------------------------------------------------------
// 6) Add Invoice form — Save (#btnAdd1) and Save & Print (#btnAdd2)
//
//    FIX: this block used to read $("#searchBox1"), an element that
//    does not exist in the HTML (the actual Select Customer field is
//    #searchBox2). $("#searchBox1").val() returned undefined, and
//    .trim() on undefined threw, which silently aborted the whole
//    click handler before any SweetAlert validation could run. All
//    references below now correctly point at #searchBox2.
// ---------------------------------------------------------------
$(document).ready(function () {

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

        // Require at least one item row before allowing save
        if ($("#tbleffect tbody tr").length === 0) {
            Swal.fire({ icon: "warning", title: "No Items Added", text: "Please add at least one product to the invoice before saving.", confirmButtonColor: "#0000AD" });
            $("#searchBox").focus();
            return;
        }

        Swal.fire({
            icon: "success", title: "Invoice Saved!",
            text: "Invoice No " + invoiceNo + " has been " +
                (isSaveAndPrint ? "saved and sent to print" : "saved") + " successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            if (isSaveAndPrint) {
                const printUrl = "https://sm.smartgst.software/template/invoice/red.html"
                    + "?invoice=" + encodeURIComponent(invoiceNo);
                window.open(printUrl, "_blank");
            }
            resetInvoiceForm();
        });
    });

    function resetInvoiceForm() {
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
// 6b) Add Invoice — product-entry "Add" button (#btnAdd)
//
//     FIX: also corrected from #searchBox1 to #searchBox2 for the
//     same reason as section 6 above.
// ---------------------------------------------------------------
$(document).ready(function () {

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
// 7) Add Product form validation  (id="complaintForm")
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("complaintForm");
    if (!form) return;

    const addButton = document.getElementById("btnSubmit");
    const productCode = document.getElementById("productcode");
    const hsnCode = document.getElementById("hsncode");
    const unitPrice = document.getElementById("unityprice");
    const gstRate = document.getElementById("gst");
    if (!addButton) return;

    hsnCode.addEventListener("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");
    });

    addButton.addEventListener("click", function (event) {
        event.preventDefault();

        if (!productCode.value.trim()) {
            Swal.fire({ icon: "warning", title: "Product Code Required", text: "Please enter the Product Code.", confirmButtonColor: "#0000AD" });
            productCode.focus(); return;
        }

        if (!hsnCode.value.trim()) {
            Swal.fire({ icon: "warning", title: "HSN Code Required", text: "Please enter the HSN Code.", confirmButtonColor: "#0000AD" });
            hsnCode.focus(); return;
        }
        if (!/^\d+$/.test(hsnCode.value.trim())) {
            Swal.fire({ icon: "error", title: "Invalid HSN Code", text: "HSN Code must contain numeric digits only.", confirmButtonColor: "#0000AD" });
            hsnCode.focus(); return;
        }

        if (!unitPrice.value.trim()) {
            Swal.fire({ icon: "warning", title: "Unit Price Required", text: "Please enter the Unit Price.", confirmButtonColor: "#0000AD" });
            unitPrice.focus(); return;
        }
        if (isNaN(unitPrice.value) || Number(unitPrice.value) < 0) {
            Swal.fire({ icon: "error", title: "Invalid Unit Price", text: "Please enter a valid positive unit price.", confirmButtonColor: "#0000AD" });
            unitPrice.focus(); return;
        }

        if (!gstRate.value) {
            Swal.fire({ icon: "warning", title: "GST Rate Required", text: "Please select the GST Rate.", confirmButtonColor: "#0000AD" });
            gstRate.focus(); return;
        }

        const editor = window.tinymce ? tinymce.get("proddescription") : null;
        const description = editor
            ? editor.getContent({ format: "text" }).trim()
            : document.getElementById("proddescription").value.trim();

        if (!description) {
            Swal.fire({ icon: "warning", title: "Product Description Required", text: "Please enter the Product Description.", confirmButtonColor: "#0000AD" });
            if (editor) editor.focus(); else document.getElementById("proddescription").focus();
            return;
        }

        Swal.fire({ icon: "success", title: "Product Saved", text: "Product details have been saved successfully.", confirmButtonColor: "#0000AD" });
    });

});


// ---------------------------------------------------------------
// 8) Delete confirmation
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
// 9) Client list — search / filter / reset / ledger link
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const clientTable = document.getElementById("clientTable");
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
            const cell = row.querySelector('[data-label="Customer Name"]');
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
// 9b) View Receipts search — customer autocomplete for
//     #searchBoxCustomer (viewreceipts.html)
//
//     FIX: this page had a dead autocomplete script in its HTML that
//     targeted #searchBox2 / #autoCompleteList2 — elements that don't
//     exist on this page. The real field here is #searchBoxCustomer /
//     #autoCompleteListCustomer. This builds suggestions from the
//     "Employee Name" column of #tbleffect and fills the box on click.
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
// 10) Add Client page (addclient.html)
// ---------------------------------------------------------------
$(document).ready(function () {

    const $gstTextBox = $("#gstTextBox");
    const $radioYes = $("#radioYes");
    const $radioNo = $("#radioNo");
    const $addClientForm = $("#companyName").closest("form");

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

    $("#btnSubmit").on("click", function (e) {
        e.preventDefault();

        const companyName = $("#companyName").val().trim();
        const customerName = $("#CustomerName").val().trim();
        const mobileNo = $("#CustomerMobileNumer").val().trim();
        const gstSelected = $radioYes.is(":checked");
        const gstNo = $gstTextBox.val().trim();
        const mobilePattern = /^[0-9]{10}$/;

        if (!companyName) {
            Swal.fire({ icon: "warning", title: "Company Name Required", text: "Please enter the Company Name.", confirmButtonColor: "#0000AD" }).then(function () { $("#companyName").focus(); });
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
            icon: "success", title: "Client Added",
            text: "\"" + customerName + "\" has been saved successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $addClientForm[0].reset();
            $radioNo.prop("checked", true);
            applyGstToggle();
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

// ---------------------------------------------------------------
// 11) Receivables / Payments search (#searchSubmitBtn)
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

    const candidateFields = [
        { id: 'searchBoxCustomer', label: 'Customer' },
        { id: 'receiptDate', label: 'Start Date' },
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

document.addEventListener('DOMContentLoaded', function () {
    var headerChangePwd = document.getElementById('headerChangePasswordLink');
    if (headerChangePwd) {
        headerChangePwd.addEventListener('click', function (e) {
            if (window.matchMedia('(max-width: 767.98px)').matches) {
                e.preventDefault();
                e.stopImmediatePropagation();
                var menu = document.getElementById('headerProfileMenu');
                if (menu) menu.classList.remove('show');
            }
        }, true);
    }
});


document.addEventListener('DOMContentLoaded', function () {

    var headerProfileBtn = document.getElementById('headerProfileBtn');
    var headerProfileMenu = document.getElementById('headerProfileMenu');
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

    function openChangePasswordModal(e) {
        e.preventDefault();
        var modal = document.getElementById('changePasswordModal');
        if (modal) modal.classList.add('show');

        var headerMenu = document.getElementById('headerProfileMenu');
        if (headerMenu) headerMenu.classList.remove('show');
        var topSubmenu = document.querySelector('.top-menu-item .top-submenu.open');
        if (topSubmenu) topSubmenu.classList.remove('open');
    }

    ['change-password-link', 'change-password-link1'].forEach(function (id) {
        var link = document.getElementById(id);
        if (link) {
            link.addEventListener('click', function (e) {
                e.stopPropagation();
                openChangePasswordModal(e);
            });
        }
    });

    var modal = document.getElementById('changePasswordModal');
    if (modal) {
        var closeBtn = modal.querySelector('.close-btn');
        if (closeBtn) closeBtn.addEventListener('click', function () {
            modal.classList.remove('show');
        });
        modal.addEventListener('click', function (e) {
            if (e.target === modal) modal.classList.remove('show');
        });
    }

    var oldPasswordInput = document.getElementById('oldPassword');
    var newPasswordInput = document.getElementById('newPassword');
    var confirmPasswordInput = document.getElementById('confirmPassword');

    var oldPasswordWrapper = document.getElementById('oldPasswordWrapper');
    var newPasswordWrapper = document.getElementById('newPasswordWrapper');
    var confirmPasswordWrapper = document.getElementById('confirmPasswordWrapper');

    var newPasswordHint = document.getElementById('newPasswordHint');
    var confirmPasswordHint = document.getElementById('confirmPasswordHint');

    function setFieldState(wrapper, state, hintEl, hintText) {
        wrapper.classList.remove('pw-valid', 'pw-invalid');
        if (state === 'valid') wrapper.classList.add('pw-valid');
        if (state === 'invalid') wrapper.classList.add('pw-invalid');
        if (hintEl) hintEl.textContent = state === 'neutral' ? '' : (hintText || '');
    }

    function validateOldPassword() {
        if (!oldPasswordInput || !oldPasswordWrapper) return;
        var val = oldPasswordInput.value;
        if (!val) {
            setFieldState(oldPasswordWrapper, 'neutral');
        } else {
            setFieldState(oldPasswordWrapper, 'valid');
        }
    }

    function validateNewPassword() {
        if (!newPasswordInput || !newPasswordWrapper) return true;
        var val = newPasswordInput.value;
        var oldVal = oldPasswordInput ? oldPasswordInput.value : '';

        if (!val) {
            setFieldState(newPasswordWrapper, 'neutral', newPasswordHint);
            return false;
        }
        if (val.length < 6) {
            setFieldState(newPasswordWrapper, 'invalid', newPasswordHint, 'Must be at least 6 characters.');
            return false;
        }
        if (oldVal && val === oldVal) {
            setFieldState(newPasswordWrapper, 'invalid', newPasswordHint, 'New password must be different from old password.');
            return false;
        }
        setFieldState(newPasswordWrapper, 'valid', newPasswordHint, 'Looks good.');
        return true;
    }

    function validateConfirmPassword() {
        if (!confirmPasswordInput || !confirmPasswordWrapper) return false;
        var val = confirmPasswordInput.value;
        var newVal = newPasswordInput ? newPasswordInput.value : '';

        if (!val) {
            setFieldState(confirmPasswordWrapper, 'neutral', confirmPasswordHint);
            return false;
        }
        if (val !== newVal) {
            setFieldState(confirmPasswordWrapper, 'invalid', confirmPasswordHint, 'Passwords do not match.');
            return false;
        }
        setFieldState(confirmPasswordWrapper, 'valid', confirmPasswordHint, 'Passwords match.');
        return true;
    }

    if (oldPasswordInput) {
        oldPasswordInput.addEventListener('input', function () {
            validateOldPassword();
            if (newPasswordInput && newPasswordInput.value) validateNewPassword();
        });
    }

    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function () {
            validateNewPassword();
            if (confirmPasswordInput && confirmPasswordInput.value) validateConfirmPassword();
        });
    }

    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', validateConfirmPassword);
    }

    ['change-password-link', 'change-password-link1'].forEach(function (id) {
        var link = document.getElementById(id);
        if (link) {
            link.addEventListener('click', function () {
                var cpForm = document.getElementById('changePasswordForm');
                if (cpForm) cpForm.reset();
                [oldPasswordWrapper, newPasswordWrapper, confirmPasswordWrapper].forEach(function (w) {
                    if (w) setFieldState(w, 'neutral');
                });
            });
        }
    });
});