(function () {
  const PREP_SECONDS = 10; // 시작하면 첫 세트 전에만 한 번 주어지는 준비 시간
  const REST_SECONDS = 30;

  let state = 'idle'; // idle | prepare | work | rest
  let phaseStart = 0;
  let sessionStart = 0;
  let setsCompleted = 0;
  let laps = [];
  let tickHandle = null;

  function fmt(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${Util.pad(m)}:${Util.pad(sec)}`;
  }

  function phaseElapsed() {
    return (Date.now() - phaseStart) / 1000;
  }

  function currentSetNumber() {
    if (state === 'work' || state === 'prepare') return setsCompleted + 1;
    if (state === 'rest') return setsCompleted;
    return 0;
  }

  function renderControls(container) {
    const el = container.querySelector('#hang-controls');
    if (state === 'idle') {
      el.innerHTML = `<button class="btn btn-primary btn-lg btn-block" id="start-btn">시작</button>`;
      el.querySelector('#start-btn').addEventListener('click', () => startExercise(container));
    } else {
      const setBtnDisabled = state === 'rest' || state === 'prepare';
      const finishBtnDisabled = state !== 'rest';
      el.innerHTML = `
        <button class="btn btn-lg" id="set-btn"${setBtnDisabled ? ' disabled style="opacity:.4"' : ''}>세트종료</button>
        <button class="btn btn-primary btn-lg" id="finish-btn"${finishBtnDisabled ? ' disabled style="opacity:.4"' : ''}>전체완료</button>
      `;
      if (state === 'work') {
        el.querySelector('#set-btn').addEventListener('click', () => completeSet(container));
      }
      if (state === 'rest') {
        el.querySelector('#finish-btn').addEventListener('click', () => finishExercise(container));
      }
    }
  }

  function updateDisplay(container) {
    const timeEl = container.querySelector('#hang-time');
    const setsEl = container.querySelector('#hang-sets');
    const badgeEl = container.querySelector('#hang-badge');
    const setNoEl = container.querySelector('#hang-set-no');
    if (!timeEl) return;

    if (state === 'prepare') {
      const remaining = PREP_SECONDS - phaseElapsed();
      if (remaining <= 0) {
        Util.beepTimes(5);
        startWorkPhase(container);
        return;
      }
      timeEl.textContent = fmt(remaining);
      timeEl.classList.remove('is-rest');
      badgeEl.textContent = '준비 시간';
      badgeEl.className = 'plank-phase-badge is-prep';
    } else if (state === 'work') {
      timeEl.textContent = fmt(phaseElapsed());
      timeEl.classList.remove('is-rest');
      badgeEl.textContent = '매달리기 진행중';
      badgeEl.className = 'plank-phase-badge is-work';
    } else if (state === 'rest') {
      const remaining = REST_SECONDS - phaseElapsed();
      if (remaining <= 0) {
        Util.beepTimes(5);
        startWorkPhase(container);
        return;
      }
      timeEl.textContent = fmt(remaining);
      timeEl.classList.add('is-rest');
      badgeEl.textContent = '휴식중';
      badgeEl.className = 'plank-phase-badge is-rest';
    } else {
      timeEl.textContent = '00:00';
      timeEl.classList.remove('is-rest');
      badgeEl.textContent = '';
      badgeEl.className = 'plank-phase-badge';
    }
    setNoEl.textContent = state === 'idle' ? '' : `${currentSetNumber()}세트`;
    setsEl.textContent = `${setsCompleted}세트 완료`;
  }

  function startPrepPhase(container) {
    state = 'prepare';
    phaseStart = Date.now();
    renderControls(container);
    updateDisplay(container);
  }

  function startWorkPhase(container) {
    state = 'work';
    phaseStart = Date.now();
    renderControls(container);
    updateDisplay(container);
  }

  function startRestPhase(container) {
    state = 'rest';
    phaseStart = Date.now();
    renderControls(container);
    updateDisplay(container);
  }

  function startExercise(container) {
    Util.unlockAudio();
    setsCompleted = 0;
    laps = [];
    sessionStart = Date.now();
    if (tickHandle) clearInterval(tickHandle);
    startPrepPhase(container);
    tickHandle = setInterval(() => updateDisplay(container), 200);
  }

  function completeSet(container) {
    if (state !== 'work') return;
    Util.beepTimes(5);
    setsCompleted += 1;
    laps.push({
      set_no: setsCompleted,
      hold_seconds: Math.round(phaseElapsed() * 100) / 100,
      elapsed_seconds: Math.round(((Date.now() - sessionStart) / 1000) * 100) / 100,
    });
    startRestPhase(container);
  }

  async function finishExercise(container) {
    if (state !== 'rest') return;
    clearInterval(tickHandle);
    const finishedSets = setsCompleted;
    const finishedLaps = laps;
    const bestHold = finishedLaps.length
      ? Math.max(...finishedLaps.map((l) => l.hold_seconds))
      : 0;
    state = 'idle';
    setsCompleted = 0;
    laps = [];
    renderControls(container);
    updateDisplay(container);

    if (finishedSets > 0) {
      try {
        await Api.saveExercise(Util.todayStr(), finishedSets, bestHold, finishedLaps, 'hang', null, ActivePerson.userName());
        await refreshTodayLogs(container);
      } catch (e) {
        Util.toast(e.message || '저장 중 오류가 발생했습니다.', { error: true });
      }
    }
    showResultModal(finishedSets, bestHold);
  }

  function showResultModal(totalSets, bestHold) {
    const backdrop = document.createElement('div');
    backdrop.className = 'result-modal-backdrop';
    backdrop.innerHTML = `
      <div class="result-modal">
        <div class="result-rank">${Icons.svg('hang')} 매달리기 완료</div>
        <div class="result-sub">수고하셨어요!</div>
        <div class="result-stats">
          <div>${Util.formatDuration(bestHold)}<span>최장 기록</span></div>
          <div>${totalSets}<span>세트</span></div>
        </div>
        <div class="sheet-actions">
          <button class="btn btn-primary btn-block" id="result-close">닫기</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#result-close').addEventListener('click', () => backdrop.remove());
  }

  function renderTodayLogs(container, logs) {
    const el = container.querySelector('#hang-today-logs');
    if (!el) return;
    if (!logs || logs.length === 0) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `
      <div class="section-title">오늘 기록</div>
      ${logs.map((log) => `
        <div class="rank-row" data-id="${log.id}">
          <div class="rank-info">
            <div class="rank-time">최장 ${Util.formatDuration(log.total_seconds)} · ${log.total_sets}세트</div>
            <div class="rank-date">${Util.formatTimeOfDay(log.created_at)}</div>
          </div>
          <button class="rank-delete" data-id="${log.id}" title="삭제">${Icons.svg('trash')}</button>
        </div>
      `).join('')}
    `;
    el.querySelectorAll('.rank-delete').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('오늘의 매달리기 기록을 삭제할까요?')) return;
        try {
          await Api.deleteExerciseLog(parseInt(btn.dataset.id, 10));
          await refreshTodayLogs(container);
        } catch (e) {
          Util.toast(e.message || '삭제 중 오류가 발생했습니다.', { error: true });
        }
      });
    });
  }

  async function refreshTodayLogs(container) {
    try {
      const logs = await Api.listExerciseLogsByDate(Util.todayStr(), 'hang');
      renderTodayLogs(container, logs);
    } catch (e) {
      // 목록 조회 실패는 조용히 무시 (운동 자체 흐름을 막지 않음)
    }
  }

  async function render(container) {
    state = 'idle';
    setsCompleted = 0;
    laps = [];
    if (tickHandle) clearInterval(tickHandle);

    container.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back-btn">${Icons.svg('arrowLeft')}</button>
          <h1>매달리기</h1>
          <span style="width:36px"></span>
        </div>
        <div class="exercise-guide">시작하면 10초 준비 후 매달리기 시작<br>버틴 시간이 기록 · 세트종료를 누르면 저장<br>휴식 30초 후 자동 시작, 전체완료 전까지 반복</div>
        <div class="plank-display">
          <div class="plank-phase-badge" id="hang-badge"></div>
          <div class="plank-set-no" id="hang-set-no"></div>
          <div class="plank-time" id="hang-time">00:00</div>
          <div class="plank-sets" id="hang-sets">0세트 완료</div>
        </div>
        <div class="exercise-controls" id="hang-controls"></div>
        <div id="hang-today-logs"></div>
        <div class="exercise-bottom-actions">
          <button class="btn btn-block" id="go-history">${Icons.svg('calendar')} 달력으로 기록보기</button>
        </div>
      </div>
    `;
    container.querySelector('#back-btn').addEventListener('click', () => {
      if (tickHandle) clearInterval(tickHandle);
      Router.go('exercise');
    });
    container.querySelector('#go-history').addEventListener('click', () => {
      Router.go('exercise-history?type=hang');
    });
    renderControls(container);
    updateDisplay(container);
    await refreshTodayLogs(container);
  }

  Router.register('exercise-hang', render);
})();
