(function () {
  const routes = {};
  const NAV_ROUTES = ['home', 'exercise-calendar', 'exercise', 'diary', 'notes'];
  const NAV_META = {
    home: { icon: 'home', label: '홈' },
    'exercise-calendar': { icon: 'calendar', label: '운동달력' },
    exercise: { icon: 'timer', label: '운동' },
    diary: { icon: 'book', label: '일기' },
    notes: { icon: 'pin', label: '메모' },
  };

  function register(path, renderFn) {
    routes[path] = renderFn;
  }

  function parseHash() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const params = new URLSearchParams(query || '');
    return { path: path || 'home', params };
  }

  function currentTopLevel(path) {
    return path.split('/')[0];
  }

  function isDiaryRoute(path) {
    return path === 'diary' || path.startsWith('diary-');
  }

  function isExerciseLoggingRoute(path) {
    return path === 'exercise' || (path.startsWith('exercise-') && path !== 'exercise-calendar');
  }

  function renderNav(activePath) {
    const nav = document.getElementById('bottom-nav');
    nav.innerHTML = '';
    const top = currentTopLevel(activePath);
    NAV_ROUTES.forEach((route) => {
      const meta = NAV_META[route];
      const item = document.createElement('button');
      item.className = 'nav-item' + (top === route ? ' active' : '');
      item.innerHTML = `<span class="nav-icon">${Icons.svg(meta.icon)}</span><span>${meta.label}</span>`;
      item.addEventListener('click', () => go(route));
      nav.appendChild(item);
    });
  }

  async function renderCurrent() {
    const { path, params } = parseHash();
    const container = document.getElementById('screen-container');
    renderNav(path);
    container.scrollTop = 0;

    if (!isDiaryRoute(path)) {
      if (window.DiaryLock) window.DiaryLock.reset();
    } else if (window.DiaryLock && !window.DiaryLock.isUnlocked()) {
      window.DiaryLock.render(container, renderCurrent);
      return;
    }

    if (!isExerciseLoggingRoute(path)) {
      if (window.ActivePerson) window.ActivePerson.reset();
    } else if (path !== 'exercise' && window.ActivePerson && !window.ActivePerson.get()) {
      location.hash = '#/exercise';
      return;
    }

    const handler = routes[path] || routes['home'];
    container.innerHTML = '<div class="spinner"></div>';
    try {
      await handler(container, params);
    } catch (e) {
      if (e instanceof Api.ApiError && e.isAuthError) {
        Api.clearPin();
        location.reload();
        return;
      }
      container.innerHTML = `<div class="screen"><div class="empty-state">화면을 불러오지 못했습니다.<br>${Util.escapeHtml(e.message || '')}</div></div>`;
    }
  }

  function go(path) {
    if (location.hash === `#/${path}`) {
      renderCurrent();
    } else {
      location.hash = `#/${path}`;
    }
  }

  window.addEventListener('hashchange', renderCurrent);

  window.Router = { register, go, renderCurrent };
})();
