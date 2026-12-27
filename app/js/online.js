/* AVIA CALCULATOR — global pilot online presence.
   A pilot is online while this app has a valid foreground session and refreshes its heartbeat.
   One row per Supabase Auth user. Stale rows are ignored after 3 minutes. */
(() => {
  'use strict';

  const SUPABASE_URL = 'https://qxzykonveadahlwldppp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_aVHG_Oo2ZdaUDwFfO0Fs4A_NmblzQqD';
  const PROFILE_KEY = 'avia_pilot_profile_v1';
  const TABLE = 'pilot_app_presence';
  const ONLINE_WINDOW_MS = 3 * 60 * 1000;
  const HEARTBEAT_MS = 60 * 1000;
  const REFRESH_MS = 30 * 1000;
  const $ = id => document.getElementById(id);

  const ui = {
    root: $('onlinePresence'), toggle: $('onlinePresenceToggle'), panel: $('onlinePresencePanel'),
    count: $('onlinePresenceCount'), names: $('onlinePresenceNames'), updated: $('onlinePresenceUpdated'),
    error: $('onlinePresenceError'), indicator: document.querySelector('.online-presence-indicator')
  };
  if (!ui.root || !ui.toggle || !ui.count || !ui.names) return;

  let client = null;
  let userId = null;
  let profile = null;
  let initialized = false;
  let heartbeatTimer = null;
  let refreshTimer = null;
  let busy = false;
  let lastRows = [];

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[ch]));

  function setError(message) {
    if (!ui.error) return;
    ui.error.textContent = message || '';
    ui.error.hidden = !message;
  }

  function formatUpdated() {
    if (ui.updated) ui.updated.textContent = `Обновлено ${new Date().toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'})}`;
  }

  async function initClient() {
    if (client) return client;
    const mod = await import('https://esm.sh/@supabase/supabase-js@2');
    client = mod.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    return client;
  }

  async function verifyCurrentPilot() {
    const sb = await initClient();
    const { data: sessionData, error: sessionError } = await sb.auth.getSession();
    if (sessionError) throw sessionError;
    const session = sessionData?.session;
    if (!session?.user?.id) throw new Error('Нет действующей сессии пилота.');
    const { data: userData, error: userError } = await sb.auth.getUser();
    if (userError || !userData?.user || userData.user.id !== session.user.id) throw new Error('Не удалось подтвердить сессию пилота.');
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (_) {}
    if (!saved?.id || !saved?.display_name || saved.auth_user_id !== userData.user.id) {
      throw new Error('Профиль пилота не подтверждён.');
    }
    userId = userData.user.id;
    profile = saved;
    initialized = true;
    return sb;
  }

  async function heartbeat() {
    if (!initialized || !userId || !profile || document.visibilityState === 'hidden' || busy) return;
    busy = true;
    try {
      const sb = await initClient();
      const { error } = await sb.from(TABLE).upsert({
        user_id: userId,
        display_name: profile.display_name,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
      if (error) throw error;
      setError('');
      await refreshList();
    } catch (error) {
      setError('Не удалось обновить статус онлайн. Проверьте подключение.');
      console.warn('AVIA online heartbeat:', error?.message || error);
    } finally { busy = false; }
  }

  async function refreshList() {
    if (!initialized || !client) return;
    try {
      const cutoff = new Date(Date.now() - ONLINE_WINDOW_MS).toISOString();
      const { data, error } = await client.from(TABLE)
        .select('display_name, updated_at, user_id')
        .gte('updated_at', cutoff)
        .order('display_name', { ascending: true });
      if (error) throw error;
      lastRows = Array.isArray(data) ? data : [];
      renderList(lastRows);
      setError('');
      formatUpdated();
    } catch (error) {
      ui.count.textContent = '—';
      ui.names.innerHTML = '<div class="online-presence-empty">Список временно недоступен.</div>';
      setError('Проверьте, что выполнен SQL для онлайн-статуса в Supabase.');
      console.warn('AVIA online list:', error?.message || error);
    }
  }

  function renderList(rows) {
    const count = rows.length;
    ui.count.textContent = String(count);
    ui.indicator?.classList.toggle('is-online', count > 0);
    if (!count) {
      ui.names.innerHTML = '<div class="online-presence-empty">Сейчас нет пилотов онлайн.</div>';
      return;
    }
    ui.names.innerHTML = rows.map(row => {
      const isYou = row.user_id === userId;
      return `<div class="online-presence-person"><span class="online-presence-person-dot" aria-hidden="true"></span><span>${escapeHtml(row.display_name || 'Пилот')}</span>${isYou ? '<span class="online-presence-you">Вы</span>' : ''}</div>`;
    }).join('');
  }

  function startTimers() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (refreshTimer) clearInterval(refreshTimer);
    heartbeatTimer = setInterval(() => { if (document.visibilityState === 'visible') heartbeat(); }, HEARTBEAT_MS);
    refreshTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshList(); }, REFRESH_MS);
  }

  ui.toggle.addEventListener('click', async () => {
    const isOpen = ui.toggle.getAttribute('aria-expanded') === 'true';
    ui.toggle.setAttribute('aria-expanded', String(!isOpen));
    ui.panel.hidden = isOpen;
    if (!isOpen) await refreshList();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && initialized) heartbeat();
  });
  window.addEventListener('focus', () => { if (initialized) heartbeat(); });

  (async () => {
    try {
      await verifyCurrentPilot();
      await heartbeat();
      startTimers();
    } catch (error) {
      // Do not block calculator tabs if presence setup has not yet been applied or session is unavailable.
      ui.count.textContent = '—';
      ui.names.innerHTML = '<div class="online-presence-empty">Войдите в приложение, чтобы увидеть онлайн.</div>';
      setError('Статус онлайн пока недоступен.');
      console.warn('AVIA online init:', error?.message || error);
    }
  })();
})();
