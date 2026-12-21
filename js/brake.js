
/* AVIA CALCULATOR — BRAKE COOLING module
 * QRH data tables are intentionally not fabricated. Calculation engine is
 * enabled only after verified table transcription and validation.
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const aircraftOptions = [
    ['cf6', '767-300 / CF6-80C2B6F'],
    ['pw4060', '767-300 / PW4060'],
    ['rb211', '757-200 / RB211-535E4']
  ];
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function mount() {
    const root = $('main-brake');
    if (!root || root.dataset.brakeMounted) return;
    root.dataset.brakeMounted = '1';
    const optionHtml = aircraftOptions.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
    root.innerHTML = `
      <style>
        /* BRAKE uses the same fluid width and breakpoint behaviour as the other app tabs. */
        #main-brake{width:100%;min-width:0;max-width:100%;align-self:stretch;box-sizing:border-box}
        #main-brake.active{display:flex!important;flex-direction:column;width:100%;min-width:0;max-width:100%}
        #main-brake .brake-panel{display:block;width:100%;min-width:0;max-width:100%;align-self:stretch;box-sizing:border-box;background:#111c2e;border:1px solid #334155;border-radius:14px;padding:clamp(12px,2.5vw,20px);margin:0;color:#e5edf8;overflow:hidden}
        #main-brake .brake-panel h3{margin:0 0 14px;font-size:clamp(.9rem,2vw,1.05rem);letter-spacing:.7px;color:#93c5fd;line-height:1.35}
        #main-brake .brake-grid{display:grid;width:100%;min-width:0;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
        #main-brake .brake-field{display:flex;flex-direction:column;min-width:0;width:100%;align-self:stretch}
        #main-brake .brake-field.needs-input input,
        #main-brake .brake-field.needs-input select{border-color:#22c55e!important;box-shadow:0 0 0 2px rgba(34,197,94,.16);background:#10251f}
        #main-brake .brake-field.needs-input label{color:#86efac}
        #main-brake .brake-field.full{grid-column:1/-1}
        #main-brake .brake-field label{display:block;font-size:clamp(.7rem,2vw,.78rem);font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#94a3b8;padding-left:2px;line-height:1.35;margin:0 0 0;overflow-wrap:anywhere}
        /* Match HOT input dimensions, typography, colors and corner radius. */
        #main-brake .brake-field input,#main-brake .brake-field select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;min-height:0;padding:16px 18px;background:#1e293b;border:1.5px solid #334155;border-radius:16px;color:#f8fafc;font-size:clamp(1.1rem,3vw,1.25rem);font-weight:600;outline:none;transition:border-color .15s,box-shadow .15s,background .2s,color .2s;font-variant-numeric:tabular-nums;appearance:none}
        #main-brake .brake-field input{text-align:right}
        #main-brake .brake-field select{text-align:left;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;background-image:url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");background-repeat:no-repeat;background-position:right 18px center;background-size:18px}
        #main-brake .brake-field input:focus,#main-brake .brake-field select:focus{border-color:#3b82f6}
        #main-brake .brake-field input:disabled{opacity:.55}
        #main-brake .brake-note{font-size:.78rem;line-height:1.5;color:#cbd5e1;background:#17263a;border-left:3px solid #f59e0b;padding:11px;border-radius:8px;margin-top:12px;overflow-wrap:anywhere}
        #main-brake .brake-steps{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
        #main-brake .brake-step{min-width:0;padding:11px;border-radius:10px;background:#0b1728;border:1px solid #334155;font-size:.8rem;color:#cbd5e1;overflow-wrap:anywhere}
        #main-brake .brake-step b{display:block;color:#f8fafc;margin-bottom:3px}
        #main-brake .brake-reset{display:block;margin-top:14px;width:100%;min-height:46px;padding:11px;border:0;border-radius:10px;background:#334155;color:#fff;font-weight:800;font-size:.9rem}
        #main-brake .brake-method-toggle{display:block;grid-column:1/-1;width:100%;min-height:40px;margin:0 0 2px;padding:9px 12px;border:1px solid #3b82f6;border-radius:10px;background:#3b82f6;color:#fff;font-size:.82rem;font-weight:800;letter-spacing:.35px;box-shadow:0 0 0 2px rgba(59,130,246,.18);cursor:pointer}
        #main-brake #brakeSpeedLabel.gs-active{color:#c8102e!important}
        #main-brake .brake-result{display:none;width:100%;min-width:0;box-sizing:border-box;margin:14px 0 0;padding:14px;border:2px solid #64748b;border-radius:14px;background:#0b1728;color:#f8fafc;overflow-wrap:anywhere}
        #main-brake .brake-result.visible{display:block}
        #main-brake .brake-result.zone-normal{border-color:#22c55e;box-shadow:inset 0 0 0 1px #22c55e33}
        #main-brake .brake-result.zone-caution{border-color:#f59e0b;box-shadow:inset 0 0 0 1px #f59e0b33}
        #main-brake .brake-result.zone-melt{border-color:#ef4444;box-shadow:inset 0 0 0 1px #ef444433}
        #main-brake .brake-result h3{margin:0 0 8px;font-size:1rem;font-weight:900;letter-spacing:.4px}
        #main-brake .brake-result .brake-advice{font-size:.84rem;line-height:1.55;color:#e2e8f0}
        #main-brake .brake-calc-details{font-size:.84rem;line-height:1.55;color:#dbeafe;background:#13243a;border-radius:9px;padding:10px 12px;margin:0 0 10px;overflow-wrap:anywhere}
        #main-brake .brake-calc-details b{color:#fff}
        #main-brake .brake-result .brake-advice ul{padding-left:19px;margin:8px 0 0}
        #main-brake .brake-result .brake-advice li{margin:5px 0}
        @media(min-width:600px){#main-brake .brake-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}#main-brake .brake-field.full{grid-column:1/-1}}
        @media(max-width:599px){#main-brake .brake-panel{padding:12px}#main-brake .brake-grid{grid-template-columns:minmax(0,1fr);gap:12px}#main-brake .brake-field.full{grid-column:1}}
        @media(orientation:landscape) and (min-width:600px) and (max-height:700px){
          #main-brake .brake-panel{max-width:1100px!important;padding:12px 16px}
          #main-brake .brake-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 12px}
          #main-brake .brake-field.full,#main-brake .brake-method-toggle{grid-column:1/-1}
          #main-brake .brake-field label{font-size:.72rem;letter-spacing:.35px;min-height:2.1em}
          #main-brake .brake-result{max-width:1100px!important}
        }
        @media(orientation:landscape) and (min-width:900px){
          #main-brake .brake-panel{padding:14px 20px}
          #main-brake .brake-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 14px}
          #main-brake .brake-field.full,#main-brake .brake-method-toggle{grid-column:1/-1}
        }
        @media(orientation:landscape) and (max-height:600px){#main-brake .brake-panel{padding:10px}#main-brake .brake-grid{gap:9px 10px}}
      </style>
      <div class="brake-panel">
        <h3 id="brakeTitle">RECOMMENDED BRAKE COOLING SCHEDULE</h3>
        <div class="brake-grid">
          <div class="brake-field full"><label for="brakeAircraft">AIRCRAFT / ENGINE</label><select id="brakeAircraft">${optionHtml}</select></div>
          <div class="brake-field full"><label for="brakeScenario">SCENARIO</label><select id="brakeScenario"><option value="landing">LANDING</option><option value="rto" selected>RTO — REJECTED TAKEOFF</option></select></div>
          <div class="brake-field"><label for="brakeLandingWeight">AIRCRAFT WEIGHT (1000 kg)</label><input id="brakeLandingWeight" type="number" min="100" max="180" step="1" inputmode="decimal" placeholder="100–180"></div>
          <input type="hidden" id="brakeSpeedMethod" value="gs">
          <button type="button" class="brake-method-toggle" id="brakeSpeedMethodToggle" aria-label="Switch speed input method">SWITCH TO KIAS</button>
          <div class="brake-field" id="brakeOatField"><label for="brakeOat">OAT (°C)</label><input id="brakeOat" type="number" step="1" inputmode="decimal" placeholder="°C"></div>
          <div class="brake-field" id="brakeAltitudeField"><label for="brakeAltitude">PRESSURE ALTITUDE (ft)</label><input id="brakeAltitude" type="number" step="100" inputmode="numeric" placeholder="ft"></div>
          <div class="brake-field"><label for="brakeSpeed" id="brakeSpeedLabel">BRAKES-ON SPEED (G/S kt)</label><input id="brakeSpeed" type="number" min="0" step="1" inputmode="numeric" placeholder="введи G/S"></div>
          <div class="brake-field" id="brakeRunwayField"><label for="brakeRunway">RUNWAY HEADING (°)</label><input id="brakeRunway" type="number" min="0" max="360" step="1" inputmode="numeric" placeholder="°"></div>
          <div class="brake-field" id="brakeWindDirField"><label for="brakeWindDir">WIND DIRECTION (°)</label><input id="brakeWindDir" type="number" min="0" max="360" step="1" inputmode="numeric" placeholder="°"></div>
          <div class="brake-field" id="brakeWindSpeedField"><label for="brakeWindSpeed">WIND SPEED (kt)</label><input id="brakeWindSpeed" type="number" min="0" step="1" inputmode="numeric" placeholder="kt"></div>
          <div class="brake-field full"><label for="brakeMode">BRAKING MODE</label><select id="brakeMode"><option value="">Select braking mode…</option><option>MAX MAN</option><option>MAX AUTO</option><option>AUTOBRAKE 1</option><option>AUTOBRAKE 2</option><option>AUTOBRAKE 3</option><option>AUTOBRAKE 4</option><option>RTO MAX MAN</option></select></div>
          <div class="brake-field full" id="brakeReverseField"><label for="brakeReverse">REVERSE THRUST</label><select id="brakeReverse"><option value="none">No Reverse</option><option value="two">Two Engines Reverse</option></select></div>
        </div>
        <button type="button" class="brake-reset" id="brakeReset">RESET INPUTS</button>
      </div>
      <div class="brake-result" id="brakeResult" aria-live="polite">
        <h3 id="brakeResultZone">РЕЗУЛЬТАТ РАСЧЁТА</h3>
        <div id="brakeCalcDetails" class="brake-calc-details"></div>
        <div class="brake-advice" id="brakeResultAdvice"></div>
      </div>
`;
    const zoneContent = {
      normal: {title:'NORMAL ZONE', cls:'zone-normal', advice:'<p>По таблице Cooling Time для этой зоны специальная процедура не требуется.</p>'},
      caution: {title:'CAUTION ZONE', cls:'zone-caution', advice:'<ul><li>Возможно расплавление термопредохранителей колёс вследствие перегрева.</li><li>Отложить взлёт и выполнить осмотр через один час.</li><li>Если перегрев возник после взлёта, как можно скорее выпустить шасси и оставить его выпущенным не менее чем на 6 минут.</li></ul>'},
      melt: {title:'FUSE PLUG MELT ZONE', cls:'zone-melt', advice:'<ul><li>Немедленно освободить ВПП.</li><li>Не включать стояночный тормоз, за исключением случаев, когда это необходимо.</li><li>В течение одного часа не приближаться к шасси и не предпринимать попыток руления.</li><li>Может потребоваться замена шин, колёс и тормозных агрегатов.</li><li>Если перегрев возник после взлёта, как можно скорее выпустить шасси и оставить их выпущенными не менее чем на 10 минут.</li></ul>'}
    };
    // Расчётный модуль вызывает эту функцию после определения зоны по проверенным таблицам QRH.
    window.showBrakeResult = function(zone, detailsHtml='') {
      const item = zoneContent[zone];
      const card = $('brakeResult');
      if (!item || !card) return;
      card.className = `brake-result visible ${item.cls}`;
      $('brakeResultZone').textContent = item.title;
      $('brakeCalcDetails').innerHTML = detailsHtml;
      $('brakeResultAdvice').innerHTML = item.advice;
      card.scrollIntoView({behavior:'smooth',block:'nearest'});
    };
    const QRH = {"ref":{"cf6":[{"w":180,"o":0,"v":[15.1,16.1,17.0,22.8,24.3,25.8,31.8,33.9,35.9,41.8,44.6,47.4,52.7,56.3,59.9,null,null,null]},{"w":180,"o":10,"v":[15.7,16.6,17.6,23.6,25.1,26.6,32.9,35.0,37.2,43.2,46.1,49.1,54.5,58.3,62.0,null,null,null]},{"w":180,"o":20,"v":[16.2,17.2,18.2,24.4,26.0,27.5,34.0,36.2,38.5,44.7,47.7,50.7,56.4,60.3,64.2,null,null,null]},{"w":180,"o":30,"v":[16.7,17.7,18.7,25.2,26.8,28.4,35.0,37.4,39.7,46.1,49.2,52.3,58.2,62.2,66.2,null,null,null]},{"w":180,"o":40,"v":[16.9,18.0,19.0,25.6,27.3,29.0,35.8,38.2,40.5,47.2,50.4,53.6,59.6,63.7,67.9,null,null,null]},{"w":160,"o":0,"v":[13.7,14.5,15.3,20.6,21.9,23.2,28.5,30.4,32.3,37.5,40.0,42.5,47.2,50.4,53.6,57.6,61.6,65.6]},{"w":160,"o":10,"v":[14.1,15.0,15.9,21.3,22.6,24.0,29.5,31.5,33.4,38.8,41.4,44.0,48.9,52.2,55.5,59.6,63.8,67.9]},{"w":160,"o":20,"v":[14.6,15.5,16.4,22.0,23.4,24.8,30.5,32.5,34.5,40.1,42.8,45.4,50.5,54.0,57.4,61.7,65.9,70.2]},{"w":160,"o":30,"v":[15.0,16.0,16.9,22.7,24.1,25.5,31.5,33.5,35.6,41.3,44.1,46.9,52.1,55.7,59.3,63.7,68.1,72.5]},{"w":160,"o":40,"v":[15.3,16.2,17.2,23.1,24.5,26.0,32.1,34.2,36.3,42.3,45.1,48.0,53.4,57.0,60.7,65.2,69.8,74.3]},{"w":140,"o":0,"v":[12.2,13.0,13.7,18.3,19.4,20.6,25.3,26.9,28.6,33.1,35.3,37.4,41.5,44.3,47.1,50.6,54.0,57.5]},{"w":140,"o":10,"v":[12.7,13.4,14.2,18.9,20.1,21.3,26.2,27.9,29.5,34.2,36.5,38.8,43.0,45.9,48.8,52.4,56.0,59.6]},{"w":140,"o":20,"v":[13.1,13.9,14.6,19.6,20.8,22.0,27.0,28.8,30.5,35.4,37.7,40.1,44.4,47.4,50.5,54.1,57.8,61.6]},{"w":140,"o":30,"v":[13.5,14.3,15.1,20.2,21.4,22.7,27.9,29.7,31.5,36.5,38.9,41.3,45.9,49.0,52.1,55.9,59.7,63.6]},{"w":140,"o":40,"v":[13.7,14.5,15.3,20.5,21.8,23.1,28.4,30.3,32.1,37.3,39.8,42.2,46.9,50.1,53.3,57.2,61.2,65.1]},{"w":120,"o":0,"v":[10.8,11.5,12.1,16.0,17.0,18.0,22.0,23.4,24.8,28.6,30.5,32.3,35.7,38.1,40.5,43.3,46.2,49.1]},{"w":120,"o":10,"v":[11.2,11.9,12.5,16.6,17.6,18.6,22.8,24.2,25.7,29.6,31.5,33.4,37.0,39.4,41.9,44.8,47.8,50.9]},{"w":120,"o":20,"v":[11.6,12.2,12.9,17.1,18.2,19.3,23.5,25.0,26.5,30.6,32.6,34.6,38.2,40.7,43.3,46.3,49.4,52.6]},{"w":120,"o":30,"v":[11.9,12.6,13.3,17.7,18.8,19.9,24.2,25.8,27.3,31.5,33.6,35.7,39.4,42.0,44.7,47.8,51.0,54.3]},{"w":120,"o":40,"v":[12.1,12.8,13.5,18.0,19.1,20.2,24.7,26.3,27.9,32.2,34.3,36.4,40.3,43.0,45.7,48.9,52.2,55.6]},{"w":100,"o":0,"v":[9.4,10.0,10.5,13.8,14.6,15.5,18.7,19.8,21.0,24.0,25.5,27.1,29.7,31.6,33.6,35.7,38.0,40.4]},{"w":100,"o":10,"v":[9.8,10.3,10.9,14.3,15.1,16.0,19.3,20.5,21.7,24.8,26.4,28.0,30.7,32.7,34.7,36.9,39.4,41.8]},{"w":100,"o":20,"v":[10.1,10.7,11.2,14.7,15.6,16.5,20.0,21.2,22.5,25.7,27.3,29.0,31.7,33.8,35.9,38.2,40.7,43.2]},{"w":100,"o":30,"v":[10.4,11.0,11.6,15.2,16.1,17.0,20.6,21.9,23.2,26.5,28.2,29.9,32.7,34.9,37.0,39.4,42.0,44.6]},{"w":100,"o":40,"v":[10.5,11.1,11.7,15.4,16.4,17.3,20.9,22.3,23.6,27.0,28.7,30.5,33.4,35.6,37.8,40.2,42.9,45.6]}],"pw4060":[{"w":180,"o":0,"v":[14.9,15.8,16.7,22.4,23.9,25.4,31.3,33.4,35.5,41.2,44.0,46.8,52.0,55.6,59.2,null,null,null]},{"w":180,"o":10,"v":[15.4,16.4,17.3,23.2,24.7,26.3,32.3,34.5,36.7,42.6,45.5,48.5,53.8,57.6,61.3,null,null,null]},{"w":180,"o":20,"v":[15.9,16.9,17.9,24.0,25.6,27.1,33.4,35.7,37.9,44.0,47.1,50.1,55.6,59.5,63.4,null,null,null]},{"w":180,"o":30,"v":[16.4,17.4,18.4,24.7,26.4,28.0,34.5,36.8,39.1,45.5,48.6,51.7,57.4,61.5,65.5,null,null,null]},{"w":180,"o":40,"v":[16.7,17.7,18.8,25.2,26.9,28.6,35.3,37.7,40.1,46.5,49.8,53.0,58.9,63.0,67.2,null,null,null]},{"w":180,"o":50,"v":[16.9,18.0,19.0,25.7,27.4,29.1,35.9,38.4,40.8,47.5,50.8,54.1,60.2,64.5,68.7,null,null,null]},{"w":160,"o":0,"v":[13.4,14.3,15.1,20.2,21.5,22.8,28.1,30.0,31.8,36.9,39.4,41.9,46.5,49.8,53.0,56.8,60.8,64.8]},{"w":160,"o":10,"v":[13.9,14.8,15.6,20.9,22.3,23.6,29.1,31.0,32.9,38.2,40.8,43.4,48.2,51.5,54.9,58.9,63.0,67.1]},{"w":160,"o":20,"v":[14.4,15.2,16.1,21.6,23.0,24.4,30.0,32.0,34.0,39.5,42.2,44.9,49.8,53.3,56.7,60.9,65.2,69.4]},{"w":160,"o":30,"v":[14.8,15.7,16.6,22.3,23.7,25.2,31.0,33.1,35.1,40.8,43.5,46.3,51.4,55.0,58.6,62.8,67.3,71.7]},{"w":160,"o":40,"v":[15.0,16.0,16.9,22.7,24.2,25.7,31.7,33.8,35.9,41.7,44.6,47.4,52.7,56.4,60.1,64.5,69.0,73.6]},{"w":160,"o":50,"v":[15.2,16.2,17.1,23.1,24.6,26.1,32.2,34.4,36.6,42.5,45.5,48.4,53.8,57.6,61.4,65.9,70.7,75.4]},{"w":140,"o":0,"v":[12.0,12.8,13.5,18.0,19.1,20.3,24.9,26.5,28.1,32.6,34.7,36.9,40.9,43.7,46.5,49.9,53.3,56.8]},{"w":140,"o":10,"v":[12.4,13.2,13.9,18.6,19.8,21.0,25.7,27.4,29.1,33.7,36.0,38.2,42.4,45.3,48.2,51.6,55.2,58.8]},{"w":140,"o":20,"v":[12.8,13.6,14.4,19.2,20.4,21.7,26.6,28.3,30.1,34.8,37.2,39.5,43.8,46.8,49.8,53.4,57.1,60.8]},{"w":140,"o":30,"v":[13.2,14.0,14.8,19.8,21.1,22.3,27.4,29.2,31.0,35.9,38.4,40.8,45.2,48.3,51.4,55.1,58.9,62.8]},{"w":140,"o":40,"v":[13.4,14.3,15.1,20.2,21.5,22.8,28.0,29.9,31.7,36.7,39.2,41.7,46.3,49.5,52.7,56.5,60.5,64.4]},{"w":140,"o":50,"v":[13.6,14.4,15.3,20.5,21.8,23.1,28.5,30.4,32.3,37.4,40.0,42.6,47.2,50.5,53.8,57.7,61.8,65.9]},{"w":120,"o":0,"v":[10.6,11.2,11.9,15.7,16.7,17.7,21.6,23.0,24.4,28.1,29.9,31.8,35.1,37.5,39.9,42.6,45.5,48.4]},{"w":120,"o":10,"v":[11.0,11.6,12.3,16.2,17.3,18.3,22.3,23.8,25.2,29.0,31.0,32.9,36.3,38.8,41.3,44.1,47.1,50.2]},{"w":120,"o":20,"v":[11.3,12.0,12.7,16.8,17.8,18.9,23.1,24.6,26.1,30.0,32.0,34.0,37.5,40.1,42.7,45.6,48.7,51.8]},{"w":120,"o":30,"v":[11.6,12.4,13.1,17.3,18.4,19.5,23.8,25.3,26.9,31.0,33.0,35.1,38.7,41.4,44.0,47.0,50.3,53.5]},{"w":120,"o":40,"v":[11.8,12.5,13.3,17.6,18.7,19.9,24.3,25.9,27.4,31.6,33.8,35.9,39.6,42.4,45.1,48.2,51.5,54.9]},{"w":120,"o":50,"v":[11.9,12.7,13.4,17.8,19.0,20.1,24.6,26.3,27.9,32.2,34.4,36.6,40.4,43.2,46.0,49.2,52.6,56.1]},{"w":100,"o":0,"v":[9.2,9.7,10.3,13.4,14.3,15.1,18.2,19.4,20.6,23.5,25.0,26.6,29.1,31.0,33.0,35.0,37.4,39.7]},{"w":100,"o":10,"v":[9.5,10.0,10.6,13.9,14.7,15.6,18.9,20.1,21.3,24.3,25.9,27.5,30.1,32.1,34.1,36.2,38.7,41.1]},{"w":100,"o":20,"v":[9.8,10.4,10.9,14.3,15.2,16.1,19.5,20.7,22.0,25.1,26.7,28.4,31.1,33.2,35.3,37.4,40.0,42.5]},{"w":100,"o":30,"v":[10.1,10.7,11.3,14.8,15.7,16.6,20.1,21.4,22.7,25.9,27.6,29.3,32.1,34.2,36.4,38.6,41.3,43.9]},{"w":100,"o":40,"v":[10.2,10.8,11.4,15.0,16.0,16.9,20.5,21.8,23.1,26.4,28.2,29.9,32.8,35.0,37.2,39.5,42.2,44.9]},{"w":100,"o":50,"v":[10.3,10.9,11.6,15.2,16.2,17.1,20.8,22.1,23.5,26.8,28.6,30.4,33.4,35.7,37.9,40.3,43.1,45.8]}]},"adj":{"cf6":{"none":{"RTO MAX MAN":[5,10,15,20,25,30,35,40,45,50,55,60],"MAX MAN":[1,6.1,11.2,16.1,21,25.8,30.5,35.2,39.8,44.5,49.1,53.8],"MAX AUTO":[1.7,6.1,10.4,14.7,18.9,23.1,27.3,31.5,35.8,40,44.3,48.7],"AUTOBRAKE 4":[1.9,6,10.1,14.1,18.1,22,26,29.9,33.8,37.8,41.8,45.8],"AUTOBRAKE 3":[1.8,5.7,9.5,13.2,17,20.7,24.3,28,31.6,35.3,39,42.8],"AUTOBRAKE 2":[1.7,5.4,9,12.5,15.9,19.3,22.7,26.1,29.4,32.8,36.2,39.7],"AUTOBRAKE 1":[1.7,5,8.2,11.3,14.4,17.4,20.3,23.3,26.2,29.1,32.1,35]},"two":{"MAX MAN":[0,5,9.9,14.6,19.2,23.8,28.2,32.6,37,41.3,45.6,49.9],"MAX AUTO":[0.2,3.7,7.3,10.8,14.3,17.9,21.5,25.1,28.7,32.4,36.2,40],"AUTOBRAKE 4":[0,2.9,6,9,12.1,15.1,18.2,21.3,24.5,27.7,30.9,34.2],"AUTOBRAKE 3":[0,1.8,4.3,6.9,9.5,12.1,14.8,17.4,20.1,23.9,25.7,28.6],"AUTOBRAKE 2":[0,0.7,2.8,4.8,6.9,8.9,11,13.1,15.3,17.6,19.9,22.2],"AUTOBRAKE 1":[0,0.4,1.8,3.2,4.6,6,7.5,9,10.5,12.1,13.8,15.5]}},"pw4060":{"none":{"RTO MAX MAN":[5,10,15,20,25,30,35,40,45,50,55,60],"MAX MAN":[1.6,6.6,11.6,16.5,21.3,26.1,30.8,35.5,40.2,44.8,49.5,54.2],"MAX AUTO":[2.3,6.6,10.7,14.9,19.1,23.3,27.5,31.8,36,40.3,44.7,49],"AUTOBRAKE 4":[2.5,6.4,10.4,14.3,18.3,22.2,26.1,30.1,34,38,42,46.1],"AUTOBRAKE 3":[2.4,6.1,9.8,13.5,17.1,20.8,24.5,28.1,31.8,35.5,39.2,43],"AUTOBRAKE 2":[2.4,5.8,9.3,12.7,16,19.4,22.8,26.2,29.6,33,36.4,39.9],"AUTOBRAKE 1":[2.3,5.4,8.4,11.5,14.4,17.4,20.3,23.3,26.2,29.2,32.2,35.2]},"two":{"MAX MAN":[0.7,5.7,10.5,15.3,19.9,24.5,29,33.5,37.9,42.3,46.6,51],"MAX AUTO":[1,4.6,8.2,11.8,15.4,19,22.7,26.4,30.1,33.9,37.8,41.7],"AUTOBRAKE 4":[0.6,3.8,6.9,10,13.2,16.3,19.5,22.7,26,29.3,32.6,36],"AUTOBRAKE 3":[0,2.6,5.3,8,10.7,13.5,16.2,19,21.8,24.7,27.6,30.6],"AUTOBRAKE 2":[0,1.2,3.5,5.7,8,10.3,12.6,15,17.3,19.8,22.2,24.8],"AUTOBRAKE 1":[0,0.7,2.2,3.8,5.3,6.9,8.4,10,11.7,13.4,15.1,16.9]}}}};
    QRH.ref.rb211 = [{"w":120,"o":0,"v":[9.5,11.1,12.8,14.4,17.1,19.8,20.1,24.1,28.1,26.6,31.9,37.2,33.4,39.8,40.3,null,null,null]},{"w":120,"o":10,"v":[9.8,11.5,13.3,14.9,17.7,20.5,20.8,25.0,29.1,27.5,33.0,38.4,34.5,41.1,41.7,null,null,null]},{"w":120,"o":15,"v":[9.9,11.7,13.5,15.1,18.0,20.9,21.2,25.4,29.6,27.9,33.5,39.1,35.1,41.8,42.4,null,null,null]},{"w":120,"o":20,"v":[10.1,11.9,13.7,15.4,18.3,21.2,21.5,25.8,30.1,28.4,34.0,39.7,35.7,42.5,43.0,null,null,null]},{"w":120,"o":30,"v":[10.4,12.2,14.1,15.8,18.8,21.8,22.1,26.6,31.0,29.2,35.1,40.9,36.7,43.8,44.3,null,null,null]},{"w":120,"o":40,"v":[10.6,12.5,14.4,16.2,19.3,22.4,22.7,27.2,31.8,30.0,36.0,42.0,37.7,44.9,45.5,null,null,null]},{"w":110,"o":0,"v":[8.8,10.3,11.9,13.3,15.8,18.3,18.5,22.2,25.9,24.5,29.4,34.3,30.8,36.8,42.8,37.3,null,null]},{"w":110,"o":10,"v":[9.1,10.7,12.3,13.8,16.3,18.9,19.2,23.0,26.8,25.3,30.4,35.4,31.9,38.1,44.3,38.6,null,null]},{"w":110,"o":15,"v":[9.2,10.9,12.5,14.0,16.6,19.3,19.5,23.4,27.2,25.7,30.9,36.0,32.4,38.7,45.0,39.2,null,null]},{"w":110,"o":20,"v":[9.4,11.0,12.7,14.2,16.9,19.6,19.8,23.8,27.7,26.1,31.4,36.6,32.9,39.3,45.7,39.9,null,null]},{"w":110,"o":30,"v":[9.6,11.3,13.1,14.6,17.4,20.1,20.4,24.5,28.5,26.9,32.3,37.7,33.9,40.5,47.1,41.1,null,null]},{"w":110,"o":40,"v":[9.8,11.6,13.4,15.0,17.8,20.6,20.9,25.1,29.2,27.6,33.2,38.7,34.8,41.6,48.4,42.2,null,null]},{"w":100,"o":0,"v":[8.1,9.5,10.9,12.2,14.5,16.8,17.0,20.3,23.6,22.3,26.8,31.3,28.1,33.7,39.3,34.2,40.7,null]},{"w":100,"o":10,"v":[8.4,9.8,11.3,12.6,15.0,17.3,17.6,21.0,24.4,23.1,27.7,32.4,29.1,34.9,40.6,35.4,42.1,null]},{"w":100,"o":15,"v":[8.5,10.0,11.5,12.9,15.2,17.6,17.9,21.4,24.8,23.5,28.2,32.9,29.6,35.4,41.3,36.0,42.8,null]},{"w":100,"o":20,"v":[8.7,10.2,11.7,13.1,15.5,17.9,18.2,21.7,25.2,23.9,28.7,33.4,30.1,36.0,41.9,36.5,43.5,null]},{"w":100,"o":30,"v":[8.9,10.4,12.0,13.4,15.9,18.4,18.7,22.3,26.0,24.6,29.5,34.4,31.0,37.1,43.2,37.6,44.8,null]},{"w":100,"o":40,"v":[9.1,10.7,12.3,13.7,16.3,18.9,19.1,22.9,26.7,25.2,30.3,35.3,31.8,38.1,44.4,38.6,46.0,null]},{"w":90,"o":0,"v":[7.4,8.7,10.0,11.1,13.2,15.2,15.4,18.4,21.3,20.2,24.2,28.2,25.4,30.5,35.5,30.9,36.9,43.0]},{"w":90,"o":10,"v":[7.7,9.0,10.3,11.5,13.6,15.7,15.9,19.0,22.1,20.9,25.0,29.2,26.3,31.5,36.8,32.0,38.2,44.4]},{"w":90,"o":15,"v":[7.8,9.2,10.5,11.7,13.9,16.0,16.2,19.3,22.4,21.2,25.5,29.7,26.7,32.0,37.4,32.5,38.8,45.2]},{"w":90,"o":20,"v":[7.9,9.3,10.7,11.9,14.1,16.3,16.5,19.6,22.8,21.6,25.9,30.2,27.1,32.6,38.0,33.0,39.4,45.9]},{"w":90,"o":30,"v":[8.1,9.5,11.0,12.2,14.5,16.7,16.9,20.2,23.5,22.2,26.6,31.1,27.9,33.5,39.1,34.0,40.6,47.2]},{"w":90,"o":40,"v":[8.3,9.7,11.2,12.5,14.8,17.1,17.4,20.7,24.1,22.8,27.3,31.9,28.7,34.4,40.2,34.9,41.7,48.5]},{"w":80,"o":0,"v":[6.8,7.9,9.0,10.0,11.9,13.7,13.8,16.4,19.0,18.0,21.5,25.1,22.6,27.1,31.6,27.4,32.9,38.4]},{"w":80,"o":10,"v":[7.0,8.2,9.3,10.4,12.3,14.1,14.3,17.0,19.7,18.6,22.3,25.9,23.3,28.0,32.7,28.4,34.0,39.7]},{"w":80,"o":15,"v":[7.1,8.3,9.5,10.6,12.5,14.4,14.5,17.3,20.0,18.9,22.7,26.4,23.7,28.5,33.3,28.9,34.6,40.3]},{"w":80,"o":20,"v":[7.2,8.4,9.6,10.7,12.7,14.6,14.8,17.6,20.4,19.2,23.0,26.8,24.1,29.0,33.8,29.3,35.2,41.0]},{"w":80,"o":30,"v":[7.4,8.7,9.9,11.0,13.0,15.0,15.2,18.1,21.0,19.8,23.7,27.6,24.8,29.8,34.8,30.2,36.2,42.2]},{"w":80,"o":40,"v":[7.5,8.8,10.1,11.3,13.3,15.4,15.5,18.5,21.5,20.3,24.3,28.3,25.5,30.6,35.7,31.0,37.2,43.3]},{"w":70,"o":0,"v":[6.1,7.1,8.1,9.0,10.5,12.1,12.2,14.5,16.7,15.8,18.8,21.9,19.7,23.6,27.5,23.8,28.6,33.4]},{"w":70,"o":10,"v":[6.3,7.3,8.4,9.3,10.9,12.5,12.6,15.0,17.3,16.3,19.5,22.6,20.4,24.4,28.4,24.7,29.6,34.5]},{"w":70,"o":15,"v":[6.4,7.4,8.5,9.4,11.1,12.7,12.8,15.2,17.6,16.6,19.8,23.0,20.7,24.8,28.9,25.1,30.1,35.1]},{"w":70,"o":20,"v":[6.5,7.6,8.6,9.6,11.3,13.0,13.0,15.5,17.9,16.9,20.1,23.4,21.0,25.2,29.4,25.5,30.6,35.7]},{"w":70,"o":30,"v":[6.7,7.8,8.9,9.8,11.6,13.3,13.4,15.9,18.4,17.4,20.7,24.1,21.7,26.0,30.3,26.2,31.5,36.7]},{"w":70,"o":40,"v":[6.8,7.9,9.0,10.0,11.8,13.6,13.7,16.3,18.9,17.8,21.2,24.7,22.2,26.6,31.1,26.9,32.3,37.7]}];
    QRH.adj.rb211 = {
      none:{'RTO MAX MAN':[10,12,14,16,18,20,22,24,26,28,30],'MAX MAN':[8.6,10.5,12.4,14.3,16.2,18.1,20,22,23.9,25.8,27.7],'MAX AUTO':[8.5,10.3,12.1,13.9,15.7,17.5,19.3,21.1,22.9,24.7,26.6],'AUTOBRAKE 4':[8.4,10.2,11.9,13.6,15.3,17,18.7,20.4,22.1,23.8,25.6],'AUTOBRAKE 3':[8.3,9.9,11.5,13.1,14.7,16.3,17.9,19.5,21.1,22.7,24.3],'AUTOBRAKE 2':[8.1,9.6,11.1,12.6,14.1,15.5,17,18.5,19.9,21.4,22.8],'AUTOBRAKE 1':[7.9,9.3,10.7,12,13.3,14.6,15.9,17.2,18.5,19.8,21.1]},
      two:{'RTO MAX MAN':[10,12,14,16,18,20,22,24,26,28,30],'MAX MAN':[7.6,9.2,10.9,12.6,14.4,16.1,17.9,19.7,21.4,23.2,24.8],'MAX AUTO':[5.8,7.2,8.6,10,11.5,12.9,14.4,15.9,17.3,18.8,20.3],'AUTOBRAKE 4':[4.5,5.7,6.8,8,9.1,10.3,11.5,12.7,14,15.2,16.5],'AUTOBRAKE 3':[3.3,4.2,5.1,5.9,6.9,7.8,8.7,9.7,10.7,11.7,12.7],'AUTOBRAKE 2':[2.3,2.9,3.5,4.1,4.8,5.5,6.2,6.9,7.6,8.3,9],'AUTOBRAKE 1':[1.7,2.1,2.4,2.8,3.2,3.6,4,4.5,4.9,5.4,5.9]}
    };
    const energyAxis = [5,10,15,20,25,30,35,40,45,50,55,60];
    const rbEnergyAxis=[10,12,14,16,18,20,22,24,26,28,30];
    const normalAdvice = '<p>По таблице Cooling Time специальная процедура не требуется.</p>';
    function lerp(a,b,t){return a+(b-a)*t;}
    function bracket(axis,x){ if(x<axis[0]||x>axis[axis.length-1]) return null; for(let i=0;i<axis.length-1;i++) if(x>=axis[i]&&x<=axis[i+1]) return [i,(x-axis[i])/(axis[i+1]-axis[i])]; return [axis.length-1,0]; }
    function refAt(engine,w,o,alt,speed){
      if(engine==='rb211'){
        const ws=[70,80,90,100,110,120], os=[0,10,15,20,30,40], as=[0,5,10], ss=[80,100,120,140,160,180];
        const bw=bracket(ws,w),bo=bracket(os,o),ba=bracket(as,alt),bs=bracket(ss,speed);
        if(!bw||!bo||!ba||!bs)return null;
        const rows=QRH.ref.rb211;
        function cell(W,O,A,S){const r=rows.find(x=>x.w===W&&x.o===O);if(!r)return null;const v=r.v[S*3+A];return v===null||v===undefined?null:v;}
        let total=0;
        for(let iw=0;iw<2;iw++)for(let io=0;io<2;io++)for(let ia=0;ia<2;ia++)for(let is=0;is<2;is++){
          const wi=Math.min(bw[0]+iw,ws.length-1),oi=Math.min(bo[0]+io,os.length-1),ai=Math.min(ba[0]+ia,as.length-1),si=Math.min(bs[0]+is,ss.length-1);
          const wt=(iw?bw[1]:1-bw[1])*(io?bo[1]:1-bo[1])*(ia?ba[1]:1-ba[1])*(is?bs[1]:1-bs[1]);if(wt===0)continue;
          const val=cell(ws[wi],os[oi],ai,si);if(val===null)return null; total+=val*wt;
        } return total;
      }
      const ws=[100,120,140,160,180], os=engine==='cf6'?[0,10,20,30,40]:[0,10,20,30,40,50], as=[0,2,4], ss=[80,100,120,140,160,180];
      const bw=bracket(ws,w), bo=bracket(os,o), ba=bracket(as,alt), bs=bracket(ss,speed);
      if(!bw||!bo||!ba||!bs) return null;
      const rows=QRH.ref[engine];
      function cell(W,O,A,S){const r=rows.find(x=>x.w===W&&x.o===O); if(!r)return null; const v=r.v[S*3+A]; return v===null||v===undefined?null:v;}
      const corners=[];
      for(let iw=0;iw<2;iw++)for(let io=0;io<2;io++)for(let ia=0;ia<2;ia++)for(let is=0;is<2;is++){
        const wi=Math.min(bw[0]+iw,ws.length-1), oi=Math.min(bo[0]+io,os.length-1), ai=Math.min(ba[0]+ia,as.length-1), si=Math.min(bs[0]+is,ss.length-1);
        const weight=(iw?bw[1]:1-bw[1])*(io?bo[1]:1-bo[1])*(ia?ba[1]:1-ba[1])*(is?bs[1]:1-bs[1]); if(weight===0)continue;
        const val=cell(ws[wi],os[oi],ai,si); if(val===null)return null; corners.push({val,weight});
      }
      return corners.reduce((s,c)=>s+c.val*c.weight,0);
    }
    function adjusted(engine,reverse,mode,ref){
      const row=QRH.adj[engine][reverse][mode]; if(!row)return null;
      const axis=engine==='rb211'?rbEnergyAxis:energyAxis;
      const b=bracket(axis,ref); if(!b)return null;
      return lerp(row[b[0]],row[Math.min(b[0]+1,row.length-1)],b[1]);
    }
    function clearResult(){ $('brakeResult').className='brake-result'; }
    function showOutOfRange(){
      const card=$('brakeResult');
      card.className='brake-result visible zone-caution';
      $('brakeResultZone').textContent='OUT OF QRH TABLE RANGE';
      $('brakeCalcDetails').textContent='';
      $('brakeResultAdvice').textContent='';
    }
    function updateBrakeRequiredHighlights(){
      const scenario=$('brakeScenario').value, method=$('brakeSpeedMethod').value;
      const required=['brakeLandingWeight','brakeSpeed','brakeMode'];
      if(method==='kias') required.push('brakeOat','brakeAltitude','brakeRunway','brakeWindDir','brakeWindSpeed');
      required.forEach(id=>{
        const el=$(id); if(!el)return;
        el.closest('.brake-field').classList.toggle('needs-input',!el.value.trim());
      });
    }
    function updateSpeedMethod(){
      const gs=$('brakeSpeedMethod').value==='gs';
      const is757=$('brakeAircraft').value==='rb211';
      $('brakeTitle').textContent='RECOMMENDED BRAKE COOLING SCHEDULE';
      $('brakeLandingWeight').min=is757?'70':'100'; $('brakeLandingWeight').max=is757?'120':'180'; $('brakeLandingWeight').placeholder=is757?'70–120':'100–180';
      $('brakeLandingWeight').closest('.brake-field').querySelector('label').textContent=is757?'AIRCRAFT WEIGHT (1000 kg) — 70–120':'AIRCRAFT WEIGHT (1000 kg) — 100–180';
      // The visible method selector is removed; use the red toggle to switch G/S and KIAS.
      $('brakeSpeedMethodToggle').textContent=gs?'SWITCH TO KIAS':'SWITCH TO G/S';
      $('brakeSpeedMethodToggle').setAttribute('aria-label',gs?'Switch to KIAS':'Switch to G/S');
      ['brakeRunwayField','brakeWindDirField','brakeWindSpeedField'].forEach(id=>$(id).style.display=gs?'none':'flex');
      // G/S QRH note: OAT and pressure altitude corrections are not applicable; hide these inputs.
      $('brakeOatField').style.display=gs?'none':'flex';
      $('brakeAltitudeField').style.display=gs?'none':'flex';
      $('brakeOat').disabled=gs; $('brakeAltitude').disabled=gs;
      $('brakeSpeedLabel').textContent=gs?'BRAKES-ON SPEED (G/S kt)':'BRAKES-ON SPEED (KIAS)';
      $('brakeSpeedLabel').classList.toggle('gs-active',gs);
      $('brakeSpeed').placeholder=gs?'введи G/S':'введи KIAS';
      calculate();
    }
    function calculate(){
      updateBrakeRequiredHighlights();
      const scenario=$('brakeScenario').value, engine=$('brakeAircraft').value, reverse=$('brakeReverse').value;
      const method=$('brakeSpeedMethod').value;
      // 757 QRH G/S note: ignore wind and enter the table using Sea Level and 15°C. 767 G/S follows its own QRH note.
      const w=Number($('brakeLandingWeight').value), oat=method==='gs'?(engine==='rb211'?15:0):Number($('brakeOat').value), alt=method==='gs'?0:Number($('brakeAltitude').value)/1000;
      let speed=Number($('brakeSpeed').value);
      let windDetail='';
      const mode=$('brakeMode').value;
      const fields=[$('brakeLandingWeight').value,$('brakeSpeed').value,mode];
      if(method==='kias') fields.push($('brakeOat').value,$('brakeAltitude').value,$('brakeRunway').value,$('brakeWindDir').value,$('brakeWindSpeed').value);
      if(fields.some(v=>v==='')||!Number.isFinite(w+oat+alt+speed)){clearResult();return;}
      if(method==='kias'){
        const rwy=Number($('brakeRunway').value), dir=Number($('brakeWindDir').value), ws=Number($('brakeWindSpeed').value);
        if(!Number.isFinite(rwy+dir+ws)||rwy<0||rwy>360||dir<0||dir>360||ws<0){clearResult();return;}
        const along=ws*Math.cos((dir-rwy)*Math.PI/180); // positive = headwind component
        const component=Math.abs(along);
        if(along>=0){
          speed -= 0.5*component;
          windDetail=`<div>Встречная составляющая ветра: <b>${component.toFixed(1)} kt</b></div><div>Поправка к скорости: <b>−${(0.5*component).toFixed(1)} kt</b></div>`;
        } else {
          speed += 1.5*component;
          windDetail=`<div>Попутная составляющая ветра: <b>${component.toFixed(1)} kt</b></div><div>Поправка к скорости: <b>+${(1.5*component).toFixed(1)} kt</b></div>`;
        }
      }
      if(scenario==='rto'&&(reverse!=='none'||mode!=='RTO MAX MAN')){clearResult();return;}
      if(scenario==='landing'&&mode==='RTO MAX MAN'){clearResult();return;}
      const ref=refAt(engine,w,oat,alt,speed);
      if(ref===null){showOutOfRange();return;}
      const added=adjusted(engine,reverse,mode,ref);
      // If the reference value has no matching adjusted-energy table entry,
      // keep the result panel visible and report the QRH range boundary.
      if(added===null){showOutOfRange();return;}
      let zone=engine==='rb211'?(added>=28?'melt':added>=18?'caution':'normal'):(added>=43?'melt':added>34?'caution':'normal');
      const energyLabel=scenario==='rto'?'BRAKE ENERGY PER BRAKE':'ADJUSTED BRAKE ENERGY PER BRAKE';
      const rbCooling=engine==='rb211'?(added<=8?'INFLIGHT GEAR DOWN: NO SPECIAL PROCEDURE':added<=9?'INFLIGHT GEAR DOWN: 1 min':added<=10?'INFLIGHT GEAR DOWN: 2 min':added<=12?'INFLIGHT GEAR DOWN: 4 min':added<=14?'INFLIGHT GEAR DOWN: 5 min':added<=16?'INFLIGHT GEAR DOWN: 7 min':added<18?'INFLIGHT GEAR DOWN: 7 min':added<28?'CAUTION ZONE — gear down cooling schedule not specified in table':'FUSE PLUG MELT ZONE — gear down cooling schedule not specified in table') : '';
      const details = `${windDetail}<div>Скорость, принятая для расчёта: <b>${speed.toFixed(1)} kt</b>${method==='gs'?' (G/S)':' (KIAS)'}</div><div>${energyLabel}: <b>${added.toFixed(1)}</b></div>${rbCooling?`<div>757 QRH COOLING: <b>${rbCooling}</b></div>`:''}`;
      window.showBrakeResult(zone,details);
    }
    function updateMode(){
      const scenario=$('brakeScenario').value, rev=$('brakeReverse').value, sel=$('brakeMode');
      const modes=scenario==='rto'?['RTO MAX MAN']:['MAX MAN','MAX AUTO','AUTOBRAKE 1','AUTOBRAKE 2','AUTOBRAKE 3','AUTOBRAKE 4'];
      const old=sel.value;
      sel.innerHTML=modes.map(x=>`<option value="${x}">${x}</option>`).join('');
      if(scenario==='rto') sel.value='RTO MAX MAN';
      else sel.value=modes.includes(old)&&old!=='RTO MAX MAN'?old:'MAX MAN';
      const reverseField=$('brakeReverseField');
      if(scenario==='rto') $('brakeReverse').value='none';
      reverseField.style.display=scenario==='rto'?'none':'block';
      [...$('brakeReverse').options].find(o=>o.value==='two').disabled=false;
      calculate();
    }
    const brakeInputIds=['brakeAircraft','brakeScenario','brakeLandingWeight','brakeOat','brakeAltitude','brakeSpeed','brakeRunway','brakeWindDir','brakeWindSpeed','brakeMode','brakeReverse'];
    brakeInputIds.forEach(id=>{
      const el=$(id);
      const refresh=()=>{if(id==='brakeScenario'||id==='brakeReverse')updateMode();else calculate();};
      // iOS number fields/selects can commit their final value on change rather than input.
      el.addEventListener('input',refresh);
      el.addEventListener('change',refresh);
      el.addEventListener('blur',refresh);
    });
    $('brakeSpeedMethodToggle').addEventListener('click',()=>{
      $('brakeSpeedMethod').value=$('brakeSpeedMethod').value==='gs'?'kias':'gs';
      updateSpeedMethod();
    });
    $('brakeAircraft').addEventListener('change',()=>{updateSpeedMethod();});
    $('brakeScenario').addEventListener('change',updateMode); $('brakeReverse').addEventListener('change',updateMode);
    $('brakeScenario').value='rto';
    updateSpeedMethod();
    updateMode();

    $('brakeReset').addEventListener('click', () => {
      ['brakeLandingWeight','brakeOat','brakeAltitude','brakeSpeed','brakeRunway','brakeWindDir','brakeWindSpeed'].forEach(id => $(id).value = '');
      $('brakeSpeedMethod').value='gs'; updateSpeedMethod();
      $('brakeAircraft').selectedIndex = 0;
      $('brakeScenario').value = 'rto';
      $('brakeMode').value = 'RTO MAX MAN';
      updateMode();
      $('brakeReverse').value = 'none';
      $('brakeResult').className = 'brake-result';
      $('brakeResultAdvice').textContent = '';
      $('brakeCalcDetails').textContent = '';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
  