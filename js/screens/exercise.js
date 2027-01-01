(function () {
  const DEFAULT_MENU = [
    {
      route: 'exercise-crossfit',
      icon: 'dumbbell',
      accent: 'gold',
      title: '크로스핏',
      sub: '푸쉬업 · 풀업 · 스쿼트 세트 스탑워치',
    },
    {
      route: 'exercise-plank',
      icon: 'plank',
      accent: 'plain',
      title: '플랭크',
      sub: '1분 플랭크 · 1분 휴식 반복 타이머',
    },
    {
      route: 'exercise-running',
      icon: 'running',
      accent: 'plain',
      title: '달리기',
      sub: '거리와 기록을 입력해서 저장',
    },
    {
      route: 'exercise-pushup',
      icon: 'pushup',
      accent: 'gold',
      title: '푸쉬업',
      sub: '10초 준비 · 2분 측정 · 개수 입력',
    },
    {
      route: 'exercise-situp',
      icon: 'situp',
      accent: 'plain',
      title: '윗몸일으키기',
      sub: '10초 준비 · 2분 측정 · 개수 입력',
    },
    {
      route: 'exercise-squat',
      icon: 'squat',
      accent: 'gold',
      title: '스쿼트',
      sub: '10초 준비 · 2분 측정 · 개수 입력',
    },
    {
      route: 'exercise-hang',
      icon: 'hang',
      accent: 'plain',
      title: '매달리기',
      sub: '버틴 시간 기록 · 30초 휴식 반복',
    },
  ];
  const DEFAULT_ORDER = DEFAULT_MENU.map((m) => m.route);
  const BY_ROUTE = Object.fromEntries(DEFAULT_MENU.map((m) => [m.route, m]));

  let editMode = false;
  let config = { order: DEFAULT_ORDER.slice(), titles: {} };

  function normalizeConfig(raw) {
    const storedOrder = Array.isArray(raw && raw.order) ? raw.order.filter((r) => BY_ROUTE[r]) : [];
    const order = storedOrder.slice();
    DEFAULT_ORDER.forEach((r) => { if (!order.includes(r)) order.push(r); });
    const titles = (raw && raw.titles && typeof raw.titles === 'object') ? { ...raw.titles } : {};
    return { order, titles };
  }

  function orderedMenu() {
    return config.order.map((route) => {
      const base = BY_ROUTE[route];
      const customTitle = config.titles[route];
      return { ...base, title: (customTitle && customTitle.trim()) ? customTitle.trim() : base.title };
    });
  }

  async function persistConfig(container) {
    try {
      await Api.setExerciseMenuConfig(config);
    } catch (e) {
      Util.toast(e.message || '저장 중 오류가 발생했습니다.', { error: true });
    }
  }

  function openRenameSheet(container, route, currentTitle) {
    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.innerHTML = `
      <div class="sheet">
        <h3>이름 수정</h3>
        <input type="text" id="menu-rename-input" value="${Util.escapeHtml(currentTitle)}" maxlength="20"
          style="width:100%;padding:14px;font-size:16px;margin-bottom:14px;">
        <div class="sheet-actions">
          <button class="btn" id="menu-rename-cancel">취소</button>
          <button class="btn btn-primary" id="menu-rename-save">저장</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#menu-rename-cancel').addEventListener('click', () => backdrop.remove());

    const input = backdrop.querySelector('#menu-rename-input');
    input.focus();
    input.select();

    backdrop.querySelector('#menu-rename-save').addEventListener('click', async () => {
      const value = input.value.trim();
      const base = BY_ROUTE[route];
      if (!value || value === base.title) {
        delete config.titles[route];
      } else {
        config.titles[route] = value;
      }
      backdrop.remove();
      renderMenu(container);
      await persistConfig(container);
    });
  }

  async function moveItem(container, route, direction) {
    const idx = config.order.indexOf(route);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= config.order.length) return;
    const order = config.order;
    [order[idx], order[newIdx]] = [order[newIdx], order[idx]];
    renderMenu(container);
    await persistConfig(container);
  }

  function renderMenu(container) {
    const listEl = container.querySelector('#exercise-menu-list');
    const items = orderedMenu();

    listEl.innerHTML = items.map((m, i) => `
      <div class="exercise-menu-card accent-${m.accent}${editMode ? ' is-editing' : ''}" data-route="${m.route}">
        <span class="exercise-menu-icon">${Icons.svg(m.icon)}</span>
        <span class="exercise-menu-text">
          <span class="exercise-menu-title">${Util.escapeHtml(m.title)}</span>
          <span class="exercise-menu-sub">${m.sub}</span>
        </span>
        ${editMode ? `
          <span class="exercise-menu-edit-actions">
            <button class="icon-btn menu-edit-rename" data-route="${m.route}" title="이름 수정">${Icons.svg('edit')}</button>
            <button class="icon-btn menu-edit-up" data-route="${m.route}" ${i === 0 ? 'disabled' : ''} title="위로 이동">${Icons.svg('chevronUp')}</button>
            <button class="icon-btn menu-edit-down" data-route="${m.route}" ${i === items.length - 1 ? 'disabled' : ''} title="아래로 이동">${Icons.svg('chevronDown')}</button>
          </span>
        ` : `<span class="exercise-menu-arrow">${Icons.svg('chevronRight')}</span>`}
      </div>
    `).join('');

    if (!editMode) {
      listEl.querySelectorAll('.exercise-menu-card[data-route]').forEach((el) => {
        el.addEventListener('click', () => Router.go(el.dataset.route));
      });
    } else {
      listEl.querySelectorAll('.menu-edit-rename').forEach((btn) => {
        btn.addEventListener('click', () => {
          const route = btn.dataset.route;
          const current = items.find((m) => m.route === route).title;
          openRenameSheet(container, route, current);
        });
      });
      listEl.querySelectorAll('.menu-edit-up').forEach((btn) => {
        btn.addEventListener('click', () => moveItem(container, btn.dataset.route, -1));
      });
      listEl.querySelectorAll('.menu-edit-down').forEach((btn) => {
        btn.addEventListener('click', () => moveItem(container, btn.dataset.route, 1));
      });
    }
  }

  function renderWhoAreYou(container) {
    container.innerHTML = `
      <div class="screen">
        <div class="topbar"><h1>운동</h1></div>
        <div class="who-are-you">
          <div class="who-are-you-title">당신은 누구입니까?</div>
          <button class="who-btn who-btn-blue" id="who-husband">몸짱남편</button>
          <button class="who-btn who-btn-pink" id="who-wife">몸짱아내</button>
        </div>
      </div>
    `;
    container.querySelector('#who-husband').addEventListener('click', () => {
      ActivePerson.set('husband');
      render(container);
    });
    container.querySelector('#who-wife').addEventListener('click', () => {
      ActivePerson.set('wife');
      render(container);
    });
  }

  async function render(container) {
    if (!ActivePerson.get()) {
      renderWhoAreYou(container);
      return;
    }

    editMode = false;
    const who = ActivePerson.meta();
    container.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <h1>운동</h1>
          <button class="text-link" id="edit-toggle">편집</button>
        </div>
        <div class="who-badge who-badge-${who.color}">
          ${Util.escapeHtml(who.label)} 기록 중
          <button class="text-link who-switch-btn" id="who-switch">사람 바꾸기</button>
        </div>
        <div class="exercise-menu">
          <div class="exercise-menu" id="exercise-menu-list"></div>
          <div class="exercise-menu-card disabled">
            <span class="exercise-menu-icon">${Icons.svg('plus')}</span>
            <span class="exercise-menu-text">
              <span class="exercise-menu-title">더 준비 중이에요</span>
              <span class="exercise-menu-sub">향후 운동 종목이 추가될 예정입니다</span>
            </span>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#who-switch').addEventListener('click', () => {
      ActivePerson.reset();
      render(container);
    });

    let raw = null;
    try {
      raw = await Api.getExerciseMenuConfig();
    } catch (e) {
      // 설정 조회 실패 시 기본 순서/이름을 사용
    }
    config = normalizeConfig(raw);

    const editBtn = container.querySelector('#edit-toggle');
    editBtn.addEventListener('click', () => {
      editMode = !editMode;
      editBtn.textContent = editMode ? '완료' : '편집';
      renderMenu(container);
    });

    renderMenu(container);
  }

  Router.register('exercise', render);
})();
