(function () {
  "use strict";

  const selectFreq = document.getElementById("select-freq");
  const inputDeposit = document.getElementById("input-deposit");
  const lblDeposit = document.getElementById("lbl-deposit");
  const inputRate = document.getElementById("input-rate");
  const selectTenure = document.getElementById("select-tenure");

  const resMaturity = document.getElementById("res-maturity");
  const resInvested = document.getElementById("res-invested");
  const resInterest = document.getElementById("res-interest");
  const milestoneStrip = document.getElementById("milestone-strip");
  const scheduleBody = document.getElementById("schedule-body");

  function fmt(v) {
    return "₹" + Math.round(v).toLocaleString("en-IN");
  }

  function calculate() {
    const freq = selectFreq.value;
    const rawDep = Math.max(0, parseFloat(inputDeposit.value) || 0);
    const annualCap = 150000;
    const annualDeposit = freq === "monthly" ? Math.min(annualCap, rawDep * 12) : Math.min(annualCap, rawDep);
    const monthlyDeposit = annualDeposit / 12;

    const rate = Math.max(0.5, Math.min(20, parseFloat(inputRate.value) || 7.1)) / 100;
    const years = parseInt(selectTenure.value, 10) || 15;

    let balance = 0;
    let totalInvested = 0;
    const rows = [];

    for (let y = 1; y <= years; y++) {
      const opening = balance;
      let annualInt = 0;

      if (freq === "yearly") {
        // Annual lumpsum deposited before Apr 5 earns full 12 months interest
        annualInt = (opening + annualDeposit) * rate;
      } else {
        // Monthly deposit before 5th earns monthly interest averaged cleanly across 12 qualifying balances
        let monthlyBalSum = 0;
        for (let m = 1; m <= 12; m++) {
          monthlyBalSum += opening + monthlyDeposit * m;
        }
        annualInt = (monthlyBalSum / 12) * rate;
      }

      const closing = opening + annualDeposit + annualInt;
      totalInvested += annualDeposit;
      balance = closing;

      rows.push({
        year: y,
        opening,
        deposit: annualDeposit,
        interest: annualInt,
        closing
      });
    }

    const totalInterest = Math.max(0, balance - totalInvested);
    resMaturity.textContent = fmt(balance);
    resInvested.textContent = fmt(totalInvested);
    resInterest.textContent = fmt(totalInterest);

    const year7Bal = rows[6] ? fmt(rows[6].closing) : "—";
    milestoneStrip.innerHTML = `<strong>Key PPF Milestones:</strong> Loan facility available Years 3–6 • Partial withdrawal opens Year 7 (50% rule on Year-6/4 closing balance; Year 7 closing: <strong>${year7Bal}</strong>) • Full tax-free maturity at Year ${years}.`;

    scheduleBody.innerHTML = rows
      .map(
        r => `<tr>
          <td><strong>Year ${r.year}</strong></td>
          <td>${fmt(r.opening)}</td>
          <td>${fmt(r.deposit)}</td>
          <td style="color:#16A34A; font-weight:600;">${fmt(r.interest)}</td>
          <td style="font-weight:800;">${fmt(r.closing)}</td>
        </tr>`
      )
      .join("");
  }

  selectFreq.addEventListener("change", () => {
    if (selectFreq.value === "monthly") {
      lblDeposit.textContent = "Monthly PPF Installment (Max ₹12,500/mo)";
      inputDeposit.max = "12500";
      inputDeposit.step = "500";
      if (parseFloat(inputDeposit.value) > 12500) inputDeposit.value = "12500";
    } else {
      lblDeposit.textContent = "Annual PPF Investment (₹500 – ₹1.5L)";
      inputDeposit.max = "150000";
      inputDeposit.step = "500";
      if (parseFloat(inputDeposit.value) <= 12500) inputDeposit.value = "150000";
    }
    calculate();
  });

  [inputDeposit, inputRate, selectTenure].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
