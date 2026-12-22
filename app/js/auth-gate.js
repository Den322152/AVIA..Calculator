/* AVIA CALCULATOR — first-launch access gate.
   The root login page is the installed PWA start URL. This guard also blocks direct app URLs. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://qxzykonveadahlwldppp.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_aVHG_Oo2ZdaUDwFfO0Fs4A_NmblzQqD';
const PROFILE_KEY = 'avia_pilot_profile_v1';
const LOGIN_URL = '../index.html';
const html = document.documentElement;
const title = document.getElementById('authGuardTitle');
const message = document.getElementById('authGuardMessage');
const link = document.getElementById('authGuardLink');

function showGateError(text) {
  title.textContent = 'Не удалось проверить доступ';
  message.textContent = text;
  link.hidden = false;
  html.classList.add('auth-pending');
}

try {
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const session = sessionData?.session;
  if (!session?.user?.id) {
    window.location.replace(LOGIN_URL);
  } else {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user || userData.user.id !== session.user.id) {
      window.location.replace(LOGIN_URL);
    } else {
      let profile = null;
      try { profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (_) {}
      const verified = !!(profile?.id && profile?.display_name && profile?.auth_user_id === userData.user.id);
      if (!verified) {
        localStorage.removeItem(PROFILE_KEY);
        window.location.replace(LOGIN_URL);
      } else {
        html.classList.remove('auth-pending');
      }
    }
  }
} catch (error) {
  console.error('AVIA access gate:', error);
  showGateError('Проверьте подключение к интернету и повторите вход.');
}
