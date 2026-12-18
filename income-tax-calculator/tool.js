(function () {
  "use strict";

  const inputIncome = document.getElementById("input-income");
  const inputOther = document.getElementById("input-other-income");
  const selectAge = document.getElementById("select-age");
  const chkSalaried = document.getElementById("chk-salaried");
  const input80c = document.getElementById("input-80c");
  const input80d = document.getElementById("input-80d");
  const inputNps = document.getElementById("input-nps");
  const inputHra = document.getElementById("input-hra");
  const inputHomeloan = document.getElementById("input-homeloan");
  const input80ccd2 = document.getElementById("input-80ccd2");

  const resNewTax = document.getElementById("res-new-tax");
  const resOldTax = document.getElementById("res-old-tax");
  const resMonthlyTds = document.getElementById("res-monthly-tds");
  const resEffRate = document.getElementById("res-eff-rate");
  const verdictBanner = document.getElementById("verdict-banner");
  const taxBody = document.getElementById("tax-breakdown-body");

  function fmt(v) {
    return "₹" + Math.round(v).toLocaleString("en-IN");
  }

  function applySurcharge(slabTax, taxableIncome, isNew) {
    if (taxableIncome <= 5000000) return 0;
    let rate = 0;
    if (taxableIncome > 50000000) rate = isNew ? 0.25 : 0.37;
    else if (taxableIncome > 20000000) rate = 0.25;
    else if (taxableIncome > 10000000) rate = 0.15;
    else rate = 0.1;
    return slabTax * rate;
  }

  function calcNew(totalGross, stdDed, npsEmployer) {
    const taxable = Math.max(0, totalGross - stdDed - npsEmployer);
    if (taxable <= 1200000) {
      return { taxable, slabTax: 0, surcharge: 0, cess: 0, total: 0 };
    }
    const slabs = [
      [400000, 0],
      [800000, 0.05],
      [1200000, 0.1],
      [1600000, 0.15],
      [2000000, 0.2],
      [2400000, 0.25],
      [Infinity, 0.3]
    ];
    let slabTax = 0;
    let prev = 0;
    for (const [limit, r] of slabs) {
      if (taxable > prev) {
        slabTax += (Math.min(taxable, limit) - prev) * r;
        prev = limit;
      }
    }
    const excess = taxable - 1200000;
    if (slabTax > excess) slabTax = excess;

    const surcharge = applySurcharge(slabTax, taxable, true);
    const cess = (slabTax + surcharge) * 0.04;
    return { taxable, slabTax, surcharge, cess, total: slabTax + surcharge + cess };
  }

  function calcOld(totalGross, stdDed, totalOtherDed, age) {
    const taxable = Math.max(0, totalGross - stdDed - totalOtherDed);
    if (taxable <= 500000) {
      return { taxable, slabTax: 0, surcharge: 0, cess: 0, total: 0 };
    }
    const exemptLimit = age === "supersenior" ? 500000 : age === "senior" ? 300000 : 250000;
    let slabTax = 0;
    if (exemptLimit < 500000 && taxable > exemptLimit) {
      slabTax += (Math.min(taxable, 500000) - exemptLimit) * 0.05;
    }
    if (taxable > 500000) {
      slabTax += (Math.min(taxable, 1000000) - 500000) * 0.2;
    }
    if (taxable > 1000000) {
      slabTax += (taxable - 1000000) * 0.3;
    }
    const surcharge = applySurcharge(slabTax, taxable, false);
    const cess = (slabTax + surcharge) * 0.04;
    return { taxable, slabTax, surcharge, cess, total: slabTax + surcharge + cess };
  }

  function calculate() {
    const grossSalary = Math.max(0, parseFloat(inputIncome.value) || 0);
    const otherInc = Math.max(0, parseFloat(inputOther.value) || 0);
    const totalGross = grossSalary + otherInc;
    const isSalaried = chkSalaried.checked;
    const age = selectAge.value;

    const stdNew = isSalaried ? 75000 : 0;
    const stdOld = isSalaried ? 50000 : 0;

    const d80c = Math.min(150000, Math.max(0, parseFloat(input80c.value) || 0));
    const d80d = Math.min(100000, Math.max(0, parseFloat(input80d.value) || 0));
    const dNps = Math.min(50000, Math.max(0, parseFloat(inputNps.value) || 0));
    const dHra = Math.max(0, parseFloat(inputHra.value) || 0);
    const dHome = Math.min(200000, Math.max(0, parseFloat(inputHomeloan.value) || 0));
    const d80ccd2 = Math.max(0, parseFloat(input80ccd2.value) || 0);

    const oldTotalEx = d80c + d80d + dNps + dHra + dHome + d80ccd2;

    const n = calcNew(totalGross, stdNew, d80ccd2);
    const o = calcOld(totalGross, stdOld, oldTotalEx, age);

    const bestTax = Math.min(n.total, o.total);
    const effRate = totalGross > 0 ? (bestTax / totalGross) * 100 : 0;

    resNewTax.textContent = fmt(n.total);
    resOldTax.textContent = fmt(o.total);
    resMonthlyTds.textContent = fmt(bestTax / 12);
    resEffRate.textContent = effRate.toFixed(2) + "%";

    const diff = Math.round(o.total - n.total);
    if (diff > 50) {
      verdictBanner.textContent = `Recommendation: New Tax Regime is cheaper by ${fmt(diff)} per year compared to the Old Regime.`;
    } else if (diff < -50) {
      verdictBanner.textContent = `Recommendation: Old Tax Regime saves you ${fmt(-diff)} per year with your claimed deductions.`;
    } else {
      verdictBanner.textContent = `Both tax regimes yield virtually identical tax liability (${fmt(bestTax)}/year).`;
    }

    const rows = [
      ["Total Gross Income", fmt(totalGross), fmt(totalGross)],
      ["Standard Deduction", "−" + fmt(stdNew), "−" + fmt(stdOld)],
      ["Chapter VI-A, HRA & Sec 24(b) Deductions", "−" + fmt(d80ccd2), "−" + fmt(oldTotalEx)],
      ["Net Taxable Income", fmt(n.taxable), fmt(o.taxable)],
      ["Base Income Tax (After 87A Rebate)", fmt(n.slabTax), fmt(o.slabTax)],
      ["Surcharge (Above ₹50L)", fmt(n.surcharge), fmt(o.surcharge)],
      ["Health & Education Cess (4%)", fmt(n.cess), fmt(o.cess)],
      ["Final Total Income Tax Payable", fmt(n.total), fmt(o.total)]
    ];

    taxBody.innerHTML = rows
      .map((r, i) => {
        const strong = i === rows.length - 1 || i === 3;
        const st = strong ? "font-weight:800; color:var(--color-primary);" : "";
        return `<tr><td style="${i === rows.length - 1 ? "font-weight:800;" : ""}">${r[0]}</td><td style="${st}">${r[1]}</td><td style="${st}">${r[2]}</td></tr>`;
      })
      .join("");
  }

  [inputIncome, inputOther, selectAge, chkSalaried, input80c, input80d, inputNps, inputHra, inputHomeloan, input80ccd2].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
