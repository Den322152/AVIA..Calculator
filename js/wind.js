// AVIA CALCULATOR — WIND MODULE
// Extracted without changing the original calculation logic.

    let windMode = 'landing';
    
    function setWindMode(mode) {
      windMode = mode;
      document.getElementById('btnWindLanding').classList.toggle('active', mode === 'landing');
      document.getElementById('btnWindTakeoff').classList.toggle('active', mode === 'takeoff');
      calculateWind();
    }

    const KT_TO_MS = 0.514444, LIMIT_TAILWIND_KT = 10;
    
    const TABLE_LANDING = [
      { code: 6, action: "—", muMin: 0.62, muMax: 9.99, limitKt: 40, limitMs: 20.5 },
      { code: 5, action: "Good", muMin: 0.40, muMax: 0.61, limitKt: 40, limitMs: 20.5 },
      { code: 4, action: "Good to Medium", muMin: 0.36, muMax: 0.39, limitKt: 35, limitMs: 18.0 },
      { code: 3, action: "Medium", muMin: 0.30, muMax: 0.35, limitKt: 25, limitMs: 12.8 },
      { code: 2, action: "Medium to Poor", muMin: 0.26, muMax: 0.29, limitKt: 17, limitMs: 8.7 },
      { code: 1, action: "Poor", muMin: 0.17, muMax: 0.25, limitKt: 15, limitMs: 7.7 },
      { code: 0, action: "Nil", muMin: -1, muMax: 0.169, limitKt: 0, limitMs: 0 }
    ];

    const TABLE_TAKEOFF = [
      { code: 6, action: "—", muMin: 0.62, muMax: 9.99, limitKt: 20.5, limitMs: 12.8 },
      { code: 5, action: "Good", muMin: 0.40, muMax: 0.61, limitKt: 25, limitMs: 12.8 },
      { code: 4, action: "Good to Medium", muMin: 0.36, muMax: 0.39, limitKt: 20, limitMs: 10.2 },
      { code: 3, action: "Medium", muMin: 0.30, muMax: 0.35, limitKt: 17, limitMs: 8.7 },
      { code: 2, action: "Medium to Poor", muMin: 0.26, muMax: 0.29, limitKt: 15, limitMs: 7.7 },
      { code: 1, action: "Poor", muMin: 0.17, muMax: 0.25, limitKt: 13, limitMs: 6.6 },
      { code: 0, action: "Nil", muMin: -1, muMax: 0.169, limitKt: 0, limitMs: 0 }
    ];

    const wDir = document.getElementById('wDir'), wRwy = document.getElementById('wRwy'), wSpd = document.getElementById('wSpd'), wGust = document.getElementById('wGust'), wUnit = document.getElementById('wUnit'), wMu = document.getElementById('wMu');
    const wCross = document.getElementById('wCross'), wLong = document.getElementById('wLong'), wInfo = document.getElementById('wInfo');
    const wFieldCross = document.getElementById('wFieldCross'), wFieldLong = document.getElementById('wFieldLong');

    function calculateWind() {
      const dirVal = wDir.value, rwyVal = wRwy.value, spdVal = wSpd.value, gustVal = wGust.value, muVal = wMu.value;
      wFieldCross.classList.remove('field-green-active', 'field-red-active');
      wFieldLong.classList.remove('field-green-active', 'field-red-active');

      if (dirVal === '' || rwyVal === '' || spdVal === '') {
        wCross.value = ''; wLong.value = ''; wInfo.innerHTML = 'Введите данные для расчета.'; return;
      }
      const dir = parseFloat(dirVal) || 0, spdAvg = parseFloat(spdVal) || 0, rwy = parseFloat(rwyVal) || 0;
      let spdGust = parseFloat(gustVal); if (isNaN(spdGust)) spdGust = 0;
      
      const effectiveSpd = (spdGust > spdAvg) ? spdGust : spdAvg;
      const isGustUsed = effectiveSpd > spdAvg;
      const spdKt = wUnit.value === 'kt' ? effectiveSpd : effectiveSpd / KT_TO_MS;
      const spdMs = wUnit.value === 'ms' ? effectiveSpd : effectiveSpd * KT_TO_MS;
      
      let delta = (dir - rwy + 360) % 360; if (delta > 180) delta -= 360;
      const rad = delta * Math.PI / 180;
      const crossKt = Math.abs(spdKt * Math.sin(rad)), crossMs = Math.abs(spdMs * Math.sin(rad));
      const longKt = spdKt * Math.cos(rad), longMs = spdMs * Math.cos(rad);
      
      wCross.value = `${crossMs.toFixed(1)} m/s / ${crossKt.toFixed(1)} kt`;
      wLong.value = `${Math.abs(longMs).toFixed(1)} m/s / ${Math.abs(longKt).toFixed(1)} kt (${longKt >= 0 ? 'Head' : 'Tail'})`;

      if (muVal === '') {
        wInfo.innerHTML = isGustUsed ? `Gust used: ${effectiveSpd} ${wUnit.value === 'ms' ? 'm/s' : 'kt'}. Enter MBC to verify.` : 'Enter MBC to verify by table.'; return;
      }
      const mu = parseFloat(muVal);
      
      const currentTable = windMode === 'landing' ? TABLE_LANDING : TABLE_TAKEOFF;
      const row = currentTable.find(r => mu >= r.muMin && mu <= r.muMax) || currentTable[currentTable.length - 1];
      
      const failCross = crossKt > row.limitKt, failTail = longKt < -LIMIT_TAILWIND_KT, isNil = row.code === 0, isFail = failCross || failTail || isNil;
      if (isFail) { wFieldCross.classList.add('field-red-active'); wFieldLong.classList.add('field-red-active'); }
      else { wFieldCross.classList.add('field-green-active'); wFieldLong.classList.add('field-green-active'); }

      let infoHtml = `Mode: <b>${windMode === 'landing' ? 'Landing' : 'Take off'}</b><br>Runway Code: <b>${row.code} (${row.action})</b><br>Crosswind Limit: <b>${row.limitMs} m/s / ${row.limitKt} kt</b>`;
      if (isGustUsed) infoHtml += `<br><span style="color:#3b82f6;">Gust used: ${effectiveSpd} ${wUnit.value === 'ms' ? 'm/s' : 'kt'}</span>`;
      if (isNil) infoHtml += `<br><span class="wind-alert">WARNING: MBC < 0.17 (Nil). Landing prohibited!</span>`;
      else if (failCross) infoHtml += `<br><span class="wind-alert">WARNING: Crosswind exceeds limit!</span>`;
      if (failTail) infoHtml += `<br><span class="wind-alert">WARNING: Tailwind > ${LIMIT_TAILWIND_KT} kt!</span>`;
      wInfo.innerHTML = infoHtml;
    }
    function resetWind() { [wDir, wRwy, wSpd, wGust, wMu].forEach(el => el.value = ''); wUnit.value = 'ms'; calculateWind(); }
    [wDir, wRwy, wSpd, wGust, wMu].forEach(input => input.addEventListener('input', calculateWind));
    wUnit.addEventListener('change', calculateWind);

    // DOW/DOI
