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
    var changePasswordForm = document.getElementById('changePasswordForm');

    // ---------------- Show/Hide password — eye icon toggle ----------------
    // Expects markup like:
    // <input type="password" id="oldPassword">
    // <i class="fa fa-eye-slash toggle-password" data-target="oldPassword"></i>
    document.querySelectorAll('.toggle-password').forEach(function (icon) {
        icon.addEventListener('click', function () {
            var targetId = icon.getAttribute('data-target');
            var targetInput = targetId ? document.getElementById(targetId) : null;
            if (!targetInput) return;

            if (targetInput.type === 'password') {
                targetInput.type = 'text';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            } else {
                targetInput.type = 'password';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            }
        });
    });

    // ---------------- Change Password submit — SweetAlert validation ----------------
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var oldVal = oldPasswordInput ? oldPasswordInput.value : '';
            var newVal = newPasswordInput ? newPasswordInput.value : '';
            var confirmVal = confirmPasswordInput ? confirmPasswordInput.value : '';

            if (!oldVal) {
                Swal.fire({ icon: 'warning', title: 'Old Password Required', text: 'Please enter your Old Password.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (oldPasswordInput) oldPasswordInput.focus(); });
                return;
            }

            if (!newVal) {
                Swal.fire({ icon: 'warning', title: 'New Password Required', text: 'Please enter a New Password.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (newPasswordInput) newPasswordInput.focus(); });
                return;
            }

            if (newVal.length < 6) {
                Swal.fire({ icon: 'error', title: 'Invalid New Password', text: 'New Password must be at least 6 characters.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (newPasswordInput) newPasswordInput.focus(); });
                return;
            }

            if (oldVal && newVal === oldVal) {
                Swal.fire({ icon: 'error', title: 'Invalid New Password', text: 'New Password must be different from Old Password.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (newPasswordInput) newPasswordInput.focus(); });
                return;
            }

            if (!confirmVal) {
                Swal.fire({ icon: 'warning', title: 'Confirm Password Required', text: 'Please re-enter the New Password to confirm.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (confirmPasswordInput) confirmPasswordInput.focus(); });
                return;
            }

            if (confirmVal !== newVal) {
                Swal.fire({ icon: 'error', title: 'Passwords Do Not Match', text: 'New Password and Confirm Password must match.', confirmButtonColor: '#0000AD' })
                    .then(function () { if (confirmPasswordInput) confirmPasswordInput.focus(); });
                return;
            }

            Swal.fire({
                icon: 'success',
                title: 'Password Changed',
                text: 'Your password has been updated successfully.',
                confirmButtonColor: '#0000AD'
            }).then(function () {
                changePasswordForm.reset();
                var modalEl = document.getElementById('changePasswordModal');
                if (modalEl) modalEl.classList.remove('show');

                // Reset any eye icons back to hidden state
                document.querySelectorAll('.toggle-password').forEach(function (icon) {
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                });
                [oldPasswordInput, newPasswordInput, confirmPasswordInput].forEach(function (input) {
                    if (input) input.type = 'password';
                });
            });
        });
    }

    ['change-password-link', 'change-password-link1'].forEach(function (id) {
        var link = document.getElementById(id);
        if (link) {
            link.addEventListener('click', function () {
                if (changePasswordForm) changePasswordForm.reset();

                // Also reset password visibility state when reopening the modal
                document.querySelectorAll('.toggle-password').forEach(function (icon) {
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                });
                [oldPasswordInput, newPasswordInput, confirmPasswordInput].forEach(function (input) {
                    if (input) input.type = 'password';
                });
            });
        }
    });
});