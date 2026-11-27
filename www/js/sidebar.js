/* =========================================================
   LEFT SIDEBAR NAVIGATION - JS
   Pairs with sidebar.css. Click-only (no hover) for submenus.
   ========================================================= */
document.addEventListener('DOMContentLoaded', function () {

    var mainnav = document.querySelector('.mainnav');
    if (!mainnav) return;

    var body = document.body;

    /* ---------------------------------------------------
       1. SUBMENU TOGGLE (click only, all levels)
       --------------------------------------------------- */
    var allItems = mainnav.querySelectorAll('ul li');

    allItems.forEach(function (item) {
        var link = item.querySelector(':scope > a');
        var submenu = item.querySelector(':scope > .submenu');

        if (!link || !submenu) return; // no submenu = normal link, let it navigate

        link.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            if (mainnav.classList.contains('collapsed')) {
                openFlyout(item, submenu);
                return;
            }

            var isOpen = item.classList.contains('open');

            // close sibling items at the same level (accordion behavior)
            var siblings = item.parentElement.children;
            for (var i = 0; i < siblings.length; i++) {
                if (siblings[i] !== item) {
                    siblings[i].classList.remove('open');
                    siblings[i].querySelectorAll('li.open').forEach(function (el) {
                        el.classList.remove('open');
                    });
                }
            }

            item.classList.toggle('open', !isOpen);
        });
    });

    // close all open submenus when clicking outside the sidebar
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.mainnav')) {
            mainnav.querySelectorAll('li.open').forEach(function (item) {
                item.classList.remove('open');
            });
            closeAllFlyouts();
        }
    });

    /* ---------------------------------------------------
       2. COLLAPSED-STATE FLYOUTS (click, positioned via JS)
       --------------------------------------------------- */
    function closeAllFlyouts() {
        document.querySelectorAll('.flyout-open').forEach(function (el) {
            el.classList.remove('flyout-open');
            el.style.top = '';
            el.style.left = '';
        });
    }

    function openFlyout(item, submenu) {
        var wasOpen = submenu.classList.contains('flyout-open');
        var parentFlyout = item.closest('.flyout-open');

        // close other flyouts at the same level, but keep ancestor flyout open
        var levelSelector = parentFlyout
            ? ':scope > .submenu.flyout-open'
            : '.mainnav > ul > li > .submenu.flyout-open';

        document.querySelectorAll(levelSelector).forEach(function (el) {
            if (el !== submenu) {
                el.classList.remove('flyout-open');
                el.style.top = '';
                el.style.left = '';
            }
        });

        if (wasOpen) {
            submenu.classList.remove('flyout-open');
            return;
        }

        var rect = item.getBoundingClientRect();
        submenu.style.top = rect.top + 'px';
        submenu.style.left = parentFlyout
            ? parentFlyout.getBoundingClientRect().right + 'px'
            : rect.right + 'px';
        submenu.classList.add('flyout-open');
    }

    /* ---------------------------------------------------
       3. DESKTOP COLLAPSE / EXPAND TOGGLE
       --------------------------------------------------- */
    var collapseBtn = document.querySelector('.sidebar-collapse-btn');
    if (collapseBtn) {
        collapseBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            mainnav.classList.toggle('collapsed');
            body.classList.toggle('sidebar-collapsed', mainnav.classList.contains('collapsed'));

            // collapsing should reset any open inline submenus + flyouts
            mainnav.querySelectorAll('li.open').forEach(function (item) {
                item.classList.remove('open');
            });
            closeAllFlyouts();
        });
    }

    /* ---------------------------------------------------
       4. MOBILE OFF-CANVAS DRAWER (.menu-toggle button)
       --------------------------------------------------- */
    var menuToggle = document.querySelector('.menu-toggle');
    var backdrop = document.querySelector('.sidebar-backdrop');

    function openDrawer() {
        mainnav.classList.add('active');
        if (backdrop) backdrop.classList.add('active');
        body.classList.add('nav-open');
    }

    function closeDrawer() {
        mainnav.classList.remove('active');
        if (backdrop) backdrop.classList.remove('active');
        body.classList.remove('nav-open');
    }

    if (menuToggle) {
        menuToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            if (mainnav.classList.contains('active')) {
                closeDrawer();
            } else {
                openDrawer();
            }
        });
    }

    if (backdrop) {
        backdrop.addEventListener('click', closeDrawer);
    }

    // close drawer on window resize back to desktop
    window.addEventListener('resize', function () {
        if (window.innerWidth > 768 && mainnav.classList.contains('active')) {
            closeDrawer();
        }
    });

    /* ---------------------------------------------------
       5. "MY ACCOUNT" TOP-RIGHT MENU (click only)
       --------------------------------------------------- */
    var topMenuItems = document.querySelectorAll('.top-menu-item');

    topMenuItems.forEach(function (item) {
        var trigger = item.querySelector(':scope > a') || item;
        var topSubmenu = item.querySelector('.top-submenu');
        if (!topSubmenu) return;

        trigger.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            var isOpen = topSubmenu.classList.contains('open');

            document.querySelectorAll('.top-submenu.open').forEach(function (el) {
                el.classList.remove('open');
            });

            topSubmenu.classList.toggle('open', !isOpen);
        });
    });

    document.addEventListener('click', function (e) {
        if (!e.target.closest('.top-menu-item')) {
            document.querySelectorAll('.top-submenu.open').forEach(function (el) {
                el.classList.remove('open');
            });
        }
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

// Example: populate from localStorage, API, or session
document.addEventListener('DOMContentLoaded', function () {
    const companyLogo = document.getElementById('companyLogo');
    const companyName = document.getElementById('companyName');

    // Replace with your actual data source (API call, session, etc.)
    fetch('/api/company-profile')
        .then(res => res.json())
        .then(data => {
            companyLogo.src = data.logoUrl;
            companyName.textContent = data.companyName;
        })
        .catch(() => {
            companyLogo.src = '../assets/images/default-logo.png';
            companyName.textContent = 'Your Company';
        });
});