(function () {
  "use strict";

  const PRESETS = {
    passport: { width: 413, height: 531, kb: 50, format: "image/jpeg", dpi: "300", fit: "cover", signBoost: false, label: "passport-photo" },
    "ssc-photo": { width: 350, height: 450, kb: 45, format: "image/jpeg", dpi: "300", fit: "cover", signBoost: false, label: "ssc-photo" },
    "ssc-sign": { width: 400, height: 200, kb: 18, format: "image/jpeg", dpi: "300", fit: "contain", signBoost: true, label: "ssc-signature" },
    "upsc-photo": { width: 350, height: 350, kb: 100, format: "image/jpeg", dpi: "300", fit: "cover", signBoost: false, label: "upsc-photo" },
    "neet-photo": { width: 413, height: 531, kb: 100, format: "image/jpeg", dpi: "300", fit: "cover", signBoost: false, label: "neet-photo" },
    "pan-photo": { width: 213, height: 213, kb: 45, format: "image/jpeg", dpi: "300", fit: "cover", signBoost: false, label: "pan-photo" },
    "pan-sign": { width: 400, height: 200, kb: 45, format: "image/jpeg", dpi: "600", fit: "contain", signBoost: true, label: "pan-signature" },
    custom: null
  };

  const presetPills = document.querySelectorAll(".preset-pill");
  const kbChips = document.querySelectorAll(".kb-chip");
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");

  const inputWidth = document.getElementById("input-width");
  const inputHeight = document.getElementById("input-height");
  const inputTargetKb = document.getElementById("input-target-kb");
  const selectFit = document.getElementById("select-fit");
  const selectFormat = document.getElementById("select-format");
  const selectDpi = document.getElementById("select-dpi");
  const chkSignBoost = document.getElementById("chk-sign-boost");

  const statusBanner = document.getElementById("status-banner");
  const workspacePreview = document.getElementById("workspace-preview");
  const imgOriginal = document.getElementById("img-original");
  const imgOutput = document.getElementById("img-output");
  const metaOriginal = document.getElementById("meta-original");
  const metaOutput = document.getElementById("meta-output");
  const btnReprocess = document.getElementById("btn-reprocess");
  const btnDownload = document.getElementById("btn-download");
  const btnReset = document.getElementById("btn-reset");

  let activePreset = "passport";
  let sourceImage = null;
  let sourceFile = null;
  let outputObjectUrl = null;
  let originalObjectUrl = null;

  function formatKB(bytes) {
    return (bytes / 1024).toFixed(1) + " KB";
  }

  function showStatus(msg, type) {
    statusBanner.style.display = "block";
    statusBanner.textContent = msg;
    if (type === "error") {
      statusBanner.style.background = "rgba(220, 38, 38, 0.12)";
      statusBanner.style.color = "#DC2626";
      statusBanner.style.border = "1px solid rgba(220, 38, 38, 0.3)";
    } else if (type === "warn") {
      statusBanner.style.background = "rgba(245, 158, 11, 0.12)";
      statusBanner.style.color = "#B45309";
      statusBanner.style.border = "1px solid rgba(245, 158, 11, 0.35)";
    } else {
      statusBanner.style.background = "rgba(22, 163, 74, 0.12)";
      statusBanner.style.color = "#16A34A";
      statusBanner.style.border = "1px solid rgba(22, 163, 74, 0.3)";
    }
  }

  function syncKbChips(val) {
    kbChips.forEach(chip => {
      chip.classList.toggle("active", Number(chip.dataset.kb) === Number(val));
    });
  }

  presetPills.forEach(btn => {
    btn.addEventListener("click", () => {
      presetPills.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activePreset = btn.dataset.preset;
      const cfg = PRESETS[activePreset];
      if (cfg) {
        inputWidth.value = cfg.width;
        inputHeight.value = cfg.height;
        inputTargetKb.value = cfg.kb;
        selectFormat.value = cfg.format;
        selectDpi.value = cfg.dpi;
        selectFit.value = cfg.fit;
        chkSignBoost.checked = cfg.signBoost;
        syncKbChips(cfg.kb);
      }
      if (sourceImage) processImage();
    });
  });

  kbChips.forEach(chip => {
    chip.addEventListener("click", () => {
      inputTargetKb.value = chip.dataset.kb;
      syncKbChips(chip.dataset.kb);
      if (sourceImage) processImage();
    });
  });

  inputTargetKb.addEventListener("input", () => syncKbChips(inputTargetKb.value));

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showStatus("Please select a valid JPG, PNG, WebP, or BMP image file.", "error");
      return;
    }
    sourceFile = file;
    if (originalObjectUrl) URL.revokeObjectURL(originalObjectUrl);
    originalObjectUrl = URL.createObjectURL(file);

    const img = new Image();
    img.onload = async () => {
      sourceImage = img;
      imgOriginal.src = originalObjectUrl;
      metaOriginal.textContent = `${img.naturalWidth} × ${img.naturalHeight} px • ${formatKB(file.size)}`;
      metaOutput.textContent = "Processing...";
      workspacePreview.style.display = "block";
      dropZone.style.display = "none";
      await processImage();
    };
    img.onerror = () => {
      showStatus("Could not decode the selected image file.", "error");
    };
    img.src = originalObjectUrl;
  }

  dropZone.addEventListener("dragover", e => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
  dropZone.addEventListener("drop", e => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      loadFile(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener("change", e => {
    if (e.target.files && e.target.files[0]) {
      loadFile(e.target.files[0]);
    }
  });

  function renderToCanvas(w, h, fit, signBoost) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    // Solid white background for clean passport/signature portals
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);

    const sw = sourceImage.naturalWidth;
    const sh = sourceImage.naturalHeight;

    if (fit === "stretch") {
      ctx.drawImage(sourceImage, 0, 0, w, h);
    } else if (fit === "contain") {
      const scale = Math.min(w / sw, h / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(sourceImage, dx, dy, dw, dh);
    } else {
      // cover center crop
      const scale = Math.max(w / sw, h / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(sourceImage, dx, dy, dw, dh);
    }

    if (signBoost) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (lum > 185) {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
        } else {
          // Darken ink slightly while preserving blue/black hue
          data[i] = Math.max(0, Math.round(data[i] * 0.72));
          data[i + 1] = Math.max(0, Math.round(data[i + 1] * 0.72));
          data[i + 2] = Math.max(0, Math.round(data[i + 2] * 0.78));
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return canvas;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(resolve => {
      canvas.toBlob(blob => resolve(blob), mime, quality);
    });
  }

  async function patchJpegDpi(blob, dpi) {
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    // JFIF APP0 marker starts with FF D8 FF E0 .. .. 'J' 'F' 'I' 'F' 00
    if (bytes.length > 20 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes[3] === 0xe0) {
      if (bytes[6] === 0x4a && bytes[7] === 0x46 && bytes[8] === 0x49 && bytes[9] === 0x46) {
        bytes[13] = 1; // pixels per inch
        bytes[14] = (dpi >> 8) & 0xff;
        bytes[15] = dpi & 0xff;
        bytes[16] = (dpi >> 8) & 0xff;
        bytes[17] = dpi & 0xff;
      }
    }
    return new Blob([bytes], { type: "image/jpeg" });
  }

  async function processImage() {
    if (!sourceImage) return;

    const w = Math.max(20, Math.min(4000, parseInt(inputWidth.value, 10) || 413));
    const h = Math.max(20, Math.min(4000, parseInt(inputHeight.value, 10) || 531));
    const targetKb = Math.max(5, Math.min(5000, parseFloat(inputTargetKb.value) || 50));
    const targetBytes = targetKb * 1024;
    const mime = selectFormat.value;
    const dpi = parseInt(selectDpi.value, 10) || 300;
    const fit = selectFit.value;
    const signBoost = chkSignBoost.checked;

    const canvas = renderToCanvas(w, h, fit, signBoost);
    let finalBlob = null;
    let finalQuality = 0.92;

    if (mime === "image/png") {
      finalBlob = await canvasToBlob(canvas, "image/png");
    } else {
      // Binary search JPEG quality from 0.05 to 0.98
      let low = 0.05;
      let high = 0.98;
      let bestBlob = await canvasToBlob(canvas, "image/jpeg", low);

      for (let i = 0; i < 10; i++) {
        const mid = (low + high) / 2;
        const candidate = await canvasToBlob(canvas, "image/jpeg", mid);
        if (candidate.size <= targetBytes) {
          bestBlob = candidate;
          finalQuality = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      finalBlob = await patchJpegDpi(bestBlob, dpi);
    }

    if (outputObjectUrl) URL.revokeObjectURL(outputObjectUrl);
    outputObjectUrl = URL.createObjectURL(finalBlob);

    imgOutput.src = outputObjectUrl;
    const ext = mime === "image/png" ? "png" : "jpg";
    const baseLabel = (PRESETS[activePreset] && PRESETS[activePreset].label) || "resized-photo";
    btnDownload.href = outputObjectUrl;
    btnDownload.download = `${baseLabel}-${w}x${h}.${ext}`;

    const qText = mime === "image/jpeg" ? ` • Q${Math.round(finalQuality * 100)}% • ${dpi} DPI` : "";
    metaOutput.textContent = `${w} × ${h} px • ${formatKB(finalBlob.size)}${qText}`;

    if (finalBlob.size > targetBytes) {
      showStatus(`Smallest output at ${w}×${h}px is ${formatKB(finalBlob.size)} (slightly above ${targetKb} KB). Switch format to JPG or lower dimensions slightly to hit ${targetKb} KB.`, "warn");
    } else {
      showStatus(`Ready! Output is ${formatKB(finalBlob.size)} (within your ${targetKb} KB limit) at ${w}×${h} px.`, "ok");
    }
  }

  btnReprocess.addEventListener("click", processImage);
  [inputWidth, inputHeight, inputTargetKb, selectFit, selectFormat, selectDpi, chkSignBoost].forEach(el => {
    el.addEventListener("change", () => {
      if (sourceImage) processImage();
    });
  });

  btnReset.addEventListener("click", () => {
    sourceImage = null;
    sourceFile = null;
    fileInput.value = "";
    workspacePreview.style.display = "none";
    dropZone.style.display = "block";
    statusBanner.style.display = "none";
  });
})();
