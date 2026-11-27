/* =========================================================
   SESSION MANAGEMENT
   - Auto-logout after 10 minutes of inactivity
   - Require re-login if the browser/tab was closed
     (uses sessionStorage, which clears itself on close —
     unlike localStorage, which would persist forever)

   INCLUDE THIS ON EVERY PROTECTED PAGE (dashboard, reports,
   invoicing, etc.) — NOT on login.html.

   Usage: <script src="js/session.js"></script>
   Place it near the top of <body>, or in <head>, so the
   redirect-if-not-logged-in check runs as early as possible.
   ========================================================= */

(function () {

    var IDLE_LIMIT_MS = 10 * 60 * 1000; // 10 minutes
    var LOGIN_PAGE = "login.html"; // adjust path if this file lives in a subfolder

    /* ---------------------------------------------------
       1. GUARD: must be logged in (sessionStorage flag)
       --------------------------------------------------- */
    function isLoggedIn() {
        return sessionStorage.getItem("smartgst_loggedin") === "1";
    }

    if (!isLoggedIn()) {
        // Not logged in (fresh browser/tab, or logged out) -> bounce to login
        window.location.replace(LOGIN_PAGE + "?loggedout=1");
        return; // stop the rest of this script from running
    }

    /* ---------------------------------------------------
       2. IDLE TIMEOUT: log out after IDLE_LIMIT_MS of
          no mouse/keyboard/touch/scroll activity
       --------------------------------------------------- */
    var idleTimer = null;

    function doLogout(reason) {
        sessionStorage.removeItem("smartgst_loggedin");
        window.location.replace(LOGIN_PAGE + "?" + reason);
    }

    function resetIdleTimer() {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(function () {
            doLogout("timeout=1");
        }, IDLE_LIMIT_MS);
    }

    ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"].forEach(function (evt) {
        document.addEventListener(evt, resetIdleTimer, { passive: true });
    });

    resetIdleTimer(); // start the timer as soon as the page loads

    /* ---------------------------------------------------
       3. Manual logout links (#logoutBtn etc.) should also
          clear the session flag, not just navigate away.
          Hook any element with id="logoutBtn" or
          class="logout-link" automatically.
       --------------------------------------------------- */
    document.addEventListener("DOMContentLoaded", function () {
        document.querySelectorAll("#logoutBtn, .logout-link").forEach(function (el) {
            el.addEventListener("click", function () {
                sessionStorage.removeItem("smartgst_loggedin");
                // let the normal href navigation proceed (login.html?loggedout=1)
            });
        });
    });

})();
