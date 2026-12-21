// AVIA CALCULATOR — CORE MODULE
// Shared app shell, service-worker update handling, haptics and tab navigation.

    // ============================================
    // 1. ЛОГИКА ОБНОВЛЕНИЯ ПРИЛОЖЕНИЯ (SW)
    // ============================================
    let newWorker;
    const updateBtn = document.getElementById('updateBtn');

    function activateUpdate() {
      if (newWorker) {
        newWorker.postMessage({ action: 'skipWaiting' });
      }
    }

    if (updateBtn) {
      updateBtn.addEventListener('click', () => {
        activateUpdate();
        window.location.reload();
      });
    }

    if ('serviceWorker' in navigator) {
      const registerServiceWorker = () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
          reg.update();

          if (reg.waiting) {
            newWorker = reg.waiting;
            if (updateBtn) updateBtn.style.display = 'block';
            return;
          }

          reg.addEventListener('updatefound', () => {
            const installingWorker = reg.installing;
            if (!installingWorker) return;
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                newWorker = installingWorker;
                if (updateBtn) updateBtn.style.display = 'block';
              }
            });
          });
        }).catch(err => {
          console.error('Ошибка регистрации SW:', err);
        });
      };

      // Модули загружаются асинхронно после HTML. К моменту выполнения core.js
      // событие window.load уже может пройти, поэтому проверяем readyState.
      if (document.readyState === 'complete') registerServiceWorker();
      else window.addEventListener('load', registerServiceWorker, { once: true });
    }

    // ============================================
    // 2. ВИБРАЦИЯ ПРИ НАЖАТИИ (Haptic Feedback)
    // ============================================
    function vibrate() {
      try {
        if (navigator.vibrate) {
          navigator.vibrate(15);
        }
      } catch (e) {}
    }

    document.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('touchstart', (e) => vibrate(), { passive: true });
      btn.addEventListener('mousedown', () => vibrate());
    });

    // ============================================
    // 3. ОСНОВНАЯ ЛОГИКА ПРИЛОЖЕНИЯ
    // ============================================
    function switchMainTab(tabId, btnElement) {
      document.querySelectorAll('.main-tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.main-tab-btn').forEach(el => el.classList.remove('active'));
      document.getElementById(tabId).classList.add('active');
      if (btnElement) btnElement.classList.add('active');
    }

    let currentSubTab = 'tab1';
    function switchSubTab(tabId, btnElement) {
      currentSubTab = tabId;
      document.querySelectorAll('.sub-tab-content').forEach(el => el.classList.remove('active'));
      document.getElementById(tabId).classList.add('active');
      document.querySelectorAll('.sub-tab-btn').forEach(el => el.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
    }

    let touchStartX = 0, touchEndX = 0;
    const fuelSwipeArea = document.getElementById('fuelSwipeArea');
    fuelSwipeArea.addEventListener('touchstart', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      touchStartX = e.changedTouches[0].screenX;
    }, {passive: true});
    fuelSwipeArea.addEventListener('touchend', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      const tabs = ['tab1', 'tab2'];
      let idx = tabs.indexOf(currentSubTab);
      if (diff < -50 && idx < tabs.length - 1) switchSubTab(tabs[idx + 1], document.getElementById(tabs[idx + 1] === 'tab1' ? 'btnTab1' : 'btnTab2'));
      else if (diff > 50 && idx > 0) switchSubTab(tabs[idx - 1], document.getElementById(tabs[idx - 1] === 'tab1' ? 'btnTab1' : 'btnTab2'));
    }, {passive: true});

    // Fuel
