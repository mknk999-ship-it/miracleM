(function () {
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  let viewYear, viewMonth; // viewMonth: 1-12

  function monthLabel(y, m) {
    return `${y}년 ${m}월`;
  }

  function rankBadge(count, size) {
    if (count <= 0) return '';
    const stars = '<span class="mark-star"></span>'.repeat(count);
    return `<span class="mark-tab${size ? ' ' + size : ''}">${stars}</span>`;
  }

  function buildDayCells(y, m, data, todayStr, runningSet) {
    const firstDay = new Date(y, m - 1, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const exerciseSet = new Set(data.exercise_dates);
    const scriptureSet = new Set(data.scripture_dates);
    const fastingSet = new Set(data.fasting_dates);

    let html = '';
    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cal-day empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${Util.pad(m)}-${Util.pad(d)}`;
      const isToday = dateStr === todayStr;
      const count = [scriptureSet.has(dateStr), exerciseSet.has(dateStr), fastingSet.has(dateStr)]
        .filter(Boolean).length;
      const ranDay = runningSet.has(dateStr);
      html += `
        <button class="cal-day${isToday ? ' today' : ''}${ranDay ? ' has-running' : ''}" data-date="${dateStr}">
          <span class="day-num">${d}</span>
          <span class="marks">${rankBadge(count)}</span>
        </button>`;
    }
    return html;
  }

  function openDayDetailSheet(container, dateStr, data) {
    let scriptureDone = data.scripture_dates.includes(dateStr);
    const exerciseDone = data.exercise_dates.includes(dateStr);
    let fastingDone = data.fasting_dates.includes(dateStr);
    let changed = false;
    const statusRow = (label, done) => `
      <div class="field-row">
        <span>${label}</span>
        <span class="${done ? 'status-done' : 'status-undone'}">${done ? '완료' : '미완료'}</span>
      </div>`;
    const toggleRow = (label, done, id) => `
      <div class="field-row">
        <span>${label}</span>
        <span style="display:flex;align-items:center;gap:10px;">
          <span class="${done ? 'status-done' : 'status-undone'}" id="${id}-status-text">${done ? '완료' : '미완료'}</span>
          <button class="text-link" id="${id}-toggle-btn">수정</button>
        </span>
      </div>`;

    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.innerHTML = `
      <div class="sheet">
        <h3>${Util.formatDateLabel(dateStr)}</h3>
        ${toggleRow('말씀', scriptureDone, 'scripture')}
        ${statusRow('운동', exerciseDone)}
        ${toggleRow('금식', fastingDone, 'fasting')}
        <div class="hint-text">말씀은 미스바 연동으로 자동 표시되지만, 누락되었다면 여기서 직접 수정할 수 있어요</div>
        <div class="sheet-actions">
          <button class="btn btn-block" id="day-detail-close">닫기</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    function closeAndMaybeRefresh() {
      backdrop.remove();
      if (changed) loadAndRender(container);
    }
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeAndMaybeRefresh(); });
    backdrop.querySelector('#day-detail-close').addEventListener('click', closeAndMaybeRefresh);

    backdrop.querySelector('#scripture-toggle-btn').addEventListener('click', async () => {
      try {
        scriptureDone = await Api.toggleScripture(dateStr);
        changed = true;
        const statusEl = backdrop.querySelector('#scripture-status-text');
        statusEl.textContent = scriptureDone ? '완료' : '미완료';
        statusEl.className = scriptureDone ? 'status-done' : 'status-undone';
      } catch (e) {
        Util.toast(e.message || '수정 중 오류가 발생했습니다.', { error: true });
      }
    });

    backdrop.querySelector('#fasting-toggle-btn').addEventListener('click', async () => {
      try {
        fastingDone = await Api.toggleFasting(dateStr);
        changed = true;
        const statusEl = backdrop.querySelector('#fasting-status-text');
        statusEl.textContent = fastingDone ? '완료' : '미완료';
        statusEl.className = fastingDone ? 'status-done' : 'status-undone';
      } catch (e) {
        Util.toast(e.message || '수정 중 오류가 발생했습니다.', { error: true });
      }
    });
  }

  async function loadAndRender(container) {
    const todayStr = Util.todayStr();
    try {
      await Api.syncScriptureFromMizpah(todayStr);
    } catch (e) {
      // 미스바 연동 실패해도 달력 자체는 그대로 보여준다
    }
    const data = await Api.getCalendarMonth(viewYear, viewMonth);
    let runningLogs = [];
    try {
      runningLogs = await Api.listExerciseLogsMonth(viewYear, viewMonth, 'running');
    } catch (e) {
      // 달리기 강조 표시 실패해도 달력 자체는 그대로 보여준다
    }
    const runningSet = new Set(runningLogs.map((l) => l.log_date));
    const scriptureDoneToday = data.scripture_dates.includes(todayStr);
    const exerciseDoneToday = data.exercise_dates.includes(todayStr);
    const fastingDoneToday = data.fasting_dates.includes(todayStr);
    const statCard = (label, done) => `
      <div class="stat-card${done ? ' done' : ''}">
        <div class="stat-num">${done ? '완료' : '미완료'}</div>
        <div class="stat-label">${label}</div>
      </div>`;

    container.innerHTML = `
      <div class="screen">
        <div class="topbar"><h1>홈</h1></div>
        <div class="month-header">
          <button class="month-nav-btn" id="prev-month">${Icons.svg('chevronLeft')}</button>
          <h2 id="month-label">${monthLabel(viewYear, viewMonth)}</h2>
          <button class="month-nav-btn" id="next-month">${Icons.svg('chevronRight')}</button>
        </div>
        <div class="track-legend">
          <span class="legend-rank">${rankBadge(1, 'lg')}준장 · 1개 완료</span>
          <span class="legend-rank">${rankBadge(2, 'lg')}소장 · 2개 완료</span>
          <span class="legend-rank">${rankBadge(3, 'lg')}중장 · 3개 완료</span>
        </div>
        <div class="calendar-grid">
          ${WEEKDAYS.map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
          ${buildDayCells(viewYear, viewMonth, data, todayStr, runningSet)}
        </div>
        <div class="hint-text">말씀 · 운동 · 금식 중 완료한 개수만큼 계급장이 올라가요<br>말씀은 미스바 앱에서 읽음을 기록하면 자동으로 표시돼요</div>
        <div class="month-stats">
          ${statCard('말씀', scriptureDoneToday)}
          ${statCard('운동', exerciseDoneToday)}
          ${statCard('금식', fastingDoneToday)}
        </div>
        <button class="btn btn-primary btn-lg btn-block fasting-cta" id="fasting-btn"${fastingDoneToday ? ' disabled style="opacity:.5"' : ''}>
          ${fastingDoneToday ? '오늘 금식 완료' : '8시 이후 금식'}
        </button>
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

    container.querySelectorAll('.cal-day[data-date]').forEach((el) => {
      el.addEventListener('click', () => openDayDetailSheet(container, el.dataset.date, data));
    });

    if (!fastingDoneToday) {
      container.querySelector('#fasting-btn').addEventListener('click', async (e) => {
        e.target.disabled = true;
        try {
          await Api.toggleFasting(todayStr);
          Util.toast('금식 완료! 오늘도 수고하셨어요.');
          await loadAndRender(container);
        } catch (err) {
          Util.toast(err.message || '저장 중 오류가 발생했습니다.', { error: true });
          e.target.disabled = false;
        }
      });
    }
  }

  async function render(container) {
    const now = new Date();
    if (viewYear === undefined) {
      viewYear = now.getFullYear();
      viewMonth = now.getMonth() + 1;
    }
    await loadAndRender(container);
  }

  Router.register('home', render);
})();
