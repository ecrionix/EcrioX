(function () {
  "use strict";

  const unitBtns = document.querySelectorAll(".unit-btn");
  const selectStandard = document.getElementById("select-standard");
  const metricHeightGroup = document.getElementById("metric-height-group");
  const impHeightGroup = document.getElementById("imp-height-group");

  const inputCm = document.getElementById("input-cm");
  const inputFt = document.getElementById("input-ft");
  const inputIn = document.getElementById("input-in");
  const inputWeight = document.getElementById("input-weight");
  const lblWeight = document.getElementById("lbl-weight");
  const inputAge = document.getElementById("input-age");
  const selectSex = document.getElementById("select-sex");
  const selectActivity = document.getElementById("select-activity");

  const resBmi = document.getElementById("res-bmi");
  const resCategory = document.getElementById("res-category");
  const resRange = document.getElementById("res-range");
  const resCalories = document.getElementById("res-calories");
  const gaugePointer = document.getElementById("gauge-pointer");
  const bmiNote = document.getElementById("bmi-note");

  let unit = "metric";

  function calculate() {
    let heightM = 1.7;
    let weightKg = 68;

    if (unit === "metric") {
      const cm = Math.max(50, Math.min(280, parseFloat(inputCm.value) || 170));
      heightM = cm / 100;
      weightKg = Math.max(10, Math.min(400, parseFloat(inputWeight.value) || 68));
    } else {
      const ft = Math.max(1, parseFloat(inputFt.value) || 0);
      const inch = Math.max(0, parseFloat(inputIn.value) || 0);
      const totalIn = Math.max(24, ft * 12 + inch);
      heightM = totalIn * 0.0254;
      const lbs = Math.max(20, parseFloat(inputWeight.value) || 150);
      weightKg = lbs * 0.45359237;
    }

    const bmi = weightKg / (heightM * heightM);
    const std = selectStandard.value;
    const upperNormal = std === "asian" ? 22.9 : 24.9;
    const obeseCutoff = std === "asian" ? 25.0 : 30.0;

    let cat = "Normal Weight";
    let color = "#16A34A";
    if (bmi < 18.5) {
      cat = "Underweight";
      color = "#2563EB";
    } else if (bmi <= upperNormal) {
      cat = "Normal Weight";
      color = "#16A34A";
    } else if (bmi < obeseCutoff) {
      cat = "Overweight";
      color = "#D97706";
    } else {
      cat = "Obesity";
      color = "#DC2626";
    }

    const minHealthyKg = 18.5 * heightM * heightM;
    const maxHealthyKg = upperNormal * heightM * heightM;
    const bmiPrime = bmi / upperNormal;

    // Mifflin-St Jeor BMR
    const age = Math.max(10, Math.min(110, parseFloat(inputAge.value) || 28));
    const heightCm = heightM * 100;
    const bmrBase = 10 * weightKg + 6.25 * heightCm - 5 * age;
    const bmr = selectSex.value === "male" ? bmrBase + 5 : bmrBase - 161;
    const tdee = bmr * (parseFloat(selectActivity.value) || 1.375);

    resBmi.textContent = bmi.toFixed(1);
    resCategory.textContent = cat;
    resCategory.style.color = color;

    if (unit === "metric") {
      resRange.textContent = `${minHealthyKg.toFixed(1)} – ${maxHealthyKg.toFixed(1)} kg`;
    } else {
      resRange.textContent = `${(minHealthyKg * 2.20462).toFixed(0)} – ${(maxHealthyKg * 2.20462).toFixed(0)} lbs`;
    }

    resCalories.textContent = `${Math.round(bmr).toLocaleString("en-US")} / ${Math.round(tdee).toLocaleString("en-US")} kcal`;

    // Map BMI 12..40 cleanly onto 0..100% track
    const pct = Math.max(2, Math.min(98, ((bmi - 12) / (40 - 12)) * 100));
    gaugePointer.style.left = pct.toFixed(1) + "%";

    bmiNote.textContent = `BMI Prime: ${bmiPrime.toFixed(2)} (1.00 = upper limit of Healthy range ${upperNormal}) • Formula: ${weightKg.toFixed(1)} kg ÷ (${heightM.toFixed(2)} m)²`;
  }

  unitBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.unit;
      if (next === unit) return;
      unitBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      if (next === "imperial") {
        const cm = parseFloat(inputCm.value) || 170;
        const totalIn = Math.round(cm / 2.54);
        inputFt.value = Math.floor(totalIn / 12);
        inputIn.value = totalIn % 12;
        const kg = parseFloat(inputWeight.value) || 68;
        inputWeight.value = Math.round(kg * 2.20462);
        lblWeight.textContent = "Weight (lbs)";
        metricHeightGroup.style.display = "none";
        impHeightGroup.style.display = "flex";
      } else {
        const ft = parseFloat(inputFt.value) || 5;
        const inch = parseFloat(inputIn.value) || 7;
        inputCm.value = Math.round((ft * 12 + inch) * 2.54);
        const lbs = parseFloat(inputWeight.value) || 150;
        inputWeight.value = Math.round(lbs * 0.45359237);
        lblWeight.textContent = "Weight (kg)";
        metricHeightGroup.style.display = "flex";
        impHeightGroup.style.display = "none";
      }
      unit = next;
      calculate();
    });
  });

  [selectStandard, inputCm, inputFt, inputIn, inputWeight, inputAge, selectSex, selectActivity].forEach(el => {
    el.addEventListener("input", calculate);
    el.addEventListener("change", calculate);
  });

  calculate();
})();
