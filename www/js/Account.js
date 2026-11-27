// =================================================================
// account.js
// Handles: Your Profile modal + Change Password modal + Company
// Profile modal (all three "My Account" dropdown items).
//
// These three used to also be duplicated inside dashboard.js
// (section 4), which meant pages loading both scripts registered
// TWO submit handlers per form — double SweetAlert popups, double
// resets, etc. That duplicate code has been removed from
// dashboard.js; this file is now the single source of truth for
// all three modals, on every page.
// =================================================================
$(document).ready(function () {

    // -----------------------------------------------------------
    // Disable native browser validation popups at runtime, so the
    // `required` attributes in the HTML don't block SweetAlert from
    // showing. Guarded with null checks so a page that only has some
    // of these modals won't throw and abort the rest of this block.
    // -----------------------------------------------------------
    ["profileForm", "changePasswordForm", "companyProfileForm"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.setAttribute("novalidate", "novalidate");
    });

    function swAlert(icon, title, text, focusEl) {
        return Swal.fire({ icon, title, text, confirmButtonColor: "#0000AD" }).then(function () {
            if (focusEl) focusEl.focus();
        });
    }

    // -----------------------------------------------------------
    // Mark a single field invalid (red border) or valid (clears it).
    // Used alongside swAlert so the empty/incorrect field is also
    // visually flagged on the form itself, not just in the popup.
    // -----------------------------------------------------------
    function markInvalid($el) {
        $el.addClass("is-invalid").removeClass("is-valid");
    }
    function markValid($el) {
        $el.addClass("is-valid").removeClass("is-invalid");
    }
    function clearValidation($form) {
        $form.find(".is-invalid, .is-valid").removeClass("is-invalid is-valid");
    }

    function openModal(id) { $(id).fadeIn(); }
    function closeModal(id) { $(id).fadeOut(); }

    // -----------------------------------------------------------
    // Open modals (from "My Account" dropdown links, if present)
    // -----------------------------------------------------------
    $("#profile-link").on("click", function (e) {
        e.preventDefault();
        $("#successAlert").hide();
        openModal("#profileModal");
    });

    $("#change-password-link").on("click", function (e) {
        e.preventDefault();
        $("#passwordSuccessAlert, #passwordErrorAlert").hide();
        openModal("#changePasswordModal");
    });

    $("#company-profile-link").on("click", function (e) {
        e.preventDefault();
        $("#companyProfileSuccessAlert").hide();
        openModal("#companyProfileModal");
    });

    // -----------------------------------------------------------
    // Close modals
    // -----------------------------------------------------------
    $("#profileModal .close-btn, #changePasswordModal .close-btn, #companyProfileModal .close-btn").on("click", function () {
        closeModal("#profileModal");
        closeModal("#changePasswordModal");
        closeModal("#companyProfileModal");
    });

    $(window).on("click", function (event) {
        if ($(event.target).is("#profileModal")) closeModal("#profileModal");
        if ($(event.target).is("#changePasswordModal")) closeModal("#changePasswordModal");
        if ($(event.target).is("#companyProfileModal")) closeModal("#companyProfileModal");
    });

    // -----------------------------------------------------------
    // Digit-only restriction for mobile number fields — blocks any
    // non-numeric character as the user types and caps input at 10
    // digits, so the field can never even contain something the
    // mobilePattern check below would reject.
    // -----------------------------------------------------------
    $("#userMobile, #companyProfileMobile").on("input", function () {
        let digits = this.value.replace(/[^0-9]/g, "");
        if (digits.length > 10) digits = digits.slice(0, 10);
        this.value = digits;
    });

    // -----------------------------------------------------------
    // Profile photo upload — click the avatar (or camera badge) to
    // pick a local image file. Instead of an automatic center-crop
    // (which was cutting off parts of non-square photos/logos), the
    // picked image opens in a crop dialog where you can drag and
    // zoom to choose exactly what stays inside the circle, using
    // Cropper.js. The result is resized to 200x200px with a circular
    // mask via <canvas>. It's only staged in `pendingAvatarPhoto`
    // until the Profile form is actually submitted — at which point
    // it's saved to localStorage and swapped into the navbar logo
    // (#companyLogo), independent of Full Name / company name.
    //
    // Requires Cropper.js to be loaded BEFORE this file:
    //   <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.css">
    //   <script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.js"></script>
    // If it's missing, this falls back to the old automatic
    // center-square crop so the feature still works, just without
    // manual repositioning.
    // -----------------------------------------------------------
    const $avatarPreview = $("#profileAvatarPreview");
    const $avatarInput = $("#profileAvatarInput");
    const $cropModal = $("#avatarCropModal");
    const $cropImage = document.getElementById("avatarCropImage");
    const AVATAR_SIZE = 200;
    let pendingAvatarPhoto = null;
    let cropperInstance = null;

    const savedAvatarPhoto = localStorage.getItem("profileAvatarPhoto");
    if (savedAvatarPhoto) {
        $avatarPreview.attr("src", savedAvatarPhoto);
        $("#companyLogo").attr("src", savedAvatarPhoto);
    }

    $("#profileAvatarEditBtn, #profileAvatarPreview").on("click", function () {
        $avatarInput.trigger("click");
    });

    // Circular-mask a canvas source (used for both the Cropper.js
    // path and the fallback path) and hand back a 200x200 PNG data URL
    function maskCircle(sourceCanvas, size) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(sourceCanvas, 0, 0, size, size);
        ctx.restore();
        return canvas.toDataURL("image/png");
    }

    // Fallback used only if Cropper.js isn't loaded on this page
    function autoCropImageToCircle(file, size, onDone, onError) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                const square = document.createElement("canvas");
                square.width = size;
                square.height = size;
                const sctx = square.getContext("2d");
                const srcSize = Math.min(img.width, img.height);
                const srcX = (img.width - srcSize) / 2;
                const srcY = (img.height - srcSize) / 2;
                sctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, size, size);
                onDone(maskCircle(square, size));
            };
            img.onerror = function () { onError(); };
            img.src = e.target.result;
        };
        reader.onerror = function () { onError(); };
        reader.readAsDataURL(file);
    }

    function openCropDialog(file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            $cropModal.css("display", "flex");
            $cropImage.src = e.target.result;

            if (cropperInstance) {
                cropperInstance.destroy();
                cropperInstance = null;
            }

            cropperInstance = new Cropper($cropImage, {
                aspectRatio: 1,
                viewMode: 1,
                dragMode: "move",
                autoCropArea: 1,
                cropBoxResizable: true,
                cropBoxMovable: true,
                background: false,
                guides: false,
                center: false,
                highlight: false
            });
        };
        reader.onerror = function () {
            swAlert("error", "Read Error", "Could not read the selected file.", null);
        };
        reader.readAsDataURL(file);
    }

    function closeCropDialog() {
        if (cropperInstance) {
            cropperInstance.destroy();
            cropperInstance = null;
        }
        $cropModal.css("display", "none");
        $cropImage.src = "";
    }

    $("#avatarCropSaveBtn").on("click", function () {
        if (!cropperInstance) return;
        const croppedCanvas = cropperInstance.getCroppedCanvas({
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            imageSmoothingQuality: "high"
        });
        if (!croppedCanvas) return;

        pendingAvatarPhoto = maskCircle(croppedCanvas, AVATAR_SIZE);
        $avatarPreview.attr("src", pendingAvatarPhoto);
        closeCropDialog();
    });

    $("#avatarCropCancelBtn, #avatarCropCloseBtn").on("click", function () {
        closeCropDialog();
    });

    $avatarInput.on("change", function () {
        const file = this.files && this.files[0];
        const fileInputEl = this;
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            swAlert("error", "Invalid File", "Please select an image file (JPG, PNG, etc).", null);
            fileInputEl.value = "";
            return;
        }

        const maxSizeBytes = 5 * 1024 * 1024; // 5MB guard
        if (file.size > maxSizeBytes) {
            swAlert("error", "File Too Large", "Please choose an image smaller than 5MB.", null);
            fileInputEl.value = "";
            return;
        }

        if (typeof Cropper === "function") {
            openCropDialog(file);
            fileInputEl.value = "";
        } else {
            console.warn("Cropper.js not loaded on this page — falling back to automatic center-crop.");
            autoCropImageToCircle(
                file,
                AVATAR_SIZE,
                function (dataUrl) {
                    pendingAvatarPhoto = dataUrl;
                    $avatarPreview.attr("src", dataUrl);
                    fileInputEl.value = "";
                },
                function () {
                    swAlert("error", "Invalid Image", "That file could not be read as an image.", null);
                    fileInputEl.value = "";
                }
            );
        }
    });


    // on the page — sidebar company/account name, "My Account"
    // dropdown label, etc. Also persists it in localStorage so it
    // survives a page reload / navigation to another page.
    // -----------------------------------------------------------
    function setAccountDisplayName(name) {
        if (!name) return;

        localStorage.setItem("accountDisplayName", name);

        // Common places a display name might live — update whichever exist
        $(".company-name").text(name);
        $("#accountDisplayName").text(name);
        $(".top-menu-item > a").contents().filter(function () {
            return this.nodeType === 3; // text node only, keep the icon
        }).first().replaceWith(" " + name + " ");
    }

    // NOTE: no longer restoring a saved Full Name into the navbar
    // label on page load — Your Profile's Full Name is independent
    // of the "My Account" dropdown label now. Clear any stale value
    // left over from before this change so it can't resurface.
    localStorage.removeItem("accountDisplayName");

    // -----------------------------------------------------------
    // Your Profile form — mandatory field validation + save
    // -----------------------------------------------------------
    $("#profileForm").on("submit", function (e) {
        e.preventDefault();

        const $fullName = $("#userName");
        const $email = $("#userEmail");
        const $userMobile = $("#userMobile");
        const fullName = $fullName.val().trim();
        const email = $email.val().trim();
        const userMobile = $userMobile.val().trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobilePattern = /^[0-9]{10}$/;

        clearValidation($(this));

        if (!fullName) {
            markInvalid($fullName);
            swAlert("warning", "Full Name Required", "Please enter your Full Name.", document.getElementById("userName"));
            return;
        }
        markValid($fullName);

        if (!email) {
            markInvalid($email);
            swAlert("warning", "Email Required", "Please enter your Email Address.", document.getElementById("userEmail"));
            return;
        }
        if (!emailPattern.test(email)) {
            markInvalid($email);
            swAlert("error", "Invalid Email", "Please enter a valid email address (e.g. name@example.com).", document.getElementById("userEmail"));
            return;
        }
        markValid($email);

        if (!userMobile) {
            markInvalid($userMobile);
            swAlert("warning", "Mobile Number Required", "Please enter your Mobile Number.", document.getElementById("userMobile"));
            return;
        }
        if (!mobilePattern.test(userMobile)) {
            markInvalid($userMobile);
            swAlert("error", "Invalid Mobile Number", "Please enter a valid 10-digit mobile number (digits only).", document.getElementById("userMobile"));
            return;
        }
        markValid($userMobile);

        Swal.fire({
            icon: "success",
            title: "Profile Updated",
            text: "Your profile has been updated successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#successAlert").fadeIn();
            // NOTE: intentionally NOT calling setAccountDisplayName(fullName)
            // here. The "My Account" dropdown label in the top navbar
            // (e.g. "inRGb Solution") reflects the Company Profile name,
            // not the individual's Full Name from Your Profile — so
            // saving Your Profile no longer overwrites it.

            // Profile photo, however, DOES apply to the navbar logo —
            // only now, on confirmed save, not the moment a file is picked.
            if (pendingAvatarPhoto) {
                localStorage.setItem("profileAvatarPhoto", pendingAvatarPhoto);
                $("#companyLogo").attr("src", pendingAvatarPhoto);
                pendingAvatarPhoto = null;
            }
        });
    });

    // -----------------------------------------------------------
    // Change Password form — mandatory field validation + save
    // -----------------------------------------------------------
    $("#changePasswordForm").on("submit", function (e) {
        e.preventDefault();

        const $oldPassword = $("#oldPassword");
        const $newPassword = $("#newPassword");
        const $confirmPassword = $("#confirmPassword");
        const oldPassword = $oldPassword.val();
        const newPassword = $newPassword.val();
        const confirmPassword = $confirmPassword.val();

        clearValidation($(this));

        if (!oldPassword) {
            markInvalid($oldPassword);
            swAlert("warning", "Old Password Required", "Please enter your Old Password.", document.getElementById("oldPassword"));
            return;
        }
        markValid($oldPassword);

        if (!newPassword) {
            markInvalid($newPassword);
            swAlert("warning", "New Password Required", "Please enter a New Password.", document.getElementById("newPassword"));
            return;
        }
        if (newPassword.length < 6) {
            markInvalid($newPassword);
            swAlert("error", "Password Too Short", "New Password must be at least 6 characters long.", document.getElementById("newPassword"));
            return;
        }
        markValid($newPassword);

        if (!confirmPassword) {
            markInvalid($confirmPassword);
            swAlert("warning", "Confirm Password Required", "Please re-enter your New Password to confirm.", document.getElementById("confirmPassword"));
            return;
        }
        if (newPassword !== confirmPassword) {
            markInvalid($confirmPassword);
            $("#passwordErrorAlert").fadeIn();
            $("#passwordSuccessAlert").hide();
            swAlert("error", "Passwords Do Not Match", "New Password and Confirm Password must be identical.", document.getElementById("confirmPassword"));
            return;
        }
        markValid($confirmPassword);

        $("#passwordErrorAlert").hide();

        Swal.fire({
            icon: "success",
            title: "Password Changed",
            text: "Your password has been updated successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#changePasswordForm")[0].reset();
            $("#passwordSuccessAlert").fadeIn();
            closeModal("#changePasswordModal");
        });
    });

    // -----------------------------------------------------------
    // Company Profile form — mandatory field validation + save
    //
    // Expects these IDs in the HTML modal:
    //   #companyProfileForm, #companyProfileName, #companyProfileGst,
    //   #companyProfileMobile, #companyProfileAddress,
    //   #companyProfileSuccessAlert
    // and a trigger link with id="company-profile-link" in the
    // "My Account" dropdown.
    // -----------------------------------------------------------
    $("#companyProfileForm").on("submit", function (e) {
        e.preventDefault();

        const $companyName = $("#companyProfileName");
        const $companyMobile = $("#companyProfileMobile");
        const $companyAddress = $("#companyProfileAddress");
        const companyName = $companyName.val().trim();
        const companyGst = $("#companyProfileGst").val().trim();
        const companyMobile = $companyMobile.val().trim();
        const companyAddress = $companyAddress.val().trim();
        const mobilePattern = /^[0-9]{10}$/;

        clearValidation($(this));

        if (!companyName) {
            markInvalid($companyName);
            swAlert("warning", "Company Name Required", "Please enter the Company Name.", document.getElementById("companyProfileName"));
            return;
        }
        markValid($companyName);

        if (!companyMobile) {
            markInvalid($companyMobile);
            swAlert("warning", "Mobile No Required", "Please enter the Company Mobile Number.", document.getElementById("companyProfileMobile"));
            return;
        }
        if (!mobilePattern.test(companyMobile)) {
            markInvalid($companyMobile);
            swAlert("error", "Invalid Mobile No", "Please enter a valid 10-digit mobile number (digits only).", document.getElementById("companyProfileMobile"));
            return;
        }
        markValid($companyMobile);

        if (!companyAddress) {
            markInvalid($companyAddress);
            swAlert("warning", "Address Required", "Please enter the Company Address.", document.getElementById("companyProfileAddress"));
            return;
        }
        markValid($companyAddress);

        Swal.fire({
            icon: "success",
            title: "Company Profile Updated",
            text: "Company profile has been updated successfully.",
            confirmButtonColor: "#0000AD"
        }).then(function () {
            $("#companyProfileSuccessAlert").fadeIn();
            if (companyName) $(".company-name").text(companyName);
            closeModal("#companyProfileModal");
        });
    });

    // -----------------------------------------------------------
    // Show/hide password toggle (eye icon) — used in the Change
    // Password modal
    // -----------------------------------------------------------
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

});
