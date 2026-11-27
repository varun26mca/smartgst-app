// ============================================================
// Bank Information: all-India bank list, logo chip, IFSC lookup
// ============================================================
document.addEventListener('DOMContentLoaded', function () {

    // Real bank logo artwork isn't bundled here, so the chip shows a generic
    // bank icon -- swap the <i> in updateBankChip() below for an
    // <img src="images/banks/<bank>.png"> once real bank logo assets exist.
    var INDIAN_BANKS = [
        "AU Small Finance Bank", "Airtel Payments Bank", "Axis Bank", "Bank of America",
        "Bank of Baroda", "Bank of India", "Bank of Maharashtra", "Bandhan Bank",
        "Barclays Bank", "Canara Bank", "Capital Small Finance Bank", "Central Bank of India",
        "Citibank", "City Union Bank", "CSB Bank", "DBS Bank India", "DCB Bank",
        "Deutsche Bank", "Dhanlaxmi Bank", "Equitas Small Finance Bank",
        "ESAF Small Finance Bank", "Federal Bank", "HDFC Bank", "HSBC", "ICICI Bank",
        "IDBI Bank", "India Post Payments Bank", "Indian Bank", "Indian Overseas Bank",
        "IndusInd Bank", "Jammu & Kashmir Bank", "Jana Small Finance Bank",
        "Jio Payments Bank", "Karnataka Bank", "Karur Vysya Bank", "Kotak Mahindra Bank",
        "Nainital Bank", "North East Small Finance Bank", "NSDL Payments Bank",
        "Punjab & Sind Bank", "Punjab National Bank", "RBL Bank",
        "Shivalik Small Finance Bank", "South Indian Bank", "Standard Chartered Bank",
        "State Bank of India", "Suryoday Small Finance Bank", "Tamilnad Mercantile Bank",
        "UCO Bank", "Ujjivan Small Finance Bank", "Union Bank of India",
        "Utkarsh Small Finance Bank", "YES Bank"
    ];

    var bankSelect = document.getElementById('bankName');
    var bankLogoChip = document.getElementById('bankLogoChip');

    INDIAN_BANKS.slice().sort().forEach(function (bank) {
        var opt = document.createElement('option');
        opt.value = bank;
        opt.textContent = bank;
        bankSelect.appendChild(opt);
    });

    // Simple generic bank icon in the chip -- swap the <i> below for an
    // <img src="images/banks/<bank>.png"> once real bank logo assets exist.
    function updateBankChip(bankName) {
        bankLogoChip.style.background = bankName ? '#12305e' : '#fff';
        bankLogoChip.innerHTML = '<i class="fa-solid fa-building-columns" style="color:' + (bankName ? '#fff' : '#9aa0a6') + ';"></i>';
    }

    bankSelect.addEventListener('change', function () {
        updateBankChip(this.value);
    });

    // ---- IFSC lookup (auto-fills Bank Name + Branch) ----
    var ifscInput = document.getElementById('ifscCode');
    var ifscStatus = document.getElementById('ifscStatus');
    var bankBranch = document.getElementById('bankBranch');
    var ifscTimer = null;

    function setStatus(text, cls) {
        ifscStatus.textContent = text;
        ifscStatus.className = 'ifsc-status' + (cls ? ' ' + cls : '');
    }

    ifscInput.addEventListener('input', function () {
        this.value = this.value.toUpperCase();
        clearTimeout(ifscTimer);
        var code = this.value.trim();

        if (!code) { setStatus(''); return; }
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
            setStatus(code.length >= 11 ? 'Invalid IFSC format' : '', code.length >= 11 ? 'err' : '');
            return;
        }

        setStatus('Looking up IFSC…', 'busy');
        ifscTimer = setTimeout(function () {
            fetch('https://ifsc.razorpay.com/' + code)
                .then(function (res) { if (!res.ok) throw new Error('not found'); return res.json(); })
                .then(function (data) {
                    setStatus('Verified: ' + data.BANK + ', ' + data.BRANCH, 'ok');
                    bankBranch.value = data.BRANCH || bankBranch.value;

                    // Try to match the returned bank name to an option in the dropdown
                    var matched = Array.prototype.find.call(bankSelect.options, function (opt) {
                        return opt.value && data.BANK && (
                            data.BANK.toLowerCase().indexOf(opt.value.toLowerCase()) !== -1 ||
                            opt.value.toLowerCase().indexOf(data.BANK.toLowerCase()) !== -1
                        );
                    });
                    if (matched) {
                        bankSelect.value = matched.value;
                    } else if (data.BANK) {
                        // Bank not in the curated list -- add it so it's still selectable
                        var opt = document.createElement('option');
                        opt.value = data.BANK;
                        opt.textContent = data.BANK;
                        bankSelect.appendChild(opt);
                        bankSelect.value = data.BANK;
                    }
                    updateBankChip(bankSelect.value);
                })
                .catch(function () {
                    setStatus('IFSC not found', 'err');
                });
        }, 400);
    });

    updateBankChip('');
});

        // ============================================================
        // Mobile number fields: digits only, max 10
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {
            ['profileMobile'].forEach(function (id) {
                var field = document.getElementById(id);
                if (field) {
                    field.addEventListener('input', function () {
                        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 10);
                    });
                }
            });
        });

        // ============================================================
        // CIN field: force uppercase as the user types
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {
            var cinField = document.getElementById('cinNumber');
        if (cinField) {
            cinField.addEventListener('input', function () {
                this.value = this.value.toUpperCase();
            });
            }
        });

        // ============================================================
        // GST Customer (Yes/No) -> toggles GST No mandatory field
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {
            var gstCustomer = document.getElementById('gstCustomer');
        var gstTextBox = document.getElementById('gstTextBox');
        var gstRequiredMark = document.getElementById('gstRequiredMark');

        function toggleGSTField() {
                if (gstCustomer.value === 'Yes') {
            gstTextBox.disabled = false;
        gstTextBox.required = true;
        gstRequiredMark.style.display = 'inline';
                } else {
            gstTextBox.disabled = true;
        gstTextBox.required = false;
        gstTextBox.value = '';
        gstRequiredMark.style.display = 'none';
                }
            }

        gstCustomer.addEventListener('change', toggleGSTField);
        toggleGSTField(); // sync on page load
        });

        // ============================================================
        // Sequential mandatory field validation across tabs, then Save
        // Order: Your Profile -> Company Profile -> Bank Information
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {
            var form = document.getElementById('complaintForm');
        var btnSubmit = document.getElementById('btnSubmit');

        var fieldLabels = {
            profileFullName: 'Full Name',
        profileMobile: 'Mobile Number',
        companyNameField: 'Company Name',
        contactPerson: 'Contact Person',
        gstTextBox: 'GST No',
        bankName: 'Bank Name',
        bankBranch: 'Bank Branch',
        ifscCode: 'IFSC Code',
        accountNo: 'Account No'
            };

        // Map each required field to the tab it lives in, so validation can
        // switch to the right tab before focusing the field.
        var fieldTab = {
            profileFullName: 'yourProfile',
        profileMobile: 'yourProfile',
        companyNameField: 'companyProfile',
        contactPerson: 'companyProfile',
        gstTextBox: 'companyProfile',
        bankName: 'bankInfo',
        bankBranch: 'bankInfo',
        ifscCode: 'bankInfo',
        accountNo: 'bankInfo'
            };

        // The three tabs, in the order they must be validated
        var tabOrder = ['yourProfile', 'companyProfile', 'bankInfo'];

        // Required field ids grouped by tab
        var tabFieldIds = {
            yourProfile: ['profileFullName', 'profileMobile'],
        companyProfile: ['companyNameField', 'contactPerson', 'gstTextBox'],
        bankInfo: ['bankName', 'bankBranch', 'ifscCode', 'accountNo']
            };

        function validateField(field) {
                if (field.disabled) return true;
        var value = (field.value || '').trim();
        var label = fieldLabels[field.id] || field.name || 'This field';

        if (!value) {
                    if (fieldTab[field.id] && window.activateSectionTab) window.activateSectionTab(fieldTab[field.id]);
        Swal.fire({
            icon: 'warning',
        title: label + ' is required',
        confirmButtonText: 'OK'
                    });
        field.focus();
        return false;
                }

        if (field.id === 'profileMobile' && !/^\d{10}$/.test(value)) {
                    if (fieldTab[field.id] && window.activateSectionTab) window.activateSectionTab(fieldTab[field.id]);
        Swal.fire({
            icon: 'warning',
        title: 'Enter a valid 10-digit Mobile Number',
        confirmButtonText: 'OK'
                    });
        field.focus();
        return false;
                }

        if (field.id === 'gstTextBox' && value.length !== 15) {
                    if (fieldTab[field.id] && window.activateSectionTab) window.activateSectionTab(fieldTab[field.id]);
        Swal.fire({
            icon: 'warning',
        title: 'GST No must be 15 characters',
        confirmButtonText: 'OK'
                    });
        field.focus();
        return false;
                }

        if (field.id === 'ifscCode' && !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(value)) {
                    if (fieldTab[field.id] && window.activateSectionTab) window.activateSectionTab(fieldTab[field.id]);
        Swal.fire({
            icon: 'warning',
        title: 'Enter a valid IFSC Code',
        confirmButtonText: 'OK'
                    });
        field.focus();
        return false;
                }

        return true;
            }

        // Validates one tab's required fields. Returns true only if all pass.
        function validateTab(tabKey) {
                var ids = tabFieldIds[tabKey] || [];
        for (var i = 0; i < ids.length; i++) {
                    var field = document.getElementById(ids[i]);
        if (!field) continue;
        if (!validateField(field)) return false;
                }
        return true;
            }

        // Which tab is currently showing.
        function getCurrentTabKey() {
                var activeBtn = document.querySelector('.acp-tab-btn.active');
        return activeBtn ? activeBtn.getAttribute('data-tab') : tabOrder[0];
            }

        var stepLabels = {
            yourProfile: 'Your Profile',
        companyProfile: 'Company Profile',
        bankInfo: 'Bank Information'
            };

        // Save works step-by-step, one tab at a time:
        // Your Profile -> validate -> advance to Company Profile
        // Company Profile -> validate -> advance to Bank Information
        // Bank Information -> validate -> final save, then go to the dashboard
        btnSubmit.addEventListener('click', function () {
                var currentKey = getCurrentTabKey();
        if (!validateTab(currentKey)) return;

        var currentIndex = tabOrder.indexOf(currentKey);
        var isLastTab = currentIndex === tabOrder.length - 1;

        if (!isLastTab) {
                    var nextKey = tabOrder[currentIndex + 1];
        if (window.activateSectionTab) window.activateSectionTab(nextKey);

        Swal.fire({
            icon: 'success',
        title: (stepLabels[currentKey] || 'Step') + ' saved',
        toast: true,
        position: 'top-end',
        timer: 1300,
        showConfirmButton: false
                    });
        return;
                }

        // Last tab (Bank Information) passed validation -> final save.
        // TODO: wire this up to your actual save/API call.

        Swal.fire({
            icon: 'success',
        title: 'Profile Updated Successfully',
        text: 'Client details have been saved.',
        confirmButtonText: 'OK'
                }).then(function () {
            // Final save -- fields are left as-is (not reset/cleared).
            window.location.href = '../index.html';
                });
            });
        });

        // ============================================================
        // Cancel button: clear all entered data back to a fresh page
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {

            // Clears every field back to a fresh form. Shared by the Cancel
            // button and by a successful Save, so Save can reset the page
            // for the next entry instead of navigating away.
            function resetAcpForm() {
                var form = document.getElementById('complaintForm');
                if (form) form.reset();

                var gstTextBox = document.getElementById('gstTextBox');
                var gstRequiredMark = document.getElementById('gstRequiredMark');
                if (gstTextBox) {
                    gstTextBox.value = '';
                    gstTextBox.disabled = true;
                    gstTextBox.required = false;
                }
                if (gstRequiredMark) gstRequiredMark.style.display = 'none';

                var gstCustomer = document.getElementById('gstCustomer');
                if (gstCustomer) gstCustomer.value = 'No';

                var financialYear = document.getElementById('financialYear');
                if (financialYear) financialYear.value = '26-27';

                var companystate = document.getElementById('companystate');
                if (companystate) companystate.selectedIndex = 0;

                var profilePreview = document.getElementById('profileImagePreview');
                var editProfileBtn = document.getElementById('btnEditProfileImage');
                if (profilePreview) profilePreview.innerHTML = '<i class="fa-solid fa-user" style="font-size:48px;"></i>';
                if (editProfileBtn) editProfileBtn.disabled = true;

                var invoicePreview = document.getElementById('invoiceLogoPreview');
                var editInvoiceBtn = document.getElementById('btnEditInvoiceLogo');
                if (invoicePreview) {
                    invoicePreview.innerHTML = 'No logo selected';
                    invoicePreview.classList.remove('rect');
                }
                if (editInvoiceBtn) editInvoiceBtn.disabled = true;

                var squareRadio = document.querySelector('input[name="invoiceLogoShape"][value="square"]');
                if (squareRadio) squareRadio.checked = true;

                var qrPreviewReset = document.getElementById('qrCodePreview');
                if (qrPreviewReset) qrPreviewReset.innerHTML = '<i class="fa-solid fa-qrcode" style="font-size:30px;"></i>';

                var sigPreviewReset = document.getElementById('signaturePreview');
                var editSigBtnReset = document.getElementById('btnEditSignature');
                if (sigPreviewReset) sigPreviewReset.innerHTML = '<i class="fa-solid fa-signature" style="font-size:20px;"></i>';
                if (editSigBtnReset) editSigBtnReset.disabled = true;

                var profileInput = document.getElementById('profileImageInput');
                var invoiceInput = document.getElementById('invoiceLogoInput');
                var qrInputReset = document.getElementById('qrCodeInput');
                var signatureInputReset = document.getElementById('signatureInput');
                if (profileInput) profileInput.value = '';
                if (invoiceInput) invoiceInput.value = '';
                if (qrInputReset) qrInputReset.value = '';
                if (signatureInputReset) signatureInputReset.value = '';
                document.dispatchEvent(new CustomEvent('logosCleared'));

                var ifscStatus = document.getElementById('ifscStatus');
                if (ifscStatus) { ifscStatus.textContent = ''; ifscStatus.className = 'ifsc-status'; }
                var bankLogoChip = document.getElementById('bankLogoChip');
                if (bankLogoChip) { bankLogoChip.style.background = '#fff'; bankLogoChip.innerHTML = '<i class="fa-solid fa-building-columns" style="color:#9aa0a6;"></i>'; }

                if (window.activateSectionTab) window.activateSectionTab('yourProfile');
            }

            window.resetAcpForm = resetAcpForm;

        var btnCancel = document.getElementById('btnCancel');

        btnCancel.addEventListener('click', function () {
            Swal.fire({
                icon: 'question',
                title: 'Discard changes?',
                text: 'All entered data will be cleared.',
                showCancelButton: true,
                confirmButtonText: 'Yes, clear it',
                cancelButtonText: 'No, keep editing'
            }).then(function (result) {
                if (!result.isConfirmed) return;

                resetAcpForm();

                Swal.fire({
                    icon: 'success',
                    title: 'Cleared',
                    text: 'Form has been reset.',
                    timer: 1200,
                    showConfirmButton: false
                });
            });
            });
        });
