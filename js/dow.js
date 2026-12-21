// AVIA CALCULATOR — DOW MODULE
// Extracted without changing the original calculation logic.

    const DOW_DATA = {
      "RA-73029": { type: "B757-200", config: "72C", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:61667,doi:44.67,mac:19.95}, "2/6":{dow:61752,doi:45.25,mac:20.29}, "2/7":{dow:61837,doi:44.47,mac:19.85}, "2/8":{dow:61922,doi:44.71,mac:19.99}, "2/9":{dow:62007,doi:45.30,mac:20.33}, "3/5":{dow:61757,doi:43.72,mac:19.42}, "3/6":{dow:61842,doi:44.31,mac:19.76}, "3/7":{dow:61927,doi:43.52,mac:19.32}, "3/8":{dow:62012,doi:43.76,mac:19.46}, "3/9":{dow:62097,doi:44.35,mac:19.80}, "4/5":{dow:61847,doi:42.77,mac:18.89}, "4/6":{dow:61932,doi:43.36,mac:19.23}, "4/7":{dow:62017,doi:42.57,mac:18.79}, "4/8":{dow:62102,doi:42.82,mac:18.93}, "4/9":{dow:62187,doi:43.40,mac:19.27}, "2/1*":{dow:61139,doi:44.38,mac:19.76} }, pantry: { "P1":{kg:-70,iu:-0.12}, "P3":{kg:70,iu:0.12}, "P1RT":{kg:-30,iu:-0.05}, "P2RT":{kg:80,iu:0.14}, "P3RT":{kg:130,iu:0.22}, "O":{kg:-188,iu:-0.32} } },
      "RA-73071": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:59818,doi:43.48,mac:19.16}, "2/6":{dow:59903,doi:44.06,mac:19.51}, "3/5":{dow:59908,doi:42.53,mac:18.61}, "3/6":{dow:59993,doi:43.12,mac:18.96}, "4/5":{dow:59998,doi:41.58,mac:18.07}, "4/6":{dow:60083,doi:42.17,mac:18.42}, "2/1*":{dow:59288,doi:42.32,mac:18.44} }, pantry: { "P1":{kg:-93,iu:-0.88}, "P3":{kg:107,iu:0.36}, "P1RT":{kg:4,iu:-0.56}, "P2RT":{kg:97,iu:0.33}, "P3RT":{kg:204,iu:0.69}, "O":{kg:-190,iu:-1.21} } },
      "RA-73072": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:60291,doi:43.29,mac:19.08}, "2/6":{dow:60376,doi:43.87,mac:19.43}, "3/5":{dow:60381,doi:42.34,mac:18.54}, "3/6":{dow:60466,doi:42.93,mac:18.88}, "4/5":{dow:60471,doi:41.39,mac:17.99}, "4/6":{dow:60556,doi:41.98,mac:18.34}, "2/1*":{dow:59761,doi:42.13,mac:18.37} }, pantry: { "P1":{kg:-93,iu:-0.88}, "P3":{kg:107,iu:0.36}, "P1RT":{kg:4,iu:-0.56}, "P2RT":{kg:97,iu:0.33}, "P3RT":{kg:204,iu:0.69}, "O":{kg:-190,iu:-1.21} } },
      "RA-73074": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:59566,doi:44.29,mac:19.62}, "2/6":{dow:59651,doi:44.87,mac:19.97}, "2/7":{dow:59736,doi:44.09,mac:19.52}, "3/5":{dow:59656,doi:43.34,mac:19.07}, "3/6":{dow:59741,doi:43.92,mac:19.42}, "3/7":{dow:59826,doi:43.14,mac:18.97}, "4/5":{dow:59746,doi:42.39,mac:18.52}, "4/6":{dow:59831,doi:42.98,mac:18.87}, "4/7":{dow:59916,doi:42.19,mac:18.42}, "2/1*":{dow:59036,doi:43.12,mac:18.90} }, pantry: { "P1":{kg:-70,iu:-0.12}, "P3":{kg:70,iu:0.12}, "P1RT":{kg:-30,iu:-0.05}, "P2RT":{kg:80,iu:0.14}, "P3RT":{kg:130,iu:0.22}, "O":{kg:-188,iu:-0.32} } },
      "RA-73075": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:60291,doi:43.60,mac:19.26}, "2/6":{dow:60376,doi:44.18,mac:19.61}, "2/7":{dow:60461,doi:43.40,mac:19.16}, "3/5":{dow:60381,doi:42.65,mac:18.72}, "3/6":{dow:60466,doi:43.23,mac:19.06}, "3/7":{dow:60551,doi:42.45,mac:18.61}, "4/5":{dow:60471,doi:41.70,mac:18.17}, "4/6":{dow:60556,doi:42.29,mac:18.52}, "4/7":{dow:60641,doi:41.50,mac:18.07}, "2/1*":{dow:59761,doi:42.43,mac:18.55} }, pantry: { "P2":{kg:-70,iu:-0.12}, "P2RT":{kg:80,iu:0.14}, "O":{kg:-188,iu:-0.32} } },
      "RA-73076": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:59507,doi:39.71,mac:16.92}, "2/6":{dow:59592,doi:40.30,mac:17.28}, "2/7":{dow:59677,doi:39.51,mac:16.82}, "3/5":{dow:59597,doi:38.76,mac:16.37}, "3/6":{dow:59682,doi:39.35,mac:16.73}, "3/7":{dow:59767,doi:38.56,mac:16.28}, "4/5":{dow:59687,doi:37.81,mac:15.83}, "4/6":{dow:59772,doi:38.40,mac:16.18}, "4/7":{dow:59857,doi:37.62,mac:15.73}, "2/1*":{dow:58977,doi:38.58,mac:16.20} }, pantry: { "P2":{kg:-93,iu:-0.88}, "P2RT":{kg:107,iu:0.36}, "O":{kg:-190,iu:-1.21} } },
      "RA-73077": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:59411,doi:39.87,mac:17.01}, "2/6":{dow:59496,doi:40.46,mac:17.36}, "2/7":{dow:59581,doi:39.68,mac:16.91}, "3/5":{dow:59501,doi:38.93,mac:16.46}, "3/6":{dow:59586,doi:39.51,mac:16.82}, "3/7":{dow:59671,doi:38.73,mac:16.36}, "4/5":{dow:59591,doi:37.98,mac:15.91}, "4/6":{dow:59676,doi:38.57,mac:16.27}, "4/7":{dow:59761,doi:37.78,mac:15.82}, "2/1*":{dow:58881,doi:38.71,mac:16.27} }, pantry: { "P1":{kg:-70,iu:-0.12}, "P3":{kg:70,iu:0.12}, "P1RT":{kg:-30,iu:-0.05}, "P2RT":{kg:80,iu:0.14}, "P3RT":{kg:130,iu:0.22}, "O":{kg:-188,iu:-0.32} } },
      "RA-73357": { type: "B757-200", config: "238Y", stdFlyaway: 250, weightStep: 10, iuStep: 0.043, iuDirection: -1, crews: { "2/5":{dow:59855,doi:43.13,mac:18.96}, "2/6":{dow:59940,doi:43.71,mac:19.31}, "2/7":{dow:60025,doi:42.93,mac:18.86}, "3/5":{dow:59945,doi:42.18,mac:18.41}, "3/6":{dow:60030,doi:42.77,mac:18.76}, "3/7":{dow:60115,doi:41.98,mac:18.31}, "4/5":{dow:60035,doi:41.23,mac:17.86}, "4/6":{dow:60120,doi:41.82,mac:18.21}, "4/7":{dow:60205,doi:41.03,mac:17.76}, "2/1*":{dow:59321,doi:42.00,mac:18.26} }, pantry: { "P1":{kg:-97,iu:-0.84}, "P3":{kg:103,iu:0.40}, "P1RT":{kg:0,iu:-0.51}, "P2RT":{kg:97,iu:0.33}, "P3RT":{kg:200,iu:0.73}, "O":{kg:-194,iu:-1.16} } },
      "RA-73030": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:89307,doi:51.14,mac:22.83}, "2/9":{dow:89392,doi:51.62,mac:23.10}, "2/10":{dow:89477,doi:52.10,mac:23.37}, "2/11":{dow:89562,doi:52.58,mac:23.65}, "3/8":{dow:89397,doi:50.60,mac:22.52}, "3/9":{dow:89482,doi:51.08,mac:22.80}, "3/10":{dow:89567,doi:51.56,mac:23.07}, "3/11":{dow:89652,doi:52.04,mac:23.34}, "4/8":{dow:89487,doi:50.05,mac:22.22}, "4/9":{dow:89572,doi:50.54,mac:22.49}, "4/10":{dow:89657,doi:51.02,mac:22.77}, "4/11":{dow:89742,doi:51.50,mac:23.04}, "2/1*":{dow:88450,doi:50.86,mac:22.64} }, pantry: { "P1":{kg:-105,iu:0.19}, "P3":{kg:42,iu:-0.03}, "P1RT":{kg:50,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:197,iu:-0.05}, "O":{kg:-260,iu:0.21} } },
      "RA-73032": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:89394,doi:50.39,mac:22.40}, "2/9":{dow:89479,doi:50.21,mac:22.31}, "2/10":{dow:89564,doi:50.03,mac:22.21}, "3/8":{dow:89484,doi:49.85,mac:22.10}, "3/9":{dow:89569,doi:49.67,mac:22.00}, "3/10":{dow:89654,doi:49.49,mac:21.91}, "4/8":{dow:89574,doi:49.31,mac:21.80}, "4/9":{dow:89659,doi:49.13,mac:21.70}, "4/10":{dow:89744,doi:48.95,mac:21.60}, "2/1*":{dow:88539,doi:50.67,mac:22.54} }, pantry: { "P1":{kg:-105,iu:0.19}, "P3":{kg:42,iu:-0.03}, "P1RT":{kg:50,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:197,iu:-0.05}, "O":{kg:-260,iu:0.21} } },
      "RA-73034": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:89458,doi:49.20,mac:21.73}, "2/9":{dow:89543,doi:49.02,mac:21.64}, "2/10":{dow:89628,doi:48.84,mac:21.54}, "3/8":{dow:89548,doi:48.66,mac:21.43}, "3/9":{dow:89633,doi:48.48,mac:21.33}, "3/10":{dow:89718,doi:48.30,mac:21.24}, "4/8":{dow:89638,doi:48.11,mac:21.13}, "4/9":{dow:89723,doi:47.94,mac:21.03}, "4/10":{dow:89808,doi:47.76,mac:20.94}, "2/1*":{dow:88603,doi:49.48,mac:21.86} }, pantry: { "P1":{kg:-105,iu:0.19}, "P3":{kg:42,iu:-0.03}, "P1RT":{kg:50,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:197,iu:-0.05}, "O":{kg:-260,iu:0.21} } },
      "RA-73078": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:89624,doi:49.93,mac:22.15}, "2/9":{dow:89709,doi:50.41,mac:22.43}, "2/10":{dow:89794,doi:50.90,mac:22.70}, "2/11":{dow:89879,doi:51.38,mac:22.97}, "3/8":{dow:89714,doi:49.39,mac:21.85}, "3/9":{dow:89799,doi:49.87,mac:22.13}, "3/10":{dow:89884,doi:50.36,mac:22.40}, "3/11":{dow:89969,doi:50.84,mac:22.67}, "4/8":{dow:89804,doi:48.85,mac:21.55}, "4/9":{dow:89889,doi:49.33,mac:21.82}, "4/10":{dow:89974,doi:49.81,mac:22.10}, "4/11":{dow:90059,doi:50.30,mac:22.37}, "2/1*":{dow:88767,doi:49.65,mac:21.97} }, pantry: { "P1":{kg:-107,iu:0.19}, "P3":{kg:40,iu:-0.03}, "P1RT":{kg:48,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:195,iu:-0.05}, "O":{kg:-262,iu:0.21} } },
      "RA-73079": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:90642,doi:55.81,mac:25.46}, "2/9":{dow:90727,doi:56.29,mac:25.73}, "2/10":{dow:90812,doi:56.77,mac:26.00}, "2/11":{dow:90897,doi:57.25,mac:26.26}, "2/12":{dow:90982,doi:56.82,mac:26.02}, "3/8":{dow:90732,doi:55.26,mac:25.16}, "3/9":{dow:90817,doi:55.75,mac:25.43}, "3/10":{dow:90902,doi:56.23,mac:25.69}, "3/11":{dow:90987,doi:56.71,mac:25.96}, "3/12":{dow:91072,doi:56.28,mac:25.72}, "4/8":{dow:90822,doi:54.72,mac:24.86}, "4/9":{dow:90907,doi:55.21,mac:25.12}, "4/10":{dow:90992,doi:55.69,mac:25.39}, "4/11":{dow:91077,doi:56.17,mac:25.66}, "4/12":{dow:91162,doi:55.73,mac:25.42}, "2/1*":{dow:89785,doi:55.47,mac:25.28} }, pantry: { "P1":{kg:-107,iu:0.19}, "P3":{kg:40,iu:-0.03}, "P1RT":{kg:48,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:195,iu:-0.05}, "O":{kg:-262,iu:0.21} } },
      "RA-73080": { type: "B767-300ER", config: "336Y", stdFlyaway: 450, weightStep: 10, iuStep: 0.05, iuDirection: 1, crews: { "2/8":{dow:89384,doi:51.51,mac:23.04}, "2/9":{dow:89469,doi:51.99,mac:23.31}, "2/10":{dow:89554,doi:52.48,mac:23.59}, "2/11":{dow:89639,doi:52.96,mac:23.86}, "2/12":{dow:89724,doi:52.53,mac:23.62}, "3/8":{dow:89474,doi:50.97,mac:22.73}, "3/9":{dow:89559,doi:51.45,mac:23.01}, "3/10":{dow:89644,doi:51.94,mac:23.28}, "3/11":{dow:89729,doi:52.42,mac:23.56}, "3/12":{dow:89814,doi:51.98,mac:23.31}, "4/8":{dow:89564,doi:50.43,mac:22.43}, "4/9":{dow:89649,doi:50.91,mac:22.71}, "4/10":{dow:89734,doi:51.39,mac:22.98}, "4/11":{dow:89819,doi:51.88,mac:23.25}, "4/12":{dow:89904,doi:51.44,mac:23.01}, "2/1*":{dow:88527,doi:51.17,mac:22.82} }, pantry: { "P1":{kg:-105,iu:0.19}, "P3":{kg:42,iu:-0.03}, "P1RT":{kg:50,iu:-0.16}, "P2RT":{kg:155,iu:-0.02}, "P3RT":{kg:197,iu:-0.05}, "O":{kg:-260,iu:0.21} } }
    };

    const dowRegSelect = document.getElementById('dowReg');
    const dowCrewSelect = document.getElementById('dowCrew');
    const dowPantrySelect = document.getElementById('dowPantry');
    const dowFlyawayInput = document.getElementById('dowFlyaway');
    const dowValInput = document.getElementById('dowVal');
    const doiValInput = document.getElementById('doiVal');
    const dowConfigInput = document.getElementById('dowConfig');
    const dowInfo = document.getElementById('dowInfo');
    
    const dowFieldDow = document.getElementById('dowFieldDow');
    const dowFieldDoi = document.getElementById('dowFieldDoi');

    function initDowSelect() {
      const regs = Object.keys(DOW_DATA).sort();
      regs.forEach(reg => {
        const opt = document.createElement('option');
        opt.value = reg;
        opt.textContent = `${reg} (${DOW_DATA[reg].type})`;
        dowRegSelect.appendChild(opt);
      });
    }

    function populateCrewCodes() {
      const reg = dowRegSelect.value;
      
      dowCrewSelect.innerHTML = '<option value="" disabled selected>Выберите код...</option>';
      dowPantrySelect.innerHTML = '<option value="" disabled selected>Выберите код...</option>';
      dowFlyawayInput.value = '';
      dowValInput.value = ''; doiValInput.value = ''; dowConfigInput.value = '';
      dowInfo.innerHTML = 'Выберите код экипажа.';
      dowInfo.className = 'dow-info-text';
      dowFieldDow.classList.remove('field-green-active');
      dowFieldDoi.classList.remove('field-green-active');

      if (!reg) return;
      const data = DOW_DATA[reg];

      const defaultWeight = data.type.includes('767') ? '450 kg included' : '250 kg included';
      dowFlyawayInput.setAttribute('placeholder', defaultWeight);

      Object.keys(data.crews).sort().forEach(code => {
        const opt = document.createElement('option');
        opt.value = code; opt.textContent = code;
        dowCrewSelect.appendChild(opt);
      });

      Object.keys(data.pantry).sort().forEach(code => {
        const opt = document.createElement('option');
        opt.value = code; opt.textContent = code;
        dowPantrySelect.appendChild(opt);
      });
    }

    function calculateDow() {
      const reg = dowRegSelect.value;
      const crew = dowCrewSelect.value;
      const pantry = dowPantrySelect.value;
      const factFlyawayStr = dowFlyawayInput.value.trim();

      if (!reg || !crew || !pantry) return;

      const data = DOW_DATA[reg];
      const baseData = data.crews[crew];
      const pantryData = data.pantry[pantry];

      let finalDow = baseData.dow;
      let finalDoi = baseData.doi;
      
      finalDow += pantryData.kg;
      finalDoi += pantryData.iu;

      let flyawayWeightDiff = 0;
      let flyawayIuDiff = 0;
      let factWeight = 0;
      
      if (factFlyawayStr !== '') {
        factWeight = parseFloat(factFlyawayStr) || 0;
        flyawayWeightDiff = factWeight - data.stdFlyaway;
        
        finalDow += flyawayWeightDiff;
        
        const steps = flyawayWeightDiff / data.weightStep;
        flyawayIuDiff = steps * data.iuStep * data.iuDirection; 
        
        finalDoi += flyawayIuDiff;
      }

      finalDow = Math.round(finalDow);
      finalDoi = Math.round(finalDoi * 100) / 100;

      dowValInput.value = String(finalDow);
      doiValInput.value = finalDoi.toFixed(2);
      dowConfigInput.value = data.config;

      dowFieldDow.classList.add('field-green-active');
      dowFieldDoi.classList.add('field-green-active');

      let details = `<div class="calc-details active">`;
      details += `<div><span>Base DOW</span><span>${baseData.dow} kg</span></div>`;
      details += `<div><span>Pantry (${pantry})</span><span>${pantryData.kg > 0 ? '+' : ''}${pantryData.kg} kg</span></div>`;
      
      if (factFlyawayStr !== '') {
        details += `<div><span>Fly-away (${factWeight} - ${data.stdFlyaway})</span><span>${flyawayWeightDiff > 0 ? '+' : ''}${flyawayWeightDiff} kg</span></div>`;
      }
      
      details += `<div><span>ИТОГО DOW</span><span>${finalDow} kg</span></div>`;
      details += `<br>`;
      details += `<div><span>Base DOI</span><span>${baseData.doi.toFixed(2)}</span></div>`;
      details += `<div><span>Pantry (${pantry})</span><span>${pantryData.iu > 0 ? '+' : ''}${pantryData.iu.toFixed(2)}</span></div>`;
      
      if (factFlyawayStr !== '') {
        details += `<div><span>Fly-away</span><span>${flyawayIuDiff > 0 ? '+' : ''}${flyawayIuDiff.toFixed(2)}</span></div>`;
      }
      
      details += `<div><span>ИТОГО DOI</span><span>${finalDoi.toFixed(2)}</span></div>`;
      details += `<br><div><span>%MAC</span><span>${baseData.mac.toFixed(2)}</span></div>`;
      details += `</div>`;

      let info = details;
      if (crew === "2/1*") {
        info += `<span class="dow-alert">* Данные включают буфетную тележку O (для ferry flight)</span>`;
      }
      
      dowInfo.innerHTML = info;
      dowInfo.className = '';
    }

    function resetDow() {
      dowRegSelect.value = '';
      dowCrewSelect.innerHTML = '<option value="" disabled selected>Сначала выберите борт...</option>';
      dowPantrySelect.innerHTML = '<option value="" disabled selected>Сначала выберите борт...</option>';
      dowFlyawayInput.value = '';
      dowFlyawayInput.setAttribute('placeholder', '250 kg included');
      dowValInput.value = ''; doiValInput.value = ''; dowConfigInput.value = '';
      dowInfo.innerHTML = 'Выберите параметры для расчета.';
      dowInfo.className = 'dow-info-text';
      
      dowFieldDow.classList.remove('field-green-active');
      dowFieldDoi.classList.remove('field-green-active');
    }

    // Temp Corr
