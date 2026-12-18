(function () {
  "use strict";

  const modeTabs = document.querySelectorAll(".mode-tab");
  const amountLabel = document.getElementById("amount-label");
  const numAmount = document.getElementById("num-amount");
  const rangeAmount = document.getElementById("range-amount");
  const stepupBlock = document.getElementById("stepup-block");
  const numStepup = document.getElementById("num-stepup");
  const rangeStepup = document.getElementById("range-stepup");
  const numRate = document.getElementById("num-rate");
  const rangeRate = document.getElementById("range-rate");
  const numYears = document.getElementById("num-years");
  const rangeYears = document.getElementById("range-years");
  const numInflation = document.getElementById("num-inflation");
  const rangeInflation = document.getElementById("range-inflation");

  const resTotal = document.getElementById("res-total");
  const resInvested = document.getElementById("res-invested");
  const resReturns = document.getElementById("res-returns");
  const resReal = document.getElementById("res-real");
  const scheduleBody = document.getElementById("schedule-body");
  const chartCanvas = document.getElementById("sip-chart");

  let mode = "sip";

  function formatINR(val) {
    return "₹" + Math.round(val).toLocaleString("en-IN");
  }

  function syncPair(numEl, rangeEl) {
    numEl.addEventListener("input", () => {
      rangeEl.value = numEl.value;
      calculate();
    });
    rangeEl.addEventListener("input", () => {
      numEl.value = rangeEl.value;
      calculate();
    });
  }

  function drawChart(yearlyRows) {
    if (!chartCanvas || yearlyRows.length === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = chartCanvas.getBoundingClientRect();
    const w = Math.max(260, rect.width || 420);
    const h = 230;
    chartCanvas.width = w * dpr;
    chartCanvas.height = h * dpr;
    const ctx = chartCanvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padL = 12;
    const padR = 12;
    const padT = 14;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(1, yearlyRows[yearlyRows.length - 1].corpus);

    const n = yearlyRows.length;
    const groupW = plotW / n;
    const barW = Math.max(4, Math.min(24, groupW * 0.62));

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const labelColor = isDark ? "#94A3B8" : "#64748B";
    const investedColor = isDark ? "#475569" : "#94A3B8";
    const totalColor = isDark ? "#3B82F6" : "#2563EB";

    ctx.font = "600 11px Inter, sans-serif";
    ctx.textAlign = "center";

    yearlyRows.forEach((row, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const totalH = (row.corpus / maxVal) * plotH;
      const invH = (row.invested / maxVal) * plotH;

      // Total Corpus bar (behind/full height)
      ctx.fillStyle = totalColor;
      ctx.fillRect(cx - barW / 2, padT + plotH - totalH, barW, totalH);

      // Invested Capital bar overlaid at base
      ctx.fillStyle = investedColor;
      ctx.fillRect(cx - barW / 2, padT + plotH - invH, barW, invH);

      const labelStep = n > 20 ? 5 : n > 10 ? 2 : 1;
      if (idx === 0 || (idx + 1) % labelStep === 0 || idx === n - 1) {
        ctx.fillStyle = labelColor;
        ctx.fillText("Y" + row.year, cx, h - 8);
      }
    });
  }

  function calculate() {
    const amount = Math.max(100, parseFloat(numAmount.value) || 0);
    const stepupPct = mode === "stepup" ? Math.max(0, parseFloat(numStepup.value) || 0) / 100 : 0;
    const annualRate = Math.max(0.1, Math.min(50, parseFloat(numRate.value) || 12));
    const years = Math.max(1, Math.min(40, parseInt(numYears.value, 10) || 15));
    const inflationRate = Math.max(0, parseFloat(numInflation.value) || 0) / 100;

    const monthlyRate = annualRate / 12 / 100;
    const rows = [];

    let corpus = 0;
    let totalInvested = 0;
    let currentMonthlySip = amount;

    if (mode === "lumpsum") {
      totalInvested = amount;
      corpus = amount;
      for (let y = 1; y <= years; y++) {
        corpus = corpus * (1 + annualRate / 100);
        rows.push({
          year: y,
          annualContrib: y === 1 ? amount : 0,
          invested: totalInvested,
          gains: corpus - totalInvested,
          corpus
        });
      }
    } else {
      for (let y = 1; y <= years; y++) {
        let annualContrib = 0;
        for (let m = 1; m <= 12; m++) {
          corpus = (corpus + currentMonthlySip) * (1 + monthlyRate);
          totalInvested += currentMonthlySip;
          annualContrib += currentMonthlySip;
        }
        rows.push({
          year: y,
          annualContrib,
          invested: totalInvested,
          gains: corpus - totalInvested,
          corpus
        });
        if (mode === "stepup") {
          currentMonthlySip = currentMonthlySip * (1 + stepupPct);
        }
      }
    }

    const gains = Math.max(0, corpus - totalInvested);
    const realCorpus = corpus / Math.pow(1 + inflationRate, years);

    resTotal.textContent = formatINR(corpus);
    resInvested.textContent = formatINR(totalInvested);
    resReturns.textContent = formatINR(gains);
    resReal.textContent = formatINR(realCorpus);

    scheduleBody.innerHTML = rows
      .map(
        r => `<tr>
          <td><strong>Year ${r.year}</strong></td>
          <td>${formatINR(r.annualContrib)}</td>
          <td>${formatINR(r.invested)}</td>
          <td style="color: #16A34A; font-weight: 600;">${formatINR(r.gains)}</td>
          <td style="font-weight: 800;">${formatINR(r.corpus)}</td>
        </tr>`
      )
      .join("");

    drawChart(rows);
  }

  modeTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      modeTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      mode = tab.dataset.mode;

      stepupBlock.style.display = mode === "stepup" ? "block" : "none";
      if (mode === "lumpsum") {
        amountLabel.textContent = "One-Time Lumpsum Amount (₹)";
        rangeAmount.min = "5000";
        rangeAmount.max = "5000000";
        rangeAmount.step = "5000";
        if (parseFloat(numAmount.value) < 50000) {
          numAmount.value = "100000";
          rangeAmount.value = "100000";
        }
      } else {
        amountLabel.textContent = "Monthly SIP Amount (₹)";
        rangeAmount.min = "500";
        rangeAmount.max = "200000";
        rangeAmount.step = "500";
        if (parseFloat(numAmount.value) >= 100000) {
          numAmount.value = "10000";
          rangeAmount.value = "10000";
        }
      }
      calculate();
    });
  });

  syncPair(numAmount, rangeAmount);
  syncPair(numStepup, rangeStepup);
  syncPair(numRate, rangeRate);
  syncPair(numYears, rangeYears);
  syncPair(numInflation, rangeInflation);

  window.addEventListener("resize", calculate);
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => setTimeout(calculate, 40));
  }

  calculate();
})();