// ============================================================
// Section tabs: Your Profile / Company Profile / Bank Information
// ============================================================
document.addEventListener('DOMContentLoaded', function () {
    var tabButtons = document.querySelectorAll('.acp-tab-btn');
    var panes = document.querySelectorAll('.acp-pane');
    var pageTitle = document.getElementById('topMenuPageTitle');

    var titles = {
        yourProfile: 'Your Profile',
        companyProfile: 'Company Profile',
        bankInfo: 'Bank Information'
    };

    function activateTab(tabKey) {
        tabButtons.forEach(function (btn) {
            var isActive = btn.getAttribute('data-tab') === tabKey;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        panes.forEach(function (pane) {
            pane.classList.toggle('active', pane.id === 'pane-' + tabKey);
        });
        if (pageTitle && titles[tabKey]) pageTitle.textContent = titles[tabKey];

        // Save reads as "Save & Continue" on the first two tabs (it just
        // validates that tab and advances) and "Save" on the last tab,
        // where it performs the actual final save.
        var btnSubmit = document.getElementById('btnSubmit');
        if (btnSubmit) {
            btnSubmit.value = (tabKey === 'bankInfo') ? 'Save' : 'Save & Continue';
        }

        // Scroll the newly active pane into view. scrollIntoView is used
        // instead of a manual window.scrollTo() because it correctly
        // walks up to whichever ancestor is actually the scrolling
        // container (important on mobile layouts where the page body
        // itself may not be the scrollable element).
        var activePane = document.getElementById('pane-' + tabKey);
        setTimeout(function () {
            if (!activePane) return;
            activePane.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 30);
    }

    tabButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            activateTab(btn.getAttribute('data-tab'));
        });
    });

    // Top-menu "Your Profile" -> switch to Your Profile tab
    var profileLink = document.getElementById('profile-link');
    if (profileLink) {
        profileLink.addEventListener('click', function (e) {
            e.preventDefault();
            activateTab('yourProfile');
        });
    }

    // Top-menu "Company Profile" -> switch to Company Profile tab
    var companyProfileLink = document.getElementById('company-profile-link');
    if (companyProfileLink) {
        companyProfileLink.addEventListener('click', function (e) {
            e.preventDefault();
            activateTab('companyProfile');
        });
    }

    // Expose for other scripts (e.g. after IFSC lookup, jump to Bank Information)
    window.activateSectionTab = activateTab;
});

        // ============================================================
        // Profile Image / Company Logo / Invoice Logo crop-and-adjust logic
        // ============================================================
        document.addEventListener('DOMContentLoaded', function () {
            var cropper = null;
        var currentTarget = null; // 'profile' | 'invoice' | 'signature'

        var modal = document.getElementById('cropModal');
        var cropImage = document.getElementById('cropImage');
        var modalTitle = document.getElementById('cropModalTitle');

        var profileInput = document.getElementById('profileImageInput');
        var invoiceInput = document.getElementById('invoiceLogoInput');
        var signatureInput = document.getElementById('signatureInput');
        var qrInput = document.getElementById('qrCodeInput');

        var profilePreview = document.getElementById('profileImagePreview');
        var invoicePreview = document.getElementById('invoiceLogoPreview');
        var signaturePreview = document.getElementById('signaturePreview');
        var qrPreview = document.getElementById('qrCodePreview');

        var editProfileBtn = document.getElementById('btnEditProfileImage');
        var editInvoiceBtn = document.getElementById('btnEditInvoiceLogo');
        var editSignatureBtn = document.getElementById('btnEditSignature');

        var profileImageDataUrl = null;
        var invoiceLogoDataUrl = null;
        var signatureDataUrl = null;
        var qrCodeDataUrl = null; // saved server-side as images/qrcode.jpg

        document.getElementById('btnChooseProfileImage').addEventListener('click', function () {profileInput.click(); });
        document.getElementById('btnChooseInvoiceLogo').addEventListener('click', function () {invoiceInput.click(); });
        document.getElementById('btnChooseSignature').addEventListener('click', function () {signatureInput.click(); });
        document.getElementById('btnChooseQrCode').addEventListener('click', function () {qrInput.click(); });

        // Clicking directly on the preview box also opens the file picker
        profilePreview.addEventListener('click', function () {profileInput.click(); });
        invoicePreview.addEventListener('click', function () {invoiceInput.click(); });
        signaturePreview.addEventListener('click', function () {signatureInput.click(); });
        qrPreview.addEventListener('click', function () {qrInput.click(); });

        profileInput.addEventListener('change', function (e) {handleFile(e, 'profile'); });
        invoiceInput.addEventListener('change', function (e) {handleFile(e, 'invoice'); });
        signatureInput.addEventListener('change', function (e) {handleFile(e, 'signature'); });

        // QR code is never cropped -- cropping/zooming risks distorting the
        // scannable code, so the uploaded JPG is previewed exactly as-is.
        qrInput.addEventListener('change', function (e) {
                var file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
            qrCodeDataUrl = ev.target.result;
        qrPreview.innerHTML = '<img src="' + qrCodeDataUrl + '">';
                };
            reader.readAsDataURL(file);
            });

            editProfileBtn.addEventListener('click', function () {
                if (profileImageDataUrl) openCropper(profileImageDataUrl, 'profile');
            });
            editInvoiceBtn.addEventListener('click', function () {
                if (invoiceLogoDataUrl) openCropper(invoiceLogoDataUrl, 'invoice');
            });
            editSignatureBtn.addEventListener('click', function () {
                if (signatureDataUrl) openCropper(signatureDataUrl, 'signature');
            });

            function handleFile(e, target) {
                var file = e.target.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function (ev) {
                    if (target === 'profile') profileImageDataUrl = ev.target.result;
            else if (target === 'signature') signatureDataUrl = ev.target.result;
            else invoiceLogoDataUrl = ev.target.result;
            openCropper(ev.target.result, target);
                };
            reader.readAsDataURL(file);
            e.target.value = '';
            }

            function getInvoiceAspect() {
                var shape = document.querySelector('input[name="invoiceLogoShape"]:checked').value;
                return shape === 'rectangle' ? (200 / 50) : 1; // 4:1 ratio -> 200x50 px export
            }

            var SIGNATURE_ASPECT = 180 / 55; // fixed export size for the digital signature

            var titleMap = {
                profile: 'Adjust Profile Image (200 x 200)',
            invoice: 'Adjust Invoice Logo',
            signature: 'Adjust Signature (180 x 55)'
            };

            function openCropper(dataUrl, target) {
                currentTarget = target;
            modalTitle.textContent = titleMap[target] || 'Adjust Image';
            cropImage.src = dataUrl;
            modal.classList.add('open');

            if (cropper) {cropper.destroy(); cropper = null; }
            var aspect = target === 'invoice' ? getInvoiceAspect() : (target === 'signature' ? SIGNATURE_ASPECT : 1);

            setTimeout(function () {
                cropper = new Cropper(cropImage, {
                    aspectRatio: aspect,
                    viewMode: 1,
                    autoCropArea: 1,
                    background: false,
                    responsive: true
                });
                }, 50);
            }

            document.getElementById('cropModalClose').addEventListener('click', closeModal);
            document.getElementById('cropCancel').addEventListener('click', closeModal);

            function closeModal() {
                modal.classList.remove('open');
            if (cropper) {cropper.destroy(); cropper = null; }
            }

            document.getElementById('zoomIn').addEventListener('click', function () {cropper && cropper.zoom(0.1); });
            document.getElementById('zoomOut').addEventListener('click', function () {cropper && cropper.zoom(-0.1); });
            document.getElementById('rotateLeft').addEventListener('click', function () {cropper && cropper.rotate(-45); });
            document.getElementById('rotateRight').addEventListener('click', function () {cropper && cropper.rotate(45); });
            document.getElementById('flipH').addEventListener('click', function () {
                if (!cropper) return;
            var data = cropper.getData();
            cropper.scaleX((data.scaleX || 1) * -1);
            });
            document.getElementById('flipV').addEventListener('click', function () {
                if (!cropper) return;
            var data = cropper.getData();
            cropper.scaleY((data.scaleY || 1) * -1);
            });

            document.getElementById('cropApply').addEventListener('click', function () {
                if (!cropper) return;
            var isProfile = currentTarget === 'profile';
            var isSignature = currentTarget === 'signature';
            var isInvoiceSquare = !isProfile && !isSignature && getInvoiceAspect() === 1;

            var outW = 200, outH = 200;
            if (isSignature) {outW = 180; outH = 55; }
            else if (!isProfile && !isInvoiceSquare) {outH = 50; }

            var canvas = cropper.getCroppedCanvas({width: outW, height: outH, imageSmoothingQuality: 'high' });
            // Signature is always saved as PNG (images/digitalsignature.png), regardless
            // of whether the source upload was a PNG or JPEG.
            var resultUrl = canvas.toDataURL('image/png');

            if (isProfile) {
                profilePreview.innerHTML = '<img src="' + resultUrl + '">';
            editProfileBtn.disabled = false;
                } else if (isSignature) {
                signaturePreview.innerHTML = '<img src="' + resultUrl + '">';
            editSignatureBtn.disabled = false;
                } else {
                invoicePreview.innerHTML = '<img src="' + resultUrl + '">';
            editInvoiceBtn.disabled = false;
                }
            closeModal();
            });

            document.querySelectorAll('input[name="invoiceLogoShape"]').forEach(function (radio) {
                radio.addEventListener('change', function () {
                    var shape = this.value;
                    invoicePreview.classList.toggle('rect', shape === 'rectangle');
                    if (invoiceLogoDataUrl) {
                        invoicePreview.innerHTML = 'Shape changed &mdash; click "Crop / Adjust" to re-fit the image';
                        editInvoiceBtn.disabled = false;
                    }
                });
            });

            document.addEventListener('logosCleared', function () {
                profileImageDataUrl = null;
            invoiceLogoDataUrl = null;
            signatureDataUrl = null;
            qrCodeDataUrl = null;
            });
        });
