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

  function personRow(count, personClass, ran) {
    if (count <= 0) return '';
    const stars = '<span class="mark-star"></span>'.repeat(count);
    return `<span class="mark-row ${personClass}${ran ? ' ran' : ''}">${stars}</span>`;
  }

  // 윗줄 = 남편(몸짱남편, 크롬 별), 아랫줄 = 아내(몸짱아내, 핑크 별)
  // 달리기한 날은 각자 줄만 빨간색으로 바뀐다.
  function dayMarks(hCount, hRan, wCount, wRan) {
    if (hCount <= 0 && wCount <= 0) return '';
    const rows = personRow(hCount, 'mark-row-husband', hRan) + personRow(wCount, 'mark-row-wife', wRan);
    return `<span class="mark-tab">${rows}</span>`;
  }

  // 항상 두 줄(제목 · 보조설명) 구조로 고정해서, 완료/미완료 전환 시 텍스트
  // 길이가 달라져도 버튼 안에서 단어가 어색하게 줄바꿈되지 않도록 한다.
  function fastingBtnContent(label, done) {
    const title = done ? `${label} 금식 완료` : label;
    const sub = done ? '다시 누르면 취소' : '8시 이후 금식';
    return `<span class="fasting-cta-title">${title}</span><span class="fasting-cta-sub">${sub}</span>`;
  }

  function buildDayCells(y, m, data, todayStr, husbandRanSet, wifeRanSet) {
    const firstDay = new Date(y, m - 1, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const h = data.husband;
    const w = data.wife;
    const hExerciseSet = new Set(h.exercise_dates);
    const hScriptureSet = new Set(h.scripture_dates);
    const hFastingSet = new Set(h.fasting_dates);
    const wExerciseSet = new Set(w.exercise_dates);
    const wScriptureSet = new Set(w.scripture_dates);
    const wFastingSet = new Set(w.fasting_dates);

    let html = '';
    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cal-day empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${Util.pad(m)}-${Util.pad(d)}`;
      const isToday = dateStr === todayStr;
      const hCount = [hScriptureSet.has(dateStr), hExerciseSet.has(dateStr), hFastingSet.has(dateStr)]
        .filter(Boolean).length;
      const wCount = [wScriptureSet.has(dateStr), wExerciseSet.has(dateStr), wFastingSet.has(dateStr)]
        .filter(Boolean).length;
      const hRan = husbandRanSet.has(dateStr);
      const wRan = wifeRanSet.has(dateStr);
      html += `
        <button class="cal-day${isToday ? ' today' : ''}" data-date="${dateStr}">
          <span class="day-num">${d}</span>
          <span class="marks">${dayMarks(hCount, hRan, wCount, wRan)}</span>
        </button>`;
    }
    return html;
  }

  function openDayDetailSheet(container, dateStr, data) {
    const who = ActivePerson.META;
    const state = {
      husband: {
        scripture: data.husband.scripture_dates.includes(dateStr),
        exercise: data.husband.exercise_dates.includes(dateStr),
        fasting: data.husband.fasting_dates.includes(dateStr),
      },
      wife: {
        scripture: data.wife.scripture_dates.includes(dateStr),
        exercise: data.wife.exercise_dates.includes(dateStr),
        fasting: data.wife.fasting_dates.includes(dateStr),
      },
    };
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
    const personBlock = (key) => `
      <div class="who-badge who-badge-${who[key].color}">${Util.escapeHtml(who[key].label)}</div>
      ${toggleRow('말씀', state[key].scripture, `scripture-${key}`)}
      ${statusRow('운동', state[key].exercise)}
      ${toggleRow('금식', state[key].fasting, `fasting-${key}`)}
    `;

    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.innerHTML = `
      <div class="sheet">
        <h3>${Util.formatDateLabel(dateStr)}</h3>
        ${personBlock('husband')}
        <div style="height:14px;"></div>
        ${personBlock('wife')}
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

    ['husband', 'wife'].forEach((key) => {
      const userName = who[key].userName;
      backdrop.querySelector(`#scripture-${key}-toggle-btn`).addEventListener('click', async () => {
        try {
          const nowDone = await Api.toggleScripture(dateStr, userName);
          state[key].scripture = nowDone;
          changed = true;
          const statusEl = backdrop.querySelector(`#scripture-${key}-status-text`);
          statusEl.textContent = nowDone ? '완료' : '미완료';
          statusEl.className = nowDone ? 'status-done' : 'status-undone';
        } catch (e) {
          Util.toast(e.message || '수정 중 오류가 발생했습니다.', { error: true });
        }
      });

      backdrop.querySelector(`#fasting-${key}-toggle-btn`).addEventListener('click', async () => {
        try {
          const nowDone = await Api.toggleFasting(dateStr, userName);
          state[key].fasting = nowDone;
          changed = true;
          const statusEl = backdrop.querySelector(`#fasting-${key}-status-text`);
          statusEl.textContent = nowDone ? '완료' : '미완료';
          statusEl.className = nowDone ? 'status-done' : 'status-undone';
        } catch (e) {
          Util.toast(e.message || '수정 중 오류가 발생했습니다.', { error: true });
        }
      });
    });
  }

  async function loadAndRender(container) {
    const todayStr = Util.todayStr();
    try {
      await Promise.all([
        Api.syncScriptureFromMizpah(todayStr, '이명세훈', '세훈'),
        Api.syncScriptureFromMizpah(todayStr, '김민정', '민정'),
      ]);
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
    const husbandRanSet = new Set(runningLogs.filter((l) => l.user_name !== '민정').map((l) => l.log_date));
    const wifeRanSet = new Set(runningLogs.filter((l) => l.user_name === '민정').map((l) => l.log_date));

    const hToday = {
      scripture: data.husband.scripture_dates.includes(todayStr),
      exercise: data.husband.exercise_dates.includes(todayStr),
      fasting: data.husband.fasting_dates.includes(todayStr),
    };
    const wToday = {
      scripture: data.wife.scripture_dates.includes(todayStr),
      exercise: data.wife.exercise_dates.includes(todayStr),
      fasting: data.wife.fasting_dates.includes(todayStr),
    };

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
          ${buildDayCells(viewYear, viewMonth, data, todayStr, husbandRanSet, wifeRanSet)}
        </div>
        <div class="hint-text">윗줄은 몸짱남편, 아랫줄은 몸짱아내예요 · 말씀 · 운동 · 금식 중 완료한 개수만큼 계급장이 올라가요<br>말씀은 미스바 앱에서 읽음을 기록하면 자동으로 표시돼요</div>
        <div class="month-stats">
          ${statCard('남편 · 말씀', hToday.scripture)}
          ${statCard('남편 · 운동', hToday.exercise)}
          ${statCard('남편 · 금식', hToday.fasting)}
        </div>
        <div class="month-stats">
          ${statCard('아내 · 말씀', wToday.scripture)}
          ${statCard('아내 · 운동', wToday.exercise)}
          ${statCard('아내 · 금식', wToday.fasting)}
        </div>
        <div class="fasting-row">
          <button class="btn btn-lg fasting-cta${hToday.fasting ? '' : ' btn-husband-cta'}" id="fasting-btn-husband">
            ${fastingBtnContent('몸짱남편', hToday.fasting)}
          </button>
          <button class="btn btn-lg fasting-cta${wToday.fasting ? '' : ' btn-wife-cta'}" id="fasting-btn-wife">
            ${fastingBtnContent('몸짱아내', wToday.fasting)}
          </button>
        </div>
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

    function wireFastingBtn(btnId, userName) {
      container.querySelector(btnId).addEventListener('click', async (e) => {
        e.target.disabled = true;
        try {
          const nowDone = await Api.toggleFasting(todayStr, userName);
          Util.toast(nowDone ? '금식 완료! 오늘도 수고하셨어요.' : '금식 기록을 취소했어요.');
          await loadAndRender(container);
        } catch (err) {
          Util.toast(err.message || '저장 중 오류가 발생했습니다.', { error: true });
          e.target.disabled = false;
        }
      });
    }
    wireFastingBtn('#fasting-btn-husband', '세훈');
    wireFastingBtn('#fasting-btn-wife', '민정');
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
