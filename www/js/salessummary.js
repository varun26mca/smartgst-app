// =================================================================
// salessummary.js — settings that apply ONLY to the Sales Summary page
//
// Load this file BEFORE js/quotation.js:
//
//     <script src="js/salessummary.js"></script>
//     <script src="js/quotation.js"></script>
//
// quotation.js reads window.ROWS_PER_PAGE when it builds the table
// pagination. Other quotation pages (e.g. addquote.html) do not load
// this file, so they keep the default of 15 rows per page.
// =================================================================

// Rows shown per page in the Sales Summary table
window.ROWS_PER_PAGE = 10;


// ---------------------------------------------------------------
// Sales summary cards (Total Sales, Received, Total Overdue, ...)
//
// The cards in viewquote.html start with fixed sample values.
// Call this when you have real numbers (e.g. after an API call):
//
//   updateSalesSummary({
//       totalSales: 1373054.09,
//       received:    916452.09,
//       overdue:     456602.00,
//       taxable:    1179196.49,
//       cgst:        102078.05,
//       sgst:        102078.05,
//       igst:         75041.13
//   });
//
// Numbers are shown in Indian format, e.g. ₹ 13,73,054.09
// ---------------------------------------------------------------
function formatRupees(value) {
    var n = Number(value) || 0;
    return "₹ " + n.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateSalesSummary(data) {
    var map = {
        totalSales: "sumTotalSales",
        received: "sumReceived",
        overdue: "sumOverdue",
        taxable: "sumTaxable",
        cgst: "sumCgst",
        sgst: "sumSgst",
        igst: "sumIgst"
    };

    Object.keys(map).forEach(function (key) {
        if (data && data[key] === undefined) return;
        var el = document.getElementById(map[key]);
        if (el) el.textContent = formatRupees(data[key]);
    });
}