$(document).ready(function () {

    function swAlert(icon, title, text, focusEl) {
        return Swal.fire({ icon, title, text, confirmButtonColor: "#0000AD" }).then(function () {
            if (focusEl) focusEl.focus();
        });
    }

    function openModal(id) { $(id).fadeIn(); }
    function closeModal(id) { $(id).fadeOut(); }

    // ---- Mobile header account-icon dropdown ----
    const $headerBtn = $("#headerProfileBtn");
    const $headerMenu = $("#headerProfileMenu");

    if ($headerBtn.length && $headerMenu.length) {
        $headerBtn.on("click", function (e) {
            e.stopPropagation();
            $headerMenu.toggleClass("show");
        });

        $(document).on("click", function (e) {
            if (!$headerMenu.is(e.target) &&
                $headerMenu.has(e.target).length === 0 &&
                e.target !== $headerBtn[0]) {
                $headerMenu.removeClass("show");
            }
        });
    }

    $("#profile-link").on("click", function (e) {
        e.preventDefault();
        $("#profileSuccessAlert, #successAlert").hide();
        openModal("#profileModal");
    });

    // Both the desktop top-menu link and the mobile header-dropdown
    // link now open the same modal.
    $("#change-password-link, #change-password-link1").on("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        $("#passwordSuccessAlert, #passwordErrorAlert").hide();
        if ($headerMenu.length) $headerMenu.removeClass("show");
        openModal("#changePasswordModal");
    });

    $(".close-btn").on("click", function () {
        closeModal("#profileModal");
        closeModal("#changePasswordModal");
    });

    $(window).on("click", function (event) {
        if ($(event.target).is("#profileModal")) closeModal("#profileModal");
        if ($(event.target).is("#changePasswordModal")) closeModal("#changePasswordModal");
    });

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

});