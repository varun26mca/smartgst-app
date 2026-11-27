/* =========================================================
   LOGIN PAGE SCRIPT
   - Plays intro video before showing login
   - Handles login
   - Shows timeout/logout messages
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* ---------------------------------------------------
       1. INTRO VIDEO OVERLAY
    --------------------------------------------------- */
    var introOverlay = document.getElementById("introOverlay");
    var introVideo = document.getElementById("introVideo");
    var appShell = document.querySelector(".app-shell");

    var params = new URLSearchParams(window.location.search);

    // Skip intro only if timeout occurred
    var cameFromTimeout = params.get("timeout") === "1";

    // Don't replay intro in the same tab
    var alreadyPlayedIntro =
        sessionStorage.getItem("smartgst_intro_played") === "1";

    var skipIntro = cameFromTimeout || alreadyPlayedIntro;

    function showLoginForm() {
        if (introOverlay) {
            introOverlay.classList.add("hidden");
        }

        if (appShell) {
            appShell.classList.remove("hidden");
        }

        sessionStorage.setItem("smartgst_intro_played", "1");
    }

    if (introOverlay && introVideo && !skipIntro) {

        if (appShell) {
            appShell.classList.add("hidden");
        }

        introVideo.addEventListener("ended", showLoginForm);
        introVideo.addEventListener("error", showLoginForm);

        // Safety timeout
        setTimeout(showLoginForm, 15000);

        introVideo.play().catch(function () {
            showLoginForm();
        });

    } else {
        showLoginForm();
    }

    /* ---------------------------------------------------
       2. SHOW / HIDE PASSWORD
    --------------------------------------------------- */

    var togglePass = document.getElementById("togglePass");
    var passwordInput = document.getElementById("password");

    if (togglePass && passwordInput) {

        togglePass.addEventListener("click", function () {

            var isPassword = passwordInput.type === "password";

            passwordInput.type = isPassword ? "text" : "password";

            togglePass.classList.toggle("is-visible", isPassword);

        });

    }

    /* ---------------------------------------------------
       3. LOGIN FORM
    --------------------------------------------------- */

    var loginForm = document.getElementById("loginForm");

    // Shows a SweetAlert2 popup only -- no inline error text is used anymore.
    function showLoginAlert(message) {
        if (typeof Swal !== "undefined") {
            Swal.fire({
                icon: "error",
                title: "Login Failed",
                text: message,
                confirmButtonText: "OK"
            });
        }
    }

    if (loginForm) {

        loginForm.addEventListener("submit", function (e) {

            e.preventDefault();

            var userName = document.getElementById("userName").value.trim();
            var password = document.getElementById("password").value.trim();

            // Either field left blank -> same "invalid" messaging as a wrong
            // credential attempt.
            if (!userName || !password) {

                showLoginAlert("Username and Password is invalid.");

                return;
            }

            if (typeof showPageLoader === "function") {
                showPageLoader();
            }

            // Replace this with your real authentication
            setTimeout(function () {

                // TODO: hook this up to your real credential check.
                var loginSuccess = (userName === "mva" && password === "admin");

                if (loginSuccess) {

                    sessionStorage.setItem("smartgst_loggedin", "1");

                    // Remove old query parameters
                    window.history.replaceState({}, document.title, "login.html");

                    // Go to dashboard
                    window.location.href = "index.html";

                } else {

                    if (typeof hidePageLoader === "function") {
                        hidePageLoader();
                    }

                    showLoginAlert("Username and Password is invalid.");

                    // Password field is left as-is (not cleared/refocused).

                }

            }, 600);

        });

    }

    /* ---------------------------------------------------
       4. LOGIN PAGE MESSAGES
    --------------------------------------------------- */

    var errorMsg = document.getElementById("errorMsg");

    if (errorMsg) {

        if (params.get("timeout") === "1") {

            errorMsg.textContent =
                "You were logged out due to inactivity. Please log in again.";

        } else if (params.get("logoutsuccess") === "1") {

            errorMsg.textContent = "Logout successful.";

            // Remove the query parameter after showing once
            window.history.replaceState({}, document.title, "login.html");

        }

    }

});