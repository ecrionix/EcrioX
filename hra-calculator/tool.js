(function () {
  "use strict";

  const periodBtns = document.querySelectorAll(".period-btn");
  const inputBasic = document.getElementById("input-basic");
  const inputDa = document.getElementById("input-da");
  const inputHraRec = document.getElementById("input-hra-rec");
  const inputRent = document.getElementById("input-rent");
  const selectCity = document.getElementById("select-city");

  const lblBasic = document.getElementById("lbl-basic");
  const lblDa = document.getElementById("lbl-da");
  const lblHra = document.getElementById("lbl-hra");
  const lblRent = document.getElementById("lbl-rent");

  const resExemptAnnual = document.getElementById("res-exempt-annual");
  const resTaxableAnnual = document.getElementById("res-taxable-annual");
  const resExemptMonthly = document.getElementById("res-exempt-monthly");
  const hraBody = document.getElementById("hra-breakdown-body");

  let period = "annual";

  function fmt(v) {
    return "₹" + Math.round(v).toLocaleString("en-IN");
  }

  function calculate() {
    const mult = period === "monthly" ? 12 : 1;
    const basicAnn = Math.max(0, (parseFloat(inputBasic.value) || 0) * mult);
    const daAnn = Math.max(0, (parseFloat(inputDa.value) || 0) * mult);
    const hraAnn = Math.max(0, (parseFloat(inputHraRec.value) || 0) * mult);
    const rentAnn = Math.max(0, (parseFloat(inputRent.value) || 0) * mult);

    const basicPlusDa = basicAnn + daAnn;
    const metroPct = selectCity.value === "metro" ? 0.5 : 0.4;

    const rule1 = hraAnn;
    const rule2 = basicPlusDa * metroPct;
    const rule3 = Math.max(0, rentAnn - 0.1 * basicPlusDa);

    const exemptAnn = Math.min(rule1, rule2, rule3);
    const taxableAnn = Math.max(0, hraAnn - exemptAnn);

    resExemptAnnual.textContent = fmt(exemptAnn);
    resTaxableAnnual.textContent = fmt(taxableAnn);
    resExemptMonthly.textContent = fmt(exemptAnn / 12);

    const conditions = [
      ["1. Actual HRA Received", rule1],
      [`2. ${metroPct * 100}% of (Basic + DA) (${selectCity.value === "metro" ? "Metro" : "Non-Metro"})`, rule2],
      ["3. Rent Paid − 10% of (Basic + DA)", rule3]
    ];

    let minFound = false;
    hraBody.innerHTML = conditions
      .map(([name, val]) => {
        const isMin = !minFound && Math.abs(val - exemptAnn) < 0.5;
        if (isMin) minFound = true;
        const badge = isMin ? `<span class="badge-min">Lowest (Exempt Limit)</span>` : "";
        return `<tr><td>${name}${badge}</td><td>${fmt(val / 12)}</td><td>${fmt(val)}</td></tr>`;
      })
      .join("") +
      `<tr><td style="font-weight:800; color:var(--color-primary);">Tax-Exempt HRA</td><td style="font-weight:800; color:var(--color-primary);">${fmt(exemptAnn / 12)}</td><td style="font-weight:800; color:var(--color-primary);">${fmt(exemptAnn)}</td></tr>
       <tr><td style="font-weight:700;">Taxable HRA Portion</td><td style="font-weight:700;">${fmt(taxableAnn / 12)}</td><td style="font-weight:700;">${fmt(taxableAnn)}</td></tr>`;
  }

  periodBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.period;
      if (next === period) return;
      periodBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const factor = next === "monthly" ? 1 / 12 : 12;
      [inputBasic, inputDa, inputHraRec, inputRent].forEach(inp => {
        const cur = parseFloat(inp.value) || 0;
        inp.value = Math.round(cur * factor);
      });

      const unit = next === "monthly" ? "₹/Month" : "₹/Year";
      lblBasic.textContent = `Basic Salary (${unit})`;
      lblDa.textContent = `Dearness Allowance (DA, ${unit})`;
      lblHra.textContent = `HRA Received (${unit})`;
      lblRent.textContent = `Total Rent Paid (${unit})`;
      period = next;
      calculate();
    });
  });

  [inputBasic, inputDa, inputHraRec, inputRent, selectCity].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
