(function () {
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const TYPE_LABELS = {
    crossfit: { label: '크로스핏', initial: '크', unit: 'sets' },
    plank: { label: '플랭크', initial: '플', unit: 'sets' },
    running: { label: '달리기', initial: '달', unit: 'km' },
    pushup: { label: '푸쉬업', initial: '푸', unit: 'count' },
    situp: { label: '윗몸일으키기', initial: '윗', unit: 'count' },
    squat: { label: '스쿼트', initial: '스', unit: 'count' },
    hang: { label: '매달리기', initial: '메', unit: 'sets' },
  };
  const TYPES = Object.keys(TYPE_LABELS);

  function dayBadgeText(type, logsOfType) {
    const info = TYPE_LABELS[type];
    if (info.unit === 'km') {
      const distance = logsOfType.reduce((sum, l) => sum + Number(l.distance_km || 0), 0);
      return `${info.initial} ${distance.toFixed(1)}km`;
    }
    const total = logsOfType.reduce((sum, l) => sum + Number(l.total_sets || 0), 0);
    return info.unit === 'sets' ? `${info.initial} x${total}` : `${info.initial} ${total}`;
  }

  // daily_exercise_logs.user_name 기준: '민정'이면 아내, 그 외(기본값 '세훈' 포함)는 남편
  function personKey(userName) {
    return userName === '민정' ? 'wife' : 'husband';
  }

  function buildPersonBadges(logsForPerson) {
    const typesToday = logsForPerson.length ? [...new Set(logsForPerson.map((l) => l._type))] : [];
    return typesToday.map((t) => dayBadgeText(t, logsForPerson.filter((l) => l._type === t)));
  }

  let viewYear, viewMonth;

  function monthLabel(y, m) {
    return `${y}년 ${m}월`;
  }

  async function fetchMonthLogs(year, month) {
    const perType = await Promise.all(TYPES.map(async (type) => {
      try {
        const logs = await Api.listExerciseLogsMonth(year, month, type);
        return logs.map((log) => ({ ...log, _type: type }));
      } catch (e) {
        return [];
      }
    }));
    return perType.flat();
  }

  function groupByDate(logs) {
    const map = new Map();
    logs.forEach((log) => {
      const arr = map.get(log.log_date) || [];
      arr.push(log);
      map.set(log.log_date, arr);
    });
    return map;
  }

  function buildDayCells(y, m, byDate, todayStr) {
    const firstDay = new Date(y, m - 1, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(y, m, 0).getDate();

    let html = '';
    for (let i = 0; i < startOffset; i++) {
      html += `<div class="diary-cal-day empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${Util.pad(m)}-${Util.pad(d)}`;
      const isToday = dateStr === todayStr;
      const logs = byDate.get(dateStr) || [];
      const hLogs = logs.filter((l) => personKey(l.user_name) === 'husband');
      const wLogs = logs.filter((l) => personKey(l.user_name) === 'wife');
      const hBadges = buildPersonBadges(hLogs);
      const wBadges = buildPersonBadges(wLogs);
      html += `
        <button class="diary-cal-day${isToday ? ' today' : ''}${logs.length ? ' has-entry' : ''}" data-date="${dateStr}">
          <span class="diary-cal-day-num">${d}</span>
          <span class="excal-split">
            <span class="excal-half excal-half-husband${hBadges.length ? ' has-badges' : ''}">${hBadges.map((b) => `<span class="excal-badge">${b}</span>`).join('')}</span>
            <span class="excal-half excal-half-wife${wBadges.length ? ' has-badges' : ''}">${wBadges.map((b) => `<span class="excal-badge">${b}</span>`).join('')}</span>
          </span>
        </button>`;
    }
    return html;
  }

  function openDayDetail(container, dateStr, logs) {
    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    const sorted = logs.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    backdrop.innerHTML = `
      <div class="sheet">
        <h3>${Util.formatDateLabel(dateStr)}</h3>
        <div id="excal-day-list">
          ${sorted.length === 0 ? '<div class="empty-state">이 날짜에는 운동 기록이 없어요.</div>' : sorted.map((log) => {
            const meta = window.ExerciseTypeMeta[log._type];
            const typeInfo = TYPE_LABELS[log._type];
            const who = ActivePerson.meta(personKey(log.user_name));
            return `
              <div class="rank-row" data-id="${log.id}">
                <span class="excal-type-badge excal-type-badge-${who.color}">${typeInfo.initial}</span>
                <div class="rank-info">
                  <div class="rank-time">${Util.escapeHtml(who.label)} · ${typeInfo.label} · ${meta.formatSession(log)}</div>
                  <div class="rank-date">${Util.formatTimeOfDay(log.created_at)}</div>
                </div>
                <button class="rank-delete" data-id="${log.id}" title="삭제">${Icons.svg('trash')}</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="sheet-actions">
          <button class="btn btn-block" id="excal-close">닫기</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#excal-close').addEventListener('click', () => backdrop.remove());
    backdrop.querySelectorAll('.rank-delete').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('이 운동 기록을 정말 삭제할까요?')) return;
        try {
          await Api.deleteExerciseLog(parseInt(btn.dataset.id, 10));
          backdrop.remove();
          await loadAndRender(container);
        } catch (e) {
          Util.toast(e.message || '삭제 중 오류가 발생했습니다.', { error: true });
        }
      });
    });
  }

  async function loadAndRender(container) {
    const todayStr = Util.todayStr();
    let logs = [];
    try {
      logs = await fetchMonthLogs(viewYear, viewMonth);
    } catch (e) {
      // 조회 실패해도 빈 달력은 보여준다
    }
    const byDate = groupByDate(logs);

    container.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <h1>운동달력</h1>
        </div>
        <div class="month-header">
          <button class="month-nav-btn" id="prev-month">${Icons.svg('chevronLeft')}</button>
          <h2>${monthLabel(viewYear, viewMonth)}</h2>
          <button class="month-nav-btn" id="next-month">${Icons.svg('chevronRight')}</button>
        </div>
        <div class="diary-cal-grid exercise-history-grid">
          ${WEEKDAYS.map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
          ${buildDayCells(viewYear, viewMonth, byDate, todayStr)}
        </div>
        <div class="hint-text">날짜를 누르면 그날 한 모든 운동을 자세히 볼 수 있어요</div>
      </div>
    `;

    container.querySelector('#prev-month').addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 1) { viewMonth = 12; viewYear -= 1; }
      loadAndRender(container);
    });
    container.querySelector('#next-month').addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 12) { viewMonth = 1; viewYear += 1; }
      loadAndRender(container);
    });
    container.querySelectorAll('.diary-cal-day[data-date]').forEach((el) => {
      el.addEventListener('click', () => {
        openDayDetail(container, el.dataset.date, byDate.get(el.dataset.date) || []);
      });
    });
  }

  async function render(container) {
    const now = new Date();
    if (viewYear === undefined) {
      viewYear = now.getFullYear();
      viewMonth = now.getMonth() + 1;
    }
    await loadAndRender(container);
  }

  Router.register('exercise-calendar', render);
})();
