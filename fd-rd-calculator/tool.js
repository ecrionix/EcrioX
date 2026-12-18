(function () {
  "use strict";

  const modeTabs = document.querySelectorAll(".mode-tab");
  const inputAmount = document.getElementById("input-amount");
  const lblAmount = document.getElementById("lbl-amount");
  const inputRate = document.getElementById("input-rate");
  const inputYears = document.getElementById("input-years");
  const selectComp = document.getElementById("select-comp");
  const compGroup = document.getElementById("comp-group");
  const chkSenior = document.getElementById("chk-senior");

  const resMaturity = document.getElementById("res-maturity");
  const resPrincipal = document.getElementById("res-principal");
  const resInterest = document.getElementById("res-interest");
  const resEffRate = document.getElementById("res-eff-rate");
  const barPrincipal = document.getElementById("bar-principal");
  const barInterest = document.getElementById("bar-interest");
  const legendPrincipal = document.getElementById("legend-principal");
  const legendInterest = document.getElementById("legend-interest");
  const scheduleBody = document.getElementById("schedule-body");

  let mode = "fd";

  function fmt(v) {
    return "₹" + Math.round(v).toLocaleString("en-IN");
  }

  function calculate() {
    const amount = Math.max(100, parseFloat(inputAmount.value) || 0);
    const baseRate = Math.max(0.1, Math.min(25, parseFloat(inputRate.value) || 7.0));
    const effectivePct = baseRate + (chkSenior.checked ? 0.5 : 0);
    const r = effectivePct / 100;
    const years = Math.max(1, Math.min(30, parseInt(inputYears.value, 10) || 5));
    const freq = parseInt(selectComp.value, 10);

    let rows = [];
    let totalPrincipal = 0;
    let finalMaturity = 0;

    if (mode === "fd") {
      totalPrincipal = amount;
      for (let y = 1; y <= years; y++) {
        let val = 0;
        if (freq === 0) {
          val = amount * (1 + r * y);
        } else {
          val = amount * Math.pow(1 + r / freq, freq * y);
        }
        rows.push({ year: y, deposited: amount, interest: val - amount, balance: val });
      }
      finalMaturity = rows[rows.length - 1].balance;
    } else {
      // Recurring Deposit (Standard Indian bank quarterly compounding on each installment)
      const qRate = r / 4;
      for (let y = 1; y <= years; y++) {
        const totalMonths = y * 12;
        let bal = 0;
        for (let m = 0; m < totalMonths; m++) {
          const monthsElapsed = totalMonths - m;
          const quarters = monthsElapsed / 3;
          bal += amount * Math.pow(1 + qRate, quarters);
        }
        const dep = amount * totalMonths;
        rows.push({ year: y, deposited: dep, interest: bal - dep, balance: bal });
      }
      totalPrincipal = amount * years * 12;
      finalMaturity = rows[rows.length - 1].balance;
    }

    const totalInterest = Math.max(0, finalMaturity - totalPrincipal);
    const pPct = finalMaturity > 0 ? (totalPrincipal / finalMaturity) * 100 : 100;
    const iPct = Math.max(0, 100 - pPct);

    resMaturity.textContent = fmt(finalMaturity);
    resPrincipal.textContent = fmt(totalPrincipal);
    resInterest.textContent = fmt(totalInterest);
    resEffRate.textContent = effectivePct.toFixed(2) + "% p.a.";

    barPrincipal.style.width = pPct.toFixed(1) + "%";
    barInterest.style.width = iPct.toFixed(1) + "%";
    legendPrincipal.textContent = `Deposited: ${pPct.toFixed(1)}%`;
    legendInterest.textContent = `Interest Earned: ${iPct.toFixed(1)}%`;

    scheduleBody.innerHTML = rows
      .map(
        row => `<tr>
          <td><strong>Year ${row.year}</strong></td>
          <td>${fmt(row.deposited)}</td>
          <td style="color:#16A34A; font-weight:600;">${fmt(row.interest)}</td>
          <td style="font-weight:800;">${fmt(row.balance)}</td>
        </tr>`
      )
      .join("");
  }

  modeTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      modeTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      mode = tab.dataset.mode;

      if (mode === "rd") {
        lblAmount.textContent = "Monthly RD Deposit (₹)";
        compGroup.style.opacity = "0.55";
        selectComp.disabled = true;
        if (parseFloat(inputAmount.value) >= 50000) inputAmount.value = "5000";
      } else {
        lblAmount.textContent = "FD Investment Amount (₹)";
        compGroup.style.opacity = "1";
        selectComp.disabled = false;
        if (parseFloat(inputAmount.value) <= 10000) inputAmount.value = "100000";
      }
      calculate();
    });
  });

  [inputAmount, inputRate, inputYears, selectComp, chkSenior].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
