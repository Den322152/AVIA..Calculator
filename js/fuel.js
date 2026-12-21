// AVIA CALCULATOR — FUEL MODULE
// Extracted without changing the original calculation logic.

    function num(el) { const v = parseFloat(el.value); return isNaN(v) || !isFinite(v) ? 0 : v; }
    function rnd(val) { const n = parseFloat(val); return isNaN(n) || !isFinite(n) ? 0 : Math.round(n); }
    function isFilled(el) { const s = el.value.trim(); return s !== '' && !isNaN(parseFloat(s)); }
    function has5Chars(el) { return el.value.trim().length === 5; }
    function normalizeDensity(raw) {
      let s = raw.replace(',', '.').replace(/[^0-9.]/g, '');
      if (s.startsWith('.')) s = '0' + s;
      const firstDot = s.indexOf('.');
      if (firstDot !== -1) s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, '');
      return s;
    }

    // Fuel 1
    const remainingFuelInput = document.getElementById('remainingFuel');
    const beforeInput = document.getElementById('before');
    const addedLtInput = document.getElementById('addedLt');
    const densityInput = document.getElementById('density');
    const addedKgInput = document.getElementById('addedKg');
    const indicatedTotalInput = document.getElementById('indicatedTotal');
    const fuelUsedInput = document.getElementById('fuelUsed');
    const fieldFuelUsed = document.getElementById('fieldFuelUsed');
    const fieldBefore = document.getElementById('fieldBefore');
    const fieldAddedLt = document.getElementById('fieldAddedLt');
    const fieldDensity = document.getElementById('fieldDensity');
    const fieldAddedKg = document.getElementById('fieldAddedKg');
    const fieldIndicated = document.getElementById('fieldIndicated');

    densityInput.addEventListener('input', () => {
      const normalized = normalizeDensity(densityInput.value);
      if (normalized !== densityInput.value) densityInput.value = normalized;
      calculateSingle();
    });

    function calculateSingle() {
      const addedLt = num(addedLtInput), density = num(densityInput), indicated = num(indicatedTotalInput), remaining = num(remainingFuelInput);
      const addedKg = addedLt * density;
      const allFilled = isFilled(remainingFuelInput) && isFilled(addedLtInput) && isFilled(densityInput) && has5Chars(indicatedTotalInput);
      
      addedKgInput.value = addedLt === 0 || density === 0 ? '' : String(rnd(addedKg));
      [fieldFuelUsed, fieldBefore, fieldAddedLt, fieldDensity, fieldAddedKg, fieldIndicated].forEach(f => f.classList.remove('field-green-active', 'field-blue-active'));

      if (!allFilled) { fuelUsedInput.value = ''; beforeInput.value = ''; return; }
      
      const diff = rnd(indicated - (addedKg + remaining));
      
      if (diff > 0) {
        fuelUsedInput.value = `Не требуется (+${diff} kg)`;
        beforeInput.value = String(remaining);
      } else {
        const fuelUsed = Math.abs(diff);
        fuelUsedInput.value = String(fuelUsed);
        beforeInput.value = String(rnd(remaining - fuelUsed));
      }
      
      fieldFuelUsed.classList.add('field-green-active');
      [fieldBefore, fieldAddedLt, fieldDensity, fieldAddedKg, fieldIndicated].forEach(f => f.classList.add('field-blue-active'));
    }

    function resetSingle() {
      [remainingFuelInput, addedLtInput, densityInput, indicatedTotalInput].forEach(el => el.value = '');
      fuelUsedInput.value = ''; beforeInput.value = ''; addedKgInput.value = '';
      [fieldFuelUsed, fieldBefore, fieldAddedLt, fieldDensity, fieldAddedKg, fieldIndicated].forEach(f => f.classList.remove('field-green-active', 'field-blue-active'));
      remainingFuelInput.focus();
    }
    [remainingFuelInput, addedLtInput, indicatedTotalInput].forEach(input => input.addEventListener('input', calculateSingle));

    // Fuel 2
    const remainingFuelInput2 = document.getElementById('remainingFuel2');
    const beforeInput2 = document.getElementById('before2');
    const addedLtInput2 = document.getElementById('addedLt2');
    const densityInput2 = document.getElementById('density2');
    const addedLtInput2b = document.getElementById('addedLt2b');
    const densityInput2b = document.getElementById('density2b');
    const addedKgInput2 = document.getElementById('addedKg2');
    const indicatedTotalInput2 = document.getElementById('indicatedTotal2');
    const fuelUsedInput2 = document.getElementById('fuelUsed2');
    const fieldFuelUsed2 = document.getElementById('fieldFuelUsed2');
    const fieldBefore2 = document.getElementById('fieldBefore2');
    const fieldAddedLt2 = document.getElementById('fieldAddedLt2');
    const fieldDensity2 = document.getElementById('fieldDensity2');
    const fieldAddedLt2b = document.getElementById('fieldAddedLt2b');
    const fieldDensity2b = document.getElementById('fieldDensity2b');
    const fieldAddedKg2 = document.getElementById('fieldAddedKg2');
    const fieldIndicated2 = document.getElementById('fieldIndicated2');

    function bindDensity(inputEl, calcFn) {
      inputEl.addEventListener('input', () => {
        const normalized = normalizeDensity(inputEl.value);
        if (normalized !== inputEl.value) inputEl.value = normalized;
        calcFn();
      });
    }
    bindDensity(densityInput2, calculateDouble);
    bindDensity(densityInput2b, calculateDouble);

    function calculateDouble() {
      const addedLt1 = num(addedLtInput2), density1 = num(densityInput2), addedLt2 = num(addedLtInput2b), density2 = num(densityInput2b);
      const indicated = num(indicatedTotalInput2), remaining = num(remainingFuelInput2);
      const addedKg = (addedLt1 * density1) + (addedLt2 * density2);
      const allFilled = isFilled(remainingFuelInput2) && isFilled(addedLtInput2) && isFilled(densityInput2) && isFilled(addedLtInput2b) && isFilled(densityInput2b) && has5Chars(indicatedTotalInput2);
      
      addedKgInput2.value = addedKg === 0 ? '' : String(rnd(addedKg));
      [fieldFuelUsed2, fieldBefore2, fieldAddedLt2, fieldDensity2, fieldAddedLt2b, fieldDensity2b, fieldAddedKg2, fieldIndicated2].forEach(f => f.classList.remove('field-green-active', 'field-blue-active'));

      if (!allFilled) { fuelUsedInput2.value = ''; beforeInput2.value = ''; return; }
      
      const diff = rnd(indicated - (addedKg + remaining));
      
      if (diff > 0) {
        fuelUsedInput2.value = `Не требуется (+${diff} kg)`;
        beforeInput2.value = String(remaining);
      } else {
        const fuelUsed = Math.abs(diff);
        fuelUsedInput2.value = String(fuelUsed);
        beforeInput2.value = String(rnd(remaining - fuelUsed));
      }
      
      fieldFuelUsed2.classList.add('field-green-active');
      [fieldBefore2, fieldAddedLt2, fieldDensity2, fieldAddedLt2b, fieldDensity2b, fieldAddedKg2, fieldIndicated2].forEach(f => f.classList.add('field-blue-active'));
    }

    function resetDouble() {
      [remainingFuelInput2, addedLtInput2, densityInput2, addedLtInput2b, densityInput2b, indicatedTotalInput2].forEach(el => el.value = '');
      fuelUsedInput2.value = ''; beforeInput2.value = ''; addedKgInput2.value = '';
      [fieldFuelUsed2, fieldBefore2, fieldAddedLt2, fieldDensity2, fieldAddedLt2b, fieldDensity2b, fieldAddedKg2, fieldIndicated2].forEach(f => f.classList.remove('field-green-active', 'field-blue-active'));
      remainingFuelInput2.focus();
    }
    [remainingFuelInput2, addedLtInput2, addedLtInput2b, indicatedTotalInput2].forEach(input => input.addEventListener('input', calculateDouble));

    // Wind
