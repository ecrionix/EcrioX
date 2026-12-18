(function () {
  "use strict";

  const inputCtc = document.getElementById("input-ctc");
  const inputBonus = document.getElementById("input-bonus");
  const inputBasicPct = document.getElementById("input-basic-pct");
  const selectPf = document.getElementById("select-pf");
  const inputPt = document.getElementById("input-pt");
  const inputOldDed = document.getElementById("input-old-ded");
  const oldDedGroup = document.getElementById("old-deductions-group");
  const chkGratuity = document.getElementById("chk-gratuity");

  const ctcChips = document.querySelectorAll(".ctc-chip");
  const regimeBtns = document.querySelectorAll(".regime-btn");

  const resMonthlyInhand = document.getElementById("res-monthly-inhand");
  const resAnnualInhand = document.getElementById("res-annual-inhand");
  const resTax = document.getElementById("res-tax");
  const resMonthlyDed = document.getElementById("res-monthly-ded");
  const compareBanner = document.getElementById("compare-banner");
  const breakdownBody = document.getElementById("breakdown-body");

  let regime = "new";

  function formatINR(num) {
    return "₹" + Math.round(num).toLocaleString("en-IN");
  }

  function calcNewRegimeTax(grossSalary) {
    const taxable = Math.max(0, grossSalary - 75000);
    if (taxable <= 1200000) return 0; // Section 87A rebate up to 12L taxable

    const slabs = [
      [400000, 0.0],
      [800000, 0.05],
      [1200000, 0.1],
      [1600000, 0.15],
      [2000000, 0.2],
      [2400000, 0.25],
      [Infinity, 0.3]
    ];

    let tax = 0;
    let prev = 0;
    for (const [limit, rate] of slabs) {
      if (taxable > prev) {
        tax += (Math.min(taxable, limit) - prev) * rate;
        prev = limit;
      } else {
        break;
      }
    }

    // Marginal relief slightly above 12,00,000 taxable income
    const excessOver12L = taxable - 1200000;
    if (tax > excessOver12L) {
      tax = excessOver12L;
    }

    return tax * 1.04; // 4% Health & Education Cess
  }

  function calcOldRegimeTax(grossSalary, extraDeductions, ptAnnual) {
    const taxable = Math.max(0, grossSalary - 50000 - ptAnnual - Math.max(0, extraDeductions));
    if (taxable <= 500000) return 0;

    let tax = 0;
    if (taxable > 250000) tax += (Math.min(taxable, 500000) - 250000) * 0.05;
    if (taxable > 500000) tax += (Math.min(taxable, 1000000) - 500000) * 0.2;
    if (taxable > 1000000) tax += (taxable - 1000000) * 0.3;

    return tax * 1.04;
  }

  function calculate() {
    const ctc = Math.max(0, parseFloat(inputCtc.value) || 0);
    const bonus = Math.max(0, Math.min(ctc, parseFloat(inputBonus.value) || 0));
    const fixedCtc = Math.max(0, ctc - bonus);
    const basicPct = Math.max(10, Math.min(80, parseFloat(inputBasicPct.value) || 50)) / 100;
    const ptMonthly = Math.max(0, parseFloat(inputPt.value) || 0);
    const ptAnnual = ptMonthly * 12;
    const oldDed = Math.max(0, parseFloat(inputOldDed.value) || 0);
    const pfMode = selectPf.value;
    const hasGratuity = chkGratuity.checked;

    // Solve Basic cleanly so Gross + Employer PF + Gratuity = Fixed CTC
    // Gross ≈ Fixed CTC - EmployerPF - Gratuity; approximate Basic on fixed Gross iteratively (2 passes)
    let grossFixed = fixedCtc;
    let basicAnnual = grossFixed * basicPct;
    let employerPf = 0;
    let gratuity = 0;

    for (let i = 0; i < 3; i++) {
      basicAnnual = grossFixed * basicPct;
      if (pfMode === "capped") {
        employerPf = Math.min(21600, basicAnnual * 0.12);
      } else if (pfMode === "full") {
        employerPf = basicAnnual * 0.12;
      } else {
        employerPf = 0;
      }
      gratuity = hasGratuity ? basicAnnual * 0.0481 : 0;
      grossFixed = Math.max(0, fixedCtc - employerPf - gratuity);
    }

    const employeePf = employerPf;
    const totalTaxableGross = grossFixed + bonus;

    const newTax = calcNewRegimeTax(totalTaxableGross);
    const oldTax = calcOldRegimeTax(totalTaxableGross, oldDed + Math.min(150000, employeePf), ptAnnual);
    const activeTax = regime === "new" ? newTax : oldTax;

    const annualTakeHome = Math.max(0, totalTaxableGross - employeePf - ptAnnual - activeTax);
    const monthlyTakeHome = annualTakeHome / 12;
    const monthlyFixedInHand = Math.max(0, (grossFixed - employeePf - ptAnnual - activeTax) / 12);

    resMonthlyInhand.textContent = formatINR(bonus > 0 ? monthlyFixedInHand : monthlyTakeHome);
    resAnnualInhand.textContent = formatINR(annualTakeHome);
    resTax.textContent = formatINR(activeTax);
    resMonthlyDed.textContent = formatINR((employeePf + ptAnnual + activeTax) / 12);

    const diff = Math.round(oldTax - newTax);
    if (diff > 100) {
      compareBanner.textContent = `Tax Comparison: New Tax Regime saves you ${formatINR(diff)}/year compared to Old Regime (Old tax: ${formatINR(oldTax)} vs New tax: ${formatINR(newTax)}).`;
    } else if (diff < -100) {
      compareBanner.textContent = `Tax Comparison: Old Tax Regime saves you ${formatINR(-diff)}/year given your deductions (Old tax: ${formatINR(oldTax)} vs New tax: ${formatINR(newTax)}).`;
    } else {
      compareBanner.textContent = `Tax Comparison: Both New and Old Tax Regimes result in virtually identical tax (${formatINR(newTax)}/year).`;
    }

    const rows = [
      ["Total Cost to Company (CTC)", ctc / 12, ctc],
      ["Less: Employer EPF Contribution", -employerPf / 12, -employerPf],
      ["Less: Employer Gratuity (4.81% Basic)", -gratuity / 12, -gratuity],
      ["Gross Salary (Fixed + Bonus)", totalTaxableGross / 12, totalTaxableGross],
      ["  • Basic Pay", basicAnnual / 12, basicAnnual],
      ["Less: Employee EPF Deduction", -employeePf / 12, -employeePf],
      ["Less: Professional Tax", -ptMonthly, -ptAnnual],
      [`Less: Income Tax + 4% Cess (${regime === "new" ? "New" : "Old"})`, -activeTax / 12, -activeTax],
      ["Net Take-Home In-Hand Pay", annualTakeHome / 12, annualTakeHome]
    ];

    breakdownBody.innerHTML = rows
      .map(([name, m, a], idx) => {
        const bold = idx === rows.length - 1 || idx === 3 || idx === 0;
        const style = bold ? "font-weight:800; color: var(--color-primary);" : "";
        return `<tr>
          <td style="${idx === rows.length - 1 ? "font-weight:800;" : ""}">${name}</td>
          <td style="${style}">${formatINR(m)}</td>
          <td style="${style}">${formatINR(a)}</td>
        </tr>`;
      })
      .join("");
  }

  ctcChips.forEach(chip => {
    chip.addEventListener("click", () => {
      ctcChips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      inputCtc.value = chip.dataset.ctc;
      calculate();
    });
  });

  regimeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      regimeBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      regime = btn.dataset.regime;
      oldDedGroup.style.display = regime === "old" ? "flex" : "none";
      calculate();
    });
  });

  [inputCtc, inputBonus, inputBasicPct, selectPf, inputPt, inputOldDed, chkGratuity].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
