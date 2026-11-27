/* ==========================================
   SmartGST Loader (Summary Page Excluded)
========================================== */
(function () {

    let loader;
    let isNavigating = false;

    // ⚙️ CONFIG: Change this to match your summary page filename or path
    // Examples: "summary", "summary.html", "/gst/summary"
    const SUMMARY_PATH_IDENTIFIER = "summary";

    function isSummaryPage(pathname) {
        return pathname.toLowerCase().includes(SUMMARY_PATH_IDENTIFIER.toLowerCase());
    }

    function createLoader() {
        loader = document.getElementById("pageLoader");
        if (!loader) {
            loader = document.createElement("div");
            loader.id = "pageLoader";
            loader.className = "page-loader hidden";
            loader.innerHTML = `<img src="images/loading.gif" alt="Loading..." onerror="this.style.display='none'; this.parentElement.innerText='Loading...'">`;
            document.body.appendChild(loader);
        }
    }

    window.showPageLoader = function () {
        createLoader();
        loader.classList.remove("hidden");
        document.body.setAttribute("aria-busy", "true");
    };

    window.hidePageLoader = function () {
        if (!loader) return;
        loader.classList.add("hidden");
        document.body.removeAttribute("aria-busy");
        isNavigating = false;
    };

    document.addEventListener("DOMContentLoaded", function () {

        // 🛑 1. If the user is already ON the summary page, don't set up the loader at all
        if (isSummaryPage(window.location.pathname)) {
            return;
        }

        createLoader();

        window.addEventListener("load", function () {
            setTimeout(hidePageLoader, 300);
        });

        window.addEventListener("pageshow", function (event) {
            if (event.persisted || !loader.classList.contains("hidden")) {
                hidePageLoader();
            }
        });

        document.addEventListener("click", function (e) {

            const link = e.target.closest("a[href]");
            if (!link) return;

            const href = link.getAttribute("href");

            // Standard ignored links
            if (
                !href ||
                href.startsWith("#") ||
                href.startsWith("javascript:") ||
                href.startsWith("mailto:") ||
                href.startsWith("tel:") ||
                link.target === "_blank" ||
                link.hasAttribute("download") ||
                link.hostname !== window.location.hostname ||
                e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1
            ) {
                return;
            }

            // 🛑 2. Skip loader if clicking a link TO the summary page
            if (isSummaryPage(link.pathname)) {
                return; // Let browser navigate normally without loader
            }

            // 🛑 3. Skip loader if clicking a link FROM the summary page to anywhere else
            if (isSummaryPage(window.location.pathname)) {
                return; // Let browser navigate normally without loader
            }

            if (isNavigating) {
                e.preventDefault();
                return;
            }

            e.preventDefault();
            isNavigating = true;
            showPageLoader();

            setTimeout(() => {
                window.location.href = href;
            }, 80);

            setTimeout(() => {
                if (isNavigating) hidePageLoader();
            }, 5000);

        });

    });

})();