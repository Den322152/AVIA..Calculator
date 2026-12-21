// AVIA CALCULATOR — TEMP MODULE
// Extracted without changing the original calculation logic.

    const TEMP_TABLE = {
      heights: [200, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000, 3000],
      temps: [0, -10, -20, -30, -40, -50],
      data: [
        [20, 20, 30, 30, 40, 40, 50, 50, 60, 90, 120, 170], // 0
        [20, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 290], // -10
        [30, 50, 60, 70, 90, 100, 120, 130, 140, 210, 280, 420], // -20
        [40, 60, 80, 100, 120, 140, 150, 170, 190, 280, 380, 570], // -30
        [50, 80, 100, 120, 150, 170, 190, 220, 240, 360, 480, 720], // -40
        [60, 90, 120, 150, 180, 210, 240, 270, 300, 450, 590, 890]  // -50
      ]
    };

    const tcTempInput = document.getElementById('tcTemp');
    const tcElevInput = document.getElementById('tcElev');
    
    const tcInputs = {
      IAF: document.getElementById('tcIaf'),
      FAF: document.getElementById('tcFaf'),
      Step: document.getElementById('tcStep'),
      MDA: document.getElementById('tcMda'),
      Missed: document.getElementById('tcMissed')
    };

    const tcBadges = {
      IAF: { h: document.getElementById('tcIafHeight'), c: document.getElementById('tcIafCorr'), f: document.getElementById('tcIafFinal') },
      FAF: { h: document.getElementById('tcFafHeight'), c: document.getElementById('tcFafCorr'), f: document.getElementById('tcFafFinal') },
      Step: { h: document.getElementById('tcStepHeight'), c: document.getElementById('tcStepCorr'), f: document.getElementById('tcStepFinal') },
      MDA: { h: document.getElementById('tcMdaHeight'), c: document.getElementById('tcMdaCorr'), f: document.getElementById('tcMdaFinal') },
      Missed: { h: document.getElementById('tcMissedHeight'), c: document.getElementById('tcMissedCorr'), f: document.getElementById('tcMissedFinal') }
    };

    const tcInfo = document.getElementById('tcInfo');

    function handleTempInput() {
      let val = tcTempInput.value;
      val = val.replace(',', '.');
      
      if (val === '' || val === '.') {
        tcTempInput.value = '-';
      } else if (!val.startsWith('-')) {
        tcTempInput.value = '-' + val.replace(/[^0-9.]/g, '');
      } else {
        let numPart = val.substring(1).replace(/[^0-9.]/g, '');
        const firstDot = numPart.indexOf('.');
        if (firstDot !== -1) {
          numPart = numPart.slice(0, firstDot + 1) + numPart.slice(firstDot + 1).replace(/\./g, '');
        }
        tcTempInput.value = '-' + numPart;
      }
      
      calculateTemp();
    }

    function interpolateTemp(temp, height) {
      let t = Math.max(-50, Math.min(0, temp));
      let h = Math.max(200, Math.min(3000, height));

      let tIdx1 = 0, tIdx2 = 0, tWeight = 0;
      for (let i = 0; i < TEMP_TABLE.temps.length - 1; i++) {
        if (t <= TEMP_TABLE.temps[i] && t >= TEMP_TABLE.temps[i+1]) {
          tIdx1 = i; tIdx2 = i+1;
          tWeight = (t - TEMP_TABLE.temps[i]) / (TEMP_TABLE.temps[i+1] - TEMP_TABLE.temps[i]);
          break;
        }
      }
      if (t <= -50) { tIdx1 = 5; tIdx2 = 5; tWeight = 0; }

      let hIdx1 = 0, hIdx2 = 0, hWeight = 0;
      for (let i = 0; i < TEMP_TABLE.heights.length - 1; i++) {
        if (h >= TEMP_TABLE.heights[i] && h <= TEMP_TABLE.heights[i+1]) {
          hIdx1 = i; hIdx2 = i+1;
          hWeight = (h - TEMP_TABLE.heights[i]) / (TEMP_TABLE.heights[i+1] - TEMP_TABLE.heights[i]);
          break;
        }
      }
      if (h >= 3000) { hIdx1 = TEMP_TABLE.heights.length - 1; hIdx2 = hIdx1; hWeight = 0; }

      const v00 = TEMP_TABLE.data[tIdx1][hIdx1];
      const v01 = TEMP_TABLE.data[tIdx1][hIdx2];
      const v10 = TEMP_TABLE.data[tIdx2][hIdx1];
      const v11 = TEMP_TABLE.data[tIdx2][hIdx2];

      const top = v00 + (v01 - v00) * hWeight;
      const bot = v10 + (v11 - v10) * hWeight;
      const result = top + (bot - top) * tWeight;

      return Math.round(result);
    }

    function calculateTemp() {
      const tempVal = tcTempInput.value.trim();
      const elevVal = tcElevInput.value.trim();

      Object.values(tcBadges).forEach(b => {
        b.h.textContent = 'Height: —';
        b.h.classList.remove('active');
        b.c.textContent = 'Corr: 0 ft';
        b.c.classList.remove('active');
        b.f.textContent = '—';
        b.f.classList.add('empty');
      });

      if (tempVal === '' || tempVal === '-') {
        tcInfo.innerHTML = 'Введите температуру.';
        tcInfo.className = 'temp-info-text';
        return;
      }

      const temp = parseFloat(tempVal);
      if (isNaN(temp)) {
        tcInfo.innerHTML = 'Некорректная температура.';
        tcInfo.className = 'temp-info-text';
        return;
      }

      if (temp >= 0) {
        tcInfo.innerHTML = 'Температура 0°C и выше. Поправка не требуется.';
        tcInfo.className = 'temp-info-text';
        return;
      }

      if (elevVal === '') {
        tcInfo.innerHTML = 'Введите высоту аэродрома.';
        tcInfo.className = 'temp-info-text';
        return;
      }
      
      const elev = parseFloat(elevVal) || 0;
      let hasValues = false;

      Object.keys(tcInputs).forEach(key => {
        const input = tcInputs[key];
        const badge = tcBadges[key];
        const val = input.value.trim();

        if (val !== '') {
          const publishedAlt = parseFloat(val) || 0;
          const height = publishedAlt - elev;
          
          if (height > 0) {
            badge.h.textContent = `Height: ${Math.round(height)} ft`;
            badge.h.classList.add('active');
            
            const corr = interpolateTemp(temp, height);
            badge.c.textContent = `Corr: +${corr} ft`;
            badge.c.classList.add('active');
            
            const finalAlt = publishedAlt + corr;
            badge.f.textContent = `${finalAlt} ft`;
            badge.f.classList.remove('empty');
            hasValues = true;
          }
        }
      });

      if (hasValues) {
        tcInfo.innerHTML = `Поправка для температуры ${temp}°C (высота аэродрома ${elev} ft).`;
        tcInfo.className = 'temp-info-text';
      } else {
        tcInfo.innerHTML = 'Введите опубликованные высоты (больше высоты аэродрома).';
        tcInfo.className = 'temp-info-text';
      }
    }

    function resetTemp() {
      tcTempInput.value = '-';
      tcElevInput.value = '';
      Object.values(tcInputs).forEach(input => input.value = '');
      calculateTemp();
    }

    tcTempInput.addEventListener('input', handleTempInput);
    tcElevInput.addEventListener('input', calculateTemp);
    Object.values(tcInputs).forEach(input => input.addEventListener('input', calculateTemp));

    // Инициализация
    initDowSelect();
    resetWind();
    calculateWind();
    resetSingle();
    resetDouble();
    resetDow();
    resetTemp();

  

