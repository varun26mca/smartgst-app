/* =====================================================================
   SmartGST Mobile Camera Barcode Scanner
   - Primary (Android 10+ APK): @capacitor-mlkit/barcode-scanning
   - Fallback (Android WebView / Mobile Browser): html5-qrcode (local bundle)
   ===================================================================== */
(function (window) {
    'use strict';

    var overlayEl = null;
    var statusEl = null;
    var torchBtn = null;
    var continuousCheckbox = null;
    var manualInput = null;
    var doneBtn = null;

    var html5Scanner = null;
    var mlkitListeners = [];
    var isOpen = false;
    var usingNative = false;
    var torchOn = false;
    var currentOpts = null;
    var lastScannedCode = '';
    var lastScannedAt = 0;
    var audioCtx = null;

    function playBeep() {
        try {
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1760, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.11);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.12);
        } catch (e) { /* ignore audio failure */ }
    }

    function vibrateDevice() {
        try {
            if (navigator.vibrate) navigator.vibrate(70);
        } catch (e) { /* ignore */ }
    }

    function setStatus(text, type) {
        if (!statusEl) return;
        statusEl.textContent = text;
        statusEl.classList.remove('is-success', 'is-error');
        if (type === 'success') statusEl.classList.add('is-success');
        if (type === 'error') statusEl.classList.add('is-error');
    }

    function ensureOverlay() {
        if (overlayEl) return overlayEl;

        overlayEl = document.createElement('div');
        overlayEl.id = 'smartgstScannerOverlay';
        overlayEl.setAttribute('role', 'dialog');
        overlayEl.setAttribute('aria-modal', 'true');
        overlayEl.innerHTML =
            '<div class="sgst-scan-header">' +
                '<div class="sgst-scan-title-wrap">' +
                    '<div class="sgst-scan-badge"><i class="fa-solid fa-barcode"></i></div>' +
                    '<div>' +
                        '<h4 class="sgst-scan-title" id="sgstScanTitle">Scan Barcode</h4>' +
                        '<p class="sgst-scan-subtitle" id="sgstScanSubtitle">Point mobile camera at product barcode</p>' +
                    '</div>' +
                '</div>' +
                '<div class="sgst-scan-header-actions">' +
                    '<button type="button" class="sgst-scan-icon-btn" id="sgstTorchBtn" title="Toggle Flashlight">' +
                        '<i class="fa-solid fa-bolt"></i>' +
                    '</button>' +
                    '<button type="button" class="sgst-scan-icon-btn close-btn-scan" id="sgstCloseScanBtn" title="Close Scanner">' +
                        '<i class="fa-solid fa-xmark"></i>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<div class="sgst-scan-stage">' +
                '<div id="smartgstQrReader"></div>' +
                '<div class="sgst-native-viewfinder">' +
                    '<span class="sgst-corner tl"></span>' +
                    '<span class="sgst-corner tr"></span>' +
                    '<span class="sgst-corner bl"></span>' +
                    '<span class="sgst-corner br"></span>' +
                    '<div class="sgst-laser"></div>' +
                '</div>' +
            '</div>' +
            '<div class="sgst-scan-footer">' +
                '<div class="sgst-scan-status" id="sgstScanStatus">Starting camera...</div>' +
                '<div class="sgst-scan-controls">' +
                    '<label class="sgst-mode-toggle" id="sgstContinuousWrap">' +
                        '<input type="checkbox" id="sgstContinuousToggle">' +
                        '<span>Multi-scan (keep camera open)</span>' +
                    '</label>' +
                    '<div class="sgst-manual-entry">' +
                        '<input type="text" id="sgstManualBarcode" placeholder="Or type barcode manually...">' +
                        '<button type="button" id="sgstManualApplyBtn">Use</button>' +
                    '</div>' +
                    '<button type="button" class="sgst-done-btn" id="sgstDoneScanBtn">Done</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlayEl);

        statusEl = document.getElementById('sgstScanStatus');
        torchBtn = document.getElementById('sgstTorchBtn');
        continuousCheckbox = document.getElementById('sgstContinuousToggle');
        manualInput = document.getElementById('sgstManualBarcode');
        doneBtn = document.getElementById('sgstDoneScanBtn');

        document.getElementById('sgstCloseScanBtn').addEventListener('click', close);
        doneBtn.addEventListener('click', close);
        torchBtn.addEventListener('click', toggleTorch);

        document.getElementById('sgstManualApplyBtn').addEventListener('click', function () {
            var code = manualInput.value.trim();
            if (!code) return;
            manualInput.value = '';
            handleDetectedCode(code, true);
        });

        manualInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                var code = manualInput.value.trim();
                if (!code) return;
                manualInput.value = '';
                handleDetectedCode(code, true);
            }
        });

        return overlayEl;
    }

    function getNativePlugin() {
        var cap = window.Capacitor;
        if (!cap || !cap.Plugins || !cap.Plugins.BarcodeScanner) return null;
        if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
        return cap.Plugins.BarcodeScanner;
    }

    function handleDetectedCode(rawCode, bypassCooldown) {
        var code = String(rawCode || '').trim();
        if (!code || !isOpen) return;

        var now = Date.now();
        if (!bypassCooldown && code === lastScannedCode && (now - lastScannedAt) < 1500) {
            return;
        }
        lastScannedCode = code;
        lastScannedAt = now;

        playBeep();
        vibrateDevice();

        var continuous = !!(continuousCheckbox && continuousCheckbox.checked);
        var result = null;
        if (currentOpts && typeof currentOpts.onScan === 'function') {
            result = currentOpts.onScan(code, {
                continuous: continuous,
                setStatus: setStatus,
                close: close
            });
        }

        if (!continuous || result === 'close') {
            setStatus('Scanned: ' + code, 'success');
            setTimeout(close, 180);
        } else if (result && typeof result === 'object' && result.message) {
            setStatus(result.message, result.ok === false ? 'error' : 'success');
        } else {
            setStatus('Scanned: ' + code + ' — ready for next item', 'success');
        }
    }

    async function startNativeMlkit(plugin) {
        var perm = await plugin.checkPermissions();
        if (perm.camera !== 'granted') {
            perm = await plugin.requestPermissions();
        }
        if (perm.camera !== 'granted') {
            throw new Error('Camera permission denied');
        }

        usingNative = true;
        overlayEl.classList.add('native-mode');
        document.documentElement.classList.add('smartgst-native-scanning');
        document.body.classList.add('smartgst-native-scanning');

        var h1 = await plugin.addListener('barcodesScanned', function (event) {
            var barcodes = (event && event.barcodes) || [];
            if (barcodes.length > 0 && barcodes[0].rawValue) {
                handleDetectedCode(barcodes[0].rawValue, false);
            }
        });
        var h2 = await plugin.addListener('scanError', function (err) {
            setStatus((err && err.message) || 'Camera scan error', 'error');
        });
        mlkitListeners.push(h1, h2);

        try {
            var torchSupport = await plugin.isTorchAvailable();
            if (torchBtn) {
                torchBtn.style.display = (torchSupport && torchSupport.available) ? 'inline-flex' : 'none';
            }
        } catch (e) { /* ignore */ }

        await plugin.startScan({
            lensFacing: 'BACK'
        });

        setStatus('Align barcode inside the frame', '');
    }

    async function startWebCamera() {
        usingNative = false;
        overlayEl.classList.remove('native-mode');
        document.documentElement.classList.remove('smartgst-native-scanning');
        document.body.classList.remove('smartgst-native-scanning');

        if (typeof window.Html5Qrcode === 'undefined') {
            setStatus('Camera scanner library unavailable. Enter barcode below.', 'error');
            return;
        }

        var formats = window.Html5QrcodeSupportedFormats ? [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.CODABAR,
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.DATA_MATRIX
        ] : undefined;

        html5Scanner = new window.Html5Qrcode('smartgstQrReader', formats ? { formatsToSupport: formats, verbose: false } : false);

        var config = {
            fps: 12,
            qrbox: function (viewfinderWidth, viewfinderHeight) {
                var w = Math.max(200, Math.floor(viewfinderWidth * 0.8));
                var h = Math.max(120, Math.floor(viewfinderHeight * 0.45));
                return { width: w, height: h };
            },
            aspectRatio: 1.5
        };

        try {
            await html5Scanner.start(
                { facingMode: 'environment' },
                config,
                function (decodedText) {
                    handleDetectedCode(decodedText, false);
                },
                function () { /* ignore per-frame miss */ }
            );
            setStatus('Align barcode inside the scan box', '');
        } catch (err) {
            var cameras = await window.Html5Qrcode.getCameras().catch(function () { return []; });
            if (cameras && cameras.length > 0) {
                var backCam = cameras.find(function (c) {
                    return /back|rear|environment/i.test(c.label || '');
                }) || cameras[cameras.length - 1];
                await html5Scanner.start(
                    backCam.id,
                    config,
                    function (decodedText) { handleDetectedCode(decodedText, false); },
                    function () {}
                );
                setStatus('Align barcode inside the scan box', '');
            } else {
                throw err;
            }
        }
    }

    async function toggleTorch() {
        torchOn = !torchOn;
        if (torchBtn) torchBtn.classList.toggle('active', torchOn);

        if (usingNative) {
            var plugin = getNativePlugin();
            if (plugin) {
                try {
                    if (torchOn) await plugin.enableTorch();
                    else await plugin.disableTorch();
                } catch (e) {
                    torchOn = false;
                    if (torchBtn) torchBtn.classList.remove('active');
                }
            }
        } else if (html5Scanner && typeof html5Scanner.applyVideoConstraints === 'function') {
            try {
                await html5Scanner.applyVideoConstraints({
                    advanced: [{ torch: torchOn }]
                });
            } catch (e) {
                torchOn = false;
                if (torchBtn) torchBtn.classList.remove('active');
                setStatus('Flashlight not supported on this camera', 'error');
            }
        }
    }

    async function stopStreams() {
        torchOn = false;
        if (torchBtn) torchBtn.classList.remove('active');

        if (usingNative) {
            var plugin = getNativePlugin();
            if (plugin) {
                try { await plugin.disableTorch(); } catch (e) {}
                try { await plugin.stopScan(); } catch (e) {}
                try { await plugin.removeAllListeners(); } catch (e) {}
            }
            mlkitListeners = [];
            document.documentElement.classList.remove('smartgst-native-scanning');
            document.body.classList.remove('smartgst-native-scanning');
            usingNative = false;
        }

        if (html5Scanner) {
            try {
                if (html5Scanner.isScanning) {
                    await html5Scanner.stop();
                }
                html5Scanner.clear();
            } catch (e) { /* ignore */ }
            html5Scanner = null;
        }
    }

    async function close() {
        if (!isOpen) return;
        isOpen = false;
        await stopStreams();
        if (overlayEl) {
            overlayEl.classList.remove('active', 'native-mode');
        }
        document.body.style.overflow = '';
        if (currentOpts && typeof currentOpts.onClose === 'function') {
            currentOpts.onClose();
        }
        currentOpts = null;
    }

    async function open(options) {
        options = options || {};
        if (isOpen) await close();

        ensureOverlay();
        currentOpts = options;
        lastScannedCode = '';
        lastScannedAt = 0;
        isOpen = true;

        var titleEl = document.getElementById('sgstScanTitle');
        var subEl = document.getElementById('sgstScanSubtitle');
        var contWrap = document.getElementById('sgstContinuousWrap');

        if (titleEl) titleEl.textContent = options.title || 'Scan Barcode';
        if (subEl) subEl.textContent = options.subtitle || 'Point mobile camera at product barcode';

        var showContinuous = options.mode === 'pos';
        if (contWrap) contWrap.style.display = showContinuous ? 'inline-flex' : 'none';
        if (doneBtn) doneBtn.style.display = showContinuous ? 'inline-block' : 'none';
        if (continuousCheckbox) continuousCheckbox.checked = Boolean(options.continuous);

        if (torchBtn) torchBtn.style.display = 'inline-flex';

        overlayEl.classList.add('active');
        document.body.style.overflow = 'hidden';
        setStatus('Opening mobile camera...', '');

        var nativePlugin = getNativePlugin();
        if (nativePlugin) {
            try {
                await startNativeMlkit(nativePlugin);
                return;
            } catch (nativeErr) {
                console.warn('Native MLKit scanner fallback to WebRTC:', nativeErr);
                await stopStreams();
            }
        }

        try {
            await startWebCamera();
        } catch (webErr) {
            console.warn('Camera start error:', webErr);
            setStatus('Camera unavailable or permission denied. You can enter barcode manually below.', 'error');
        }
    }

    window.SmartGstBarcodeScanner = {
        open: open,
        close: close,
        isOpen: function () { return isOpen; }
    };
})(window);
