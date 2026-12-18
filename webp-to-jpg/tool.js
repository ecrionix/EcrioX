(function () {
  "use strict";

  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const formatSelect = document.getElementById("format-select");
  const qualityRange = document.getElementById("quality-range");
  const qualityVal = document.getElementById("quality-val");
  const qualityGroup = document.getElementById("quality-group");
  const bgColor = document.getElementById("bg-color");
  const bgLabel = document.getElementById("bg-label");
  const bgGroup = document.getElementById("bg-group");
  const resizeSelect = document.getElementById("resize-select");

  const queueContainer = document.getElementById("queue-container");
  const queueList = document.getElementById("queue-list");
  const queueCount = document.getElementById("queue-count");
  const batchStats = document.getElementById("batch-stats");
  const btnClearQueue = document.getElementById("btn-clear-queue");
  const btnDownloadZip = document.getElementById("btn-download-zip");

  let items = [];

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function updateFormatUI() {
    const isJpg = formatSelect.value === "image/jpeg";
    qualityGroup.style.opacity = isJpg ? "1" : "0.45";
    qualityRange.disabled = !isJpg;
    bgGroup.style.opacity = isJpg ? "1" : "0.45";
    bgColor.disabled = !isJpg;
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not decode image: " + file.name));
      };
      img.src = url;
    });
  }

  function convertSingleItem(entry) {
    return new Promise(resolve => {
      const mime = formatSelect.value;
      const quality = parseInt(qualityRange.value, 10) / 100;
      const maxDim = resizeSelect.value === "original" ? Infinity : parseInt(resizeSelect.value, 10);

      let w = entry.img.naturalWidth;
      let h = entry.img.naturalHeight;
      if (maxDim < Infinity && (w > maxDim || h > maxDim)) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");

      if (mime === "image/jpeg") {
        ctx.fillStyle = bgColor.value || "#ffffff";
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      ctx.drawImage(entry.img, 0, 0, w, h);

      canvas.toBlob(
        blob => {
          if (entry.outUrl) URL.revokeObjectURL(entry.outUrl);
          entry.outBlob = blob;
          entry.outUrl = URL.createObjectURL(blob);
          entry.outWidth = w;
          entry.outHeight = h;
          const ext = mime === "image/png" ? "png" : "jpg";
          const stem = entry.file.name.replace(/\.[^.]+$/, "");
          entry.outName = `${stem}.${ext}`;
          resolve();
        },
        mime,
        mime === "image/jpeg" ? quality : undefined
      );
    });
  }

  function renderQueue() {
    if (items.length === 0) {
      queueContainer.style.display = "none";
      return;
    }
    queueContainer.style.display = "block";
    queueCount.textContent = String(items.length);
    queueList.innerHTML = "";

    let totalOutBytes = 0;

    items.forEach(entry => {
      totalOutBytes += entry.outBlob ? entry.outBlob.size : 0;

      const row = document.createElement("div");
      row.className = "queue-item";

      const left = document.createElement("div");
      left.className = "queue-thumb-info";

      const img = document.createElement("img");
      img.className = "queue-thumb";
      img.src = entry.outUrl || entry.srcUrl;
      img.alt = entry.outName;

      const meta = document.createElement("div");
      meta.className = "queue-meta";

      const nameEl = document.createElement("div");
      nameEl.className = "queue-name";
      nameEl.textContent = entry.outName;

      const dimsEl = document.createElement("div");
      dimsEl.className = "queue-dims";
      dimsEl.textContent = `${entry.outWidth} × ${entry.outHeight} px`;

      meta.appendChild(nameEl);
      meta.appendChild(dimsEl);
      left.appendChild(img);
      left.appendChild(meta);

      const right = document.createElement("div");
      right.className = "queue-sizes";

      const sizeSpan = document.createElement("span");
      sizeSpan.style.color = "var(--text-muted)";
      sizeSpan.textContent = `${formatBytes(entry.file.size)} → ${formatBytes(entry.outBlob.size)}`;

      const dlBtn = document.createElement("a");
      dlBtn.className = "btn btn-secondary";
      dlBtn.style.padding = "0.4rem 0.8rem";
      dlBtn.style.fontSize = "0.82rem";
      dlBtn.style.textDecoration = "none";
      dlBtn.href = entry.outUrl;
      dlBtn.download = entry.outName;
      dlBtn.textContent = "Download";

      right.appendChild(sizeSpan);
      right.appendChild(dlBtn);

      row.appendChild(left);
      row.appendChild(right);
      queueList.appendChild(row);
    });

    batchStats.textContent = `${items.length} file${items.length === 1 ? "" : "s"} converted • Total size: ${formatBytes(totalOutBytes)}`;
  }

  async function reprocessAll() {
    if (items.length === 0) return;
    await Promise.all(items.map(convertSingleItem));
    renderQueue();
  }

  async function handleFiles(fileList) {
    const valid = Array.from(fileList).filter(f => f.type.startsWith("image/") || /\.webp$/i.test(f.name));
    if (valid.length === 0) return;

    for (const file of valid) {
      try {
        const { img, url } = await loadImageFromFile(file);
        const entry = {
          file,
          img,
          srcUrl: url,
          outBlob: null,
          outUrl: null,
          outName: file.name,
          outWidth: img.naturalWidth,
          outHeight: img.naturalHeight
        };
        await convertSingleItem(entry);
        items.push(entry);
      } catch (err) {
        console.warn(err.message);
      }
    }
    renderQueue();
  }

  dropZone.addEventListener("dragover", e => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
  dropZone.addEventListener("drop", e => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  });
  fileInput.addEventListener("change", e => {
    if (e.target.files) handleFiles(e.target.files);
    fileInput.value = "";
  });

  qualityRange.addEventListener("input", () => {
    qualityVal.textContent = qualityRange.value + "%";
  });
  qualityRange.addEventListener("change", reprocessAll);
  formatSelect.addEventListener("change", () => {
    updateFormatUI();
    reprocessAll();
  });
  bgColor.addEventListener("input", () => {
    bgLabel.textContent = bgColor.value.toUpperCase();
  });
  bgColor.addEventListener("change", reprocessAll);
  resizeSelect.addEventListener("change", reprocessAll);

  btnClearQueue.addEventListener("click", () => {
    items.forEach(entry => {
      if (entry.srcUrl) URL.revokeObjectURL(entry.srcUrl);
      if (entry.outUrl) URL.revokeObjectURL(entry.outUrl);
    });
    items = [];
    renderQueue();
  });

  btnDownloadZip.addEventListener("click", async () => {
    if (items.length === 0) return;
    if (!window.JSZip) {
      alert("ZIP library is still loading. Please try individual downloads or wait a second.");
      return;
    }
    const zip = new window.JSZip();
    const seenNames = {};
    items.forEach(entry => {
      let name = entry.outName;
      if (seenNames[name]) {
        const dot = name.lastIndexOf(".");
        const stem = name.slice(0, dot);
        const ext = name.slice(dot);
        name = `${stem}-${seenNames[name]++}${ext}`;
      } else {
        seenNames[name] = 1;
      }
      zip.file(name, entry.outBlob);
    });
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(zipBlob);
    a.download = "ecriox_converted_images.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  updateFormatUI();
})();
