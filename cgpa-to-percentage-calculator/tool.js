(function () {
  "use strict";

  const FORMULAS = {
    cbse: {
      scale: 10,
      toPct: c => c * 9.5,
      fromPct: p => p / 9.5,
      desc: (c, p) => `Percentage = ${c.toFixed(2)} × 9.5 = ${p.toFixed(2)}%`
    },
    ten: {
      scale: 10,
      toPct: c => c * 10,
      fromPct: p => p / 10,
      desc: (c, p) => `Percentage = ${c.toFixed(2)} × 10 = ${p.toFixed(2)}%`
    },
    vtu: {
      scale: 10,
      toPct: c => Math.max(0, (c - 0.75) * 10),
      fromPct: p => p / 10 + 0.75,
      desc: (c, p) => `Percentage = (${c.toFixed(2)} − 0.75) × 10 = ${p.toFixed(2)}%`
    },
    mumbai: {
      scale: 10,
      toPct: c => Math.max(0, 7.1 * c + 11),
      fromPct: p => (p - 11) / 7.1,
      desc: (c, p) => `Percentage = (7.1 × ${c.toFixed(2)}) + 11 = ${p.toFixed(2)}%`
    },
    sppu: {
      scale: 10,
      toPct: c => c * 8.9,
      fromPct: p => p / 8.9,
      desc: (c, p) => `Percentage = ${c.toFixed(2)} × 8.9 = ${p.toFixed(2)}%`
    },
    ktu: {
      scale: 10,
      toPct: c => Math.max(0, (c - 0.5) * 10),
      fromPct: p => p / 10 + 0.5,
      desc: (c, p) => `Percentage = (${c.toFixed(2)} − 0.5) × 10 = ${p.toFixed(2)}%`
    },
    us4: {
      scale: 4,
      toPct: c => (c / 4) * 100,
      fromPct: p => (p / 100) * 4,
      desc: (c, p) => `Percentage = (${c.toFixed(2)} / 4.0) × 100 = ${p.toFixed(2)}%`
    }
  };

  const modeTabs = document.querySelectorAll(".mode-tab");
  const universitySelect = document.getElementById("university-select");
  const singleInputGroup = document.getElementById("single-input-group");
  const primaryLabel = document.getElementById("primary-label");
  const primaryInput = document.getElementById("primary-input");

  const sgpaPanel = document.getElementById("sgpa-panel");
  const semList = document.getElementById("sem-list");
  const btnAddSem = document.getElementById("btn-add-sem");

  const resPrimaryLabel = document.getElementById("res-primary-label");
  const resPrimaryVal = document.getElementById("res-primary-val");
  const resSecondaryLabel = document.getElementById("res-secondary-label");
  const resSecondaryVal = document.getElementById("res-secondary-val");
  const resDivision = document.getElementById("res-division");
  const formulaCaption = document.getElementById("formula-caption");
  const btnCopySummary = document.getElementById("btn-copy-summary");

  let mode = "cgpa-to-pct";
  let semesters = [
    { sgpa: 8.4, credits: 20 },
    { sgpa: 8.7, credits: 22 },
    { sgpa: 8.9, credits: 22 },
    { sgpa: 9.1, credits: 20 }
  ];

  function classifyDivision(pct) {
    if (pct >= 75) return "First Class with Distinction";
    if (pct >= 60) return "First Class";
    if (pct >= 50) return "Second Class";
    if (pct >= 40) return "Pass Class";
    return "Below Standard Pass Threshold";
  }

  function renderSemesters() {
    semList.innerHTML = "";
    const maxScale = FORMULAS[universitySelect.value].scale;
    semesters.forEach((sem, idx) => {
      const row = document.createElement("div");
      row.className = "sem-row";

      const label = document.createElement("span");
      label.style.fontWeight = "700";
      label.style.fontSize = "0.88rem";
      label.style.color = "var(--text-main)";
      label.textContent = `Semester ${idx + 1}`;

      const sgpaIn = document.createElement("input");
      sgpaIn.type = "number";
      sgpaIn.className = "control-input";
      sgpaIn.step = "0.01";
      sgpaIn.min = "0";
      sgpaIn.max = String(maxScale);
      sgpaIn.value = sem.sgpa;
      sgpaIn.ariaLabel = `Semester ${idx + 1} SGPA`;
      sgpaIn.addEventListener("input", () => {
        sem.sgpa = parseFloat(sgpaIn.value) || 0;
        calculate();
      });

      const credIn = document.createElement("input");
      credIn.type = "number";
      credIn.className = "control-input";
      credIn.step = "1";
      credIn.min = "1";
      credIn.max = "60";
      credIn.value = sem.credits;
      credIn.ariaLabel = `Semester ${idx + 1} Credits`;
      credIn.addEventListener("input", () => {
        sem.credits = Math.max(1, parseFloat(credIn.value) || 1);
        calculate();
      });

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn btn-secondary";
      rmBtn.style.padding = "0.45rem 0.7rem";
      rmBtn.textContent = "×";
      rmBtn.title = "Remove semester";
      rmBtn.disabled = semesters.length <= 1;
      rmBtn.addEventListener("click", () => {
        if (semesters.length > 1) {
          semesters.splice(idx, 1);
          renderSemesters();
          calculate();
        }
      });

      row.appendChild(label);
      row.appendChild(sgpaIn);
      row.appendChild(credIn);
      row.appendChild(rmBtn);
      semList.appendChild(row);
    });
  }

  function calculate() {
    const f = FORMULAS[universitySelect.value];
    let cgpa = 0;
    let pct = 0;

    if (mode === "cgpa-to-pct") {
      cgpa = Math.max(0, Math.min(f.scale, parseFloat(primaryInput.value) || 0));
      pct = Math.max(0, Math.min(100, f.toPct(cgpa)));
      resPrimaryLabel.textContent = "Equivalent Percentage";
      resPrimaryVal.textContent = pct.toFixed(2) + "%";
      resSecondaryLabel.textContent = `CGPA (Out of ${f.scale.toFixed(1)})`;
      resSecondaryVal.textContent = cgpa.toFixed(2);
      formulaCaption.innerHTML = `Applied formula: <code>${f.desc(cgpa, pct)}</code>`;
    } else if (mode === "pct-to-cgpa") {
      pct = Math.max(0, Math.min(100, parseFloat(primaryInput.value) || 0));
      cgpa = Math.max(0, Math.min(f.scale, f.fromPct(pct)));
      resPrimaryLabel.textContent = `Equivalent CGPA (/ ${f.scale.toFixed(1)})`;
      resPrimaryVal.textContent = cgpa.toFixed(2);
      resSecondaryLabel.textContent = "Entered Percentage";
      resSecondaryVal.textContent = pct.toFixed(2) + "%";
      formulaCaption.innerHTML = `Inverse of formula for ${universitySelect.options[universitySelect.selectedIndex].text.split("(")[0].trim()}: <code>CGPA ≈ ${cgpa.toFixed(2)}</code>`;
    } else {
      let weightedSum = 0;
      let totalCredits = 0;
      semesters.forEach(s => {
        const clampedS = Math.max(0, Math.min(f.scale, Number(s.sgpa) || 0));
        const c = Math.max(1, Number(s.credits) || 1);
        weightedSum += clampedS * c;
        totalCredits += c;
      });
      cgpa = totalCredits > 0 ? weightedSum / totalCredits : 0;
      pct = Math.max(0, Math.min(100, f.toPct(cgpa)));
      resPrimaryLabel.textContent = `Weighted CGPA (${semesters.length} Sems)`;
      resPrimaryVal.textContent = cgpa.toFixed(2);
      resSecondaryLabel.textContent = "Equivalent Percentage";
      resSecondaryVal.textContent = pct.toFixed(2) + "%";
      formulaCaption.innerHTML = `Weighted sum across ${totalCredits} credits: <code>CGPA = ${cgpa.toFixed(2)} → ${pct.toFixed(2)}%</code>`;
    }

    resDivision.textContent = classifyDivision(pct);
  }

  function updateModeUI() {
    const f = FORMULAS[universitySelect.value];
    if (mode === "cgpa-to-pct") {
      singleInputGroup.style.display = "flex";
      sgpaPanel.style.display = "none";
      primaryLabel.textContent = `Enter Your CGPA (0.0 – ${f.scale.toFixed(1)})`;
      primaryInput.max = String(f.scale);
      if (parseFloat(primaryInput.value) > f.scale) {
        primaryInput.value = f.scale === 4 ? "3.6" : "8.5";
      }
    } else if (mode === "pct-to-cgpa") {
      singleInputGroup.style.display = "flex";
      sgpaPanel.style.display = "none";
      primaryLabel.textContent = "Enter Your Percentage (0 – 100%)";
      primaryInput.max = "100";
      if (parseFloat(primaryInput.value) <= 10) {
        primaryInput.value = "80";
      }
    } else {
      singleInputGroup.style.display = "none";
      sgpaPanel.style.display = "block";
      renderSemesters();
    }
    calculate();
  }

  modeTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      modeTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      mode = tab.dataset.mode;
      updateModeUI();
    });
  });

  universitySelect.addEventListener("change", updateModeUI);
  primaryInput.addEventListener("input", calculate);

  btnAddSem.addEventListener("click", () => {
    const scale = FORMULAS[universitySelect.value].scale;
    semesters.push({ sgpa: scale === 4 ? 3.5 : 8.5, credits: 20 });
    renderSemesters();
    calculate();
  });

  btnCopySummary.addEventListener("click", () => {
    const txt = `${resPrimaryLabel.textContent}: ${resPrimaryVal.textContent} | ${resSecondaryLabel.textContent}: ${resSecondaryVal.textContent} (${resDivision.textContent})`;
    navigator.clipboard.writeText(txt).then(() => {
      const orig = btnCopySummary.textContent;
      btnCopySummary.textContent = "Copied!";
      setTimeout(() => { btnCopySummary.textContent = orig; }, 1600);
    });
  });

  updateModeUI();
})();
