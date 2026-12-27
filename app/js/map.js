/* AVIA CALCULATOR — MAP. City-level presence only; precise device coordinates are never sent to Supabase. */
(() => {
  'use strict';

  const CONFIG = () => window.AVIA_MAP_CONFIG || {};
  const SUPABASE_URL = 'https://qxzykonveadahlwldppp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_aVHG_Oo2ZdaUDwFfO0Fs4A_NmblzQqD';
  const LOGIN_URL = `${SUPABASE_URL}/functions/v1/pilot-login`;
  const CONSENT_KEY = 'avia_map_city_consent_v2';
  const PROFILE_KEY = 'avia_pilot_profile_v1';
  const TTL_MS = 30 * 60 * 1000;
  const HEARTBEAT_MS = 60 * 1000;
  const GEO_CACHE_MS = 6 * 60 * 60 * 1000;
  const $ = id => document.getElementById(id);

  const ui = {
    root: $('main-map'), gate: $('mapGate'), gateMessage: $('mapGateMessage'),
    gateError: $('mapGateError'), allow: $('mapAllowButton'), content: $('mapContent'),
    feedback: $('mapFeedback'), count: $('mapPilotCount'), status: $('mapStatus'),
    map: $('pilotWorldMap'), cityPanel: $('mapCityPanel'), cityTitle: $('mapCityTitle'),
    cityPilots: $('mapCityPilots'), cityClose: $('mapCityClose'), optOut: $('mapOptOutButton')
  };
  if (!ui.root) return;

  let supabaseClient = null;
  let supabasePromise = null;
  let maplibre = null;
  let map = null;
  let mapReadyPromise = null;
  let markers = [];
  let currentUserId = null;
  let profile = null;
  let permissionStatus = null;
  let watchId = null;
  let heartbeatTimer = null;
  let active = false;
  let mapVisible = false;
  let lastGridKey = null;
  let lastGeocodeAt = 0;
  const geocodeCache = new Map();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function setStatus(message) { if (ui.status) ui.status.textContent = message || ''; }
  function setGateError(message) {
    if (!ui.gateError) return;
    ui.gateError.textContent = message || '';
    ui.gateError.hidden = !message;
  }
  function returnToFirstLaunchLogin() {
    // There is one pilot login flow: the first-launch screen at the application root.
    // MAP must never show a second registration/login form.
    window.location.replace(new URL('../index.html', window.location.href).href);
  }
  function showGate(message = 'Для доступа к карте необходимо разрешить передачу вашей геопозиции.') {
    ui.gate.hidden = false; ui.content.hidden = true;
    ui.gateMessage.textContent = message; setGateError(''); mapVisible = false;
  }
  function showMap() {
    ui.gate.hidden = true; ui.content.hidden = false;
    ui.map?.removeAttribute('aria-hidden');
    mapVisible = true; setGateError('');
  }

  async function getSupabase() {
    if (supabaseClient) return supabaseClient;
    if (!supabasePromise) {
      supabasePromise = (async () => {
        let mod;
        try { mod = await import('https://esm.sh/@supabase/supabase-js@2'); }
        catch (firstError) { mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'); }
        const cfg = CONFIG();
        const url = cfg.supabaseUrl || SUPABASE_URL;
        const key = cfg.supabasePublishableKey || SUPABASE_KEY;
        supabaseClient = mod.createClient(url, key, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
        return supabaseClient;
      })();
    }
    try { return await supabasePromise; }
    catch (error) { supabasePromise = null; throw error; }
  }

  function readProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); }
    catch (_) { return null; }
  }
  function writeProfile(value) {
    profile = value;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(value));
  }
  async function ensureSession() {
    const client = await getSupabase();
    let { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const result = await client.auth.signInAnonymously();
      if (result.error) throw result.error;
      data = { session: result.data.session };
    }
    currentUserId = data.session.user.id;
    return { client, session: data.session };
  }


  function ensureProfileForSession(session) {
    const stored = readProfile();
    if (!stored || stored.auth_user_id !== session.user.id || !stored.display_name) {
      profile = null;
      localStorage.removeItem(PROFILE_KEY);
      return false;
    }
    profile = stored;
    currentUserId = session.user.id;
    return true;
  }

  function stopTracking() {
    if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = null;
    active = false;
  }

  async function deleteOwnPresence() {
    try {
      const client = await getSupabase();
      if (currentUserId) await client.from('pilot_city_presence').delete().eq('user_id', currentUserId);
    } catch (error) { console.warn('MAP: не удалось удалить присутствие пилота:', error); }
  }

  async function revokeParticipation(message) {
    stopTracking();
    localStorage.removeItem(CONSENT_KEY);
    await deleteOwnPresence();
    if (document.getElementById('main-map')?.classList.contains('active')) showGate(message || 'Передача геопозиции отключена. Для доступа к карте разрешите её снова.');
  }

  async function checkPermission() {
    if (!navigator.geolocation) throw new Error('Этот браузер не поддерживает геолокацию.');
    if (!navigator.permissions?.query) return 'unknown';
    try {
      permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
      permissionStatus.onchange = () => {
        if (permissionStatus.state === 'denied') {
          revokeParticipation('Геопозиция отключена в настройках браузера. Для доступа к карте разрешите её снова.');
        }
      };
      return permissionStatus.state;
    } catch (_) { return 'unknown'; }
  }

  function roundLocation(position) {
    const lat = Math.round(position.coords.latitude * 10) / 10;
    const lon = Math.round(position.coords.longitude * 10) / 10;
    return { lat, lon, key: `${lat.toFixed(1)},${lon.toFixed(1)}` };
  }

  function pickCity(address) {
    return address.city || address.town || address.municipality || address.village || address.hamlet || address.county || null;
  }

  async function resolveCity(position) {
    const rounded = roundLocation(position);
    const cached = geocodeCache.get(rounded.key);
    if (cached && Date.now() - cached.at < GEO_CACHE_MS) return { ...cached.place, gridKey: rounded.key };
    const wait = Math.max(0, 1100 - (Date.now() - lastGeocodeAt));
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    lastGeocodeAt = Date.now();
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.search = new URLSearchParams({
      format: 'jsonv2', lat: String(rounded.lat), lon: String(rounded.lon),
      zoom: '10', addressdetails: '1', 'accept-language': 'ru'
    }).toString();
    const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Не удалось определить город. Попробуйте ещё раз.');
    const data = await response.json();
    const city = pickCity(data.address || {});
    const country = data.address?.country || '';
    const cityLat = Number(data.lat);
    const cityLng = Number(data.lon);
    if (!city || !Number.isFinite(cityLat) || !Number.isFinite(cityLng)) {
      throw new Error('Не удалось определить город по вашей геопозиции.');
    }
    const place = { city, country, city_lat: cityLat, city_lng: cityLng };
    geocodeCache.set(rounded.key, { place, at: Date.now() });
    return { ...place, gridKey: rounded.key };
  }

  async function publishCity(position) {
    if (!active && !localStorage.getItem(CONSENT_KEY)) return;
    const place = await resolveCity(position);
    const { client } = await ensureSession();
    if (!profile || profile.auth_user_id !== currentUserId) throw new Error('Профиль пилота не подтверждён. Откройте MAP и войдите снова.');
    const { error } = await client.from('pilot_city_presence').upsert({
      user_id: currentUserId,
      display_name: String(profile.display_name).slice(0, 60),
      city: place.city,
      country: place.country,
      city_lat: place.city_lat,
      city_lng: place.city_lng,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (error) throw error;
    lastGridKey = place.gridKey;
    setStatus(`Ваш город: ${place.city}.`);
    if (mapVisible) await refreshPilots();
  }

  function getCurrentPosition() {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false, maximumAge: 0, timeout: 20000
      });
    });
  }

  function startTracking() {
    if (active) return;
    active = true;
    if (navigator.geolocation?.watchPosition) {
      watchId = navigator.geolocation.watchPosition(position => {
        const grid = roundLocation(position).key;
        if (grid !== lastGridKey) {
          publishCity(position).catch(error => setStatus(error.message || 'Не удалось обновить город.'));
        }
      }, error => {
        if (error.code === 1) revokeParticipation('Геопозиция отключена. Доступ к карте закрыт.');
      }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 });
    }
    heartbeatTimer = setInterval(async () => {
      try {
        const client = await getSupabase();
        const { error } = await client.from('pilot_city_presence')
          .update({ updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
        if (error) throw error;
        if (mapVisible) await refreshPilots();
      } catch (error) { setStatus(error.message || 'Не удалось обновить список пилотов.'); }
    }, HEARTBEAT_MS);
  }

  async function loadMapLibre() {
    if (maplibre) return maplibre;
    const cssUrls = [
      'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.css',
      'https://cdn.jsdelivr.net/npm/maplibre-gl@6.22.0/dist/maplibre-gl.css'
    ];
    let cssLoaded = Array.from(document.styleSheets).some(sheet => sheet.href?.includes('maplibre-gl'));
    if (!cssLoaded) {
      for (const href of cssUrls) {
        try {
          await new Promise((resolve, reject) => {
            const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href;
            link.onload = resolve; link.onerror = reject; document.head.appendChild(link);
          });
          cssLoaded = true; break;
        } catch (_) {}
      }
    }
    if (!cssLoaded) throw new Error('Не удалось загрузить стили карты. Проверьте интернет-соединение.');
    const moduleUrls = [
      'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs',
      'https://cdn.jsdelivr.net/npm/maplibre-gl@6.22.0/dist/maplibre-gl.mjs'
    ];
    let lastError;
    for (const url of moduleUrls) {
      try { maplibre = await import(url); break; }
      catch (error) { lastError = error; }
    }
    if (!maplibre?.Map) throw new Error(`Не удалось загрузить библиотеку карты: ${lastError?.message || 'проверьте доступ к CDN'}`);
    return maplibre;
  }

  function applyRussianLabels() {
    if (!map?.getStyle()) return;
    const ruName = ['coalesce', ['get', 'name:ru'], ['get', 'name']];
    for (const layer of map.getStyle().layers || []) {
      if (layer.type !== 'symbol' || !layer.layout?.['text-field']) continue;
      const textField = JSON.stringify(layer.layout['text-field']);
      // Change only name-based labels; preserve road numbers and other non-name symbols.
      if (!textField.includes('name')) continue;
      try { map.setLayoutProperty(layer.id, 'text-field', ruName); } catch (_) {}
    }
  }

  async function ensureMap() {
    const lib = await loadMapLibre();
    if (!map) {
      map = new lib.Map({
        container: 'pilotWorldMap', style: 'https://tiles.openfreemap.org/styles/dark',
        center: [25, 30], zoom: 2, minZoom: 1.5, maxZoom: 5,
        attributionControl: true, renderWorldCopies: true
      });
      map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      map.on('style.load', applyRussianLabels);
      map.on('error', event => {
        if (!map?.isStyleLoaded?.()) {
          ui.feedback.hidden = false;
          ui.feedback.textContent = `Не удалось загрузить подложку карты: ${event?.error?.message || 'ошибка сети'}`;
        }
      });
      mapReadyPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Карта не ответила. Проверьте доступ к tiles.openfreemap.org.')), 25000);
        map.once('load', () => { clearTimeout(timer); applyRussianLabels(); resolve(); });
      });
    }
    try {
      if (mapReadyPromise) await mapReadyPromise;
    } catch (error) {
      try { map?.remove(); } catch (_) {}
      map = null;
      mapReadyPromise = null;
      throw error;
    }
    setTimeout(() => map?.resize(), 180);
  }

  async function refreshPilots() {
    const client = await getSupabase();
    const cutoff = new Date(Date.now() - TTL_MS).toISOString();
    const { data, error } = await client.from('pilot_city_presence')
      .select('user_id,display_name,city,country,city_lat,city_lng,updated_at')
      .gte('updated_at', cutoff).order('city', { ascending: true });
    if (error) throw error;
    renderCities(data || []);
  }

  function renderCities(rows) {
    markers.forEach(marker => marker.remove());
    markers = [];
    const groups = new Map();
    rows.forEach(row => {
      const key = `${row.city}|${row.country}`;
      if (!groups.has(key)) groups.set(key, {
        city: row.city, country: row.country, lat: Number(row.city_lat),
        lng: Number(row.city_lng), pilots: []
      });
      groups.get(key).pilots.push(row);
    });
    for (const city of groups.values()) {
      if (!Number.isFinite(city.lat) || !Number.isFinite(city.lng)) continue;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'map-city-marker';
      button.title = `Показать пилотов: ${city.city}`;
      button.setAttribute('aria-label', `Показать пилотов в городе ${city.city}, ${city.country}. ${city.pilots.length}`);
      button.innerHTML = `<span class="map-city-dot"></span><span class="map-city-label">${esc(city.city)}<sup class="map-city-count">${city.pilots.length}</sup></span>`;
      button.addEventListener('click', event => { event.stopPropagation(); showCity(city); });
      markers.push(new maplibre.Marker({ element: button, anchor: 'left' }).setLngLat([city.lng, city.lat]).addTo(map));
    }
    ui.count.textContent = `${groups.size} городов · ${rows.length} пилотов`;
    setStatus(rows.length ? 'Нажмите на город или его метку, чтобы увидеть пилотов.' : 'Пока нет пилотов с разрешённой геопозицией.');
  }

  function showCity(city) {
    ui.cityTitle.innerHTML = `<span class="map-city-heading">${esc(city.city)}${city.country ? `, ${esc(city.country)}` : ''}<sup class="map-city-count">${city.pilots.length}</sup></span>`;
    ui.cityPilots.innerHTML = city.pilots
      .map(pilot => `<div class="map-city-person">${esc(pilot.display_name || 'Пилот')}</div>`).join('');
    ui.cityPanel.hidden = false;
    ui.cityPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function openMapAfterLocation(position) {
    try {
      showMap();
      ui.feedback.hidden = false; ui.feedback.textContent = 'Загружаем карту…';
      await ensureMap();
      await publishCity(position);
      startTracking();
      ui.feedback.hidden = true;
      setTimeout(() => map?.resize(), 200);
    } catch (error) {
      showGate('Для доступа к карте необходимо разрешить передачу вашей геопозиции.');
      setGateError(error?.message || 'Не удалось открыть карту. Попробуйте ещё раз.');
    }
  }

  async function allowLocation() {
    ui.allow.disabled = true; ui.allow.textContent = 'Получаем геопозицию…';
    setGateError('');
    try {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false, maximumAge: 0, timeout: 20000
        });
      }).then(async position => {
        localStorage.setItem(CONSENT_KEY, 'yes');
        await openMapAfterLocation(position);
      });
    } catch (error) {
      const message = error?.code === 1
        ? 'Разрешение на геопозицию отклонено. Включите его в настройках браузера, чтобы открыть MAP.'
        : (error?.message || 'Не удалось получить геопозицию. Попробуйте ещё раз.');
      setGateError(message);
      await deleteOwnPresence();
    } finally {
      ui.allow.disabled = false; ui.allow.textContent = 'Разрешить геопозицию';
    }
  }

  async function openMapTab(button) {
    if (typeof window.switchMainTab === 'function') window.switchMainTab('main-map', button);
    else {
      document.querySelectorAll('.main-tab-content').forEach(el => el.classList.toggle('active', el.id === 'main-map'));
      document.querySelectorAll('.main-tab-btn').forEach(el => el.classList.toggle('active', el === button));
    }
    try {
      const { session } = await ensureSession();
      if (!ensureProfileForSession(session)) { returnToFirstLaunchLogin(); return; }
      const consent = localStorage.getItem(CONSENT_KEY) === 'yes';
      if (!consent) { showGate(); return; }
      const permission = await checkPermission();
      if (permission === 'denied') {
        stopTracking(); localStorage.removeItem(CONSENT_KEY); await deleteOwnPresence();
        showGate('Геопозиция отключена в настройках браузера. Для доступа к карте разрешите её снова.');
        return;
      }
      if (permission === 'prompt') { showGate(); return; }
      const position = await getCurrentPosition();
      await openMapAfterLocation(position);
    } catch (error) {
      if (error?.code === 1) {
        stopTracking(); localStorage.removeItem(CONSENT_KEY); await deleteOwnPresence();
        showGate('Геопозиция отключена. Для доступа к карте разрешите её снова в настройках браузера.');
      } else if (error?.code === 2 || error?.code === 3) {
        showGate(); setGateError('Не удалось определить геопозицию. Проверьте сигнал GPS и попробуйте ещё раз.');
      } else {
        showGate('Не удалось проверить доступ к карте.');
        setGateError(error?.message || 'Проверьте подключение и повторите попытку.');
      }
    }
  }

  async function refreshOnApplicationStart() {
    try {
      if (localStorage.getItem(CONSENT_KEY) !== 'yes') return;
      const stored = readProfile();
      if (!stored?.auth_user_id || !stored?.display_name) return;
      const { session } = await ensureSession();
      if (!ensureProfileForSession(session)) return;
      const permission = await checkPermission();
      if (permission === 'denied') {
        stopTracking(); localStorage.removeItem(CONSENT_KEY); await deleteOwnPresence();
        if (document.getElementById('main-map')?.classList.contains('active')) showGate('Геопозиция отключена. Для доступа к карте разрешите её снова.');
        return;
      }
      if (permission !== 'granted') {
        stopTracking(); localStorage.removeItem(CONSENT_KEY); await deleteOwnPresence();
        if (document.getElementById('main-map')?.classList.contains('active')) showGate('Для доступа к карте необходимо снова разрешить передачу вашей геопозиции.');
        return;
      }
      const position = await getCurrentPosition();
      await publishCity(position);
      startTracking();
    } catch (error) {
      if (error?.code === 1) {
        localStorage.removeItem(CONSENT_KEY); stopTracking(); await deleteOwnPresence();
        if (document.getElementById('main-map')?.classList.contains('active')) showGate('Геопозиция отключена. Для доступа к карте разрешите её снова.');
      }
      console.warn('MAP startup location refresh:', error?.message || error);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      // Do not continue GPS watches or heartbeat updates while the app is in the background.
      stopTracking();
      return;
    }
    refreshOnApplicationStart();
  });

  document.querySelectorAll('.main-tab-btn:not(#btnMainMap)').forEach(button => {
    button.addEventListener('click', () => { mapVisible = false; });
  });

  ui.allow.addEventListener('click', allowLocation);
  ui.cityClose.addEventListener('click', () => { ui.cityPanel.hidden = true; });
  ui.optOut.addEventListener('click', () => revokeParticipation('Участие отключено. Для просмотра карты снова разрешите передачу геопозиции.'));
  window.openMapTab = openMapTab;

  // Once a pilot has opted in, their city is refreshed at each application launch,
  // regardless of which calculator tab is initially opened. No background tracking after closing the app.
  refreshOnApplicationStart();
})();
