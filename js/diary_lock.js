// 일기 PIN 잠금: 비밀번호 1331을 터치 패드로 입력하면 확인 버튼 없이 즉시 풀린다.
// router.js가 diary 계열 경로로 이동할 때마다 잠금 상태를 확인하고, diary 영역을
// 벗어나면 다시 잠근다(reset).
(function () {
  const CORRECT_PIN = '1331';
  const PIN_LEN = 4;
  let unlocked = false;

  function isUnlocked() {
    return unlocked;
  }

  function reset() {
    unlocked = false;
  }

  function render(container, onUnlock) {
    let entered = '';

    container.innerHTML = `
      <div class="screen">
        <div class="topbar"><h1>일기</h1></div>
        <div class="lock-body">
          <div class="lock-hint">비밀번호 4자리를 입력하세요</div>
          <div class="lock-dots" id="diary-lock-dots"></div>
          <div class="lock-error" id="diary-lock-error"></div>
          <div class="keypad" id="diary-lock-keypad"></div>
        </div>
      </div>
    `;

    const dotsWrap = container.querySelector('#diary-lock-dots');
    const errEl = container.querySelector('#diary-lock-error');
    const keypad = container.querySelector('#diary-lock-keypad');

    function renderDots() {
      dotsWrap.innerHTML = '';
      for (let i = 0; i < PIN_LEN; i++) {
        const dot = document.createElement('div');
        dot.className = 'lock-dot' + (i < entered.length ? ' filled' : '');
        dotsWrap.appendChild(dot);
      }
    }

    function showError() {
      errEl.textContent = '비밀번호가 올바르지 않습니다.';
      errEl.classList.add('show');
      dotsWrap.classList.add('lock-shake');
      setTimeout(() => dotsWrap.classList.remove('lock-shake'), 400);
    }

    function onKey(key) {
      errEl.classList.remove('show');
      if (key === 'del') {
        entered = entered.slice(0, -1);
        renderDots();
        return;
      }
      if (entered.length >= PIN_LEN) return;
      entered += key;
      renderDots();
      if (entered.length === PIN_LEN) {
        if (entered === CORRECT_PIN) {
          unlocked = true;
          onUnlock();
        } else {
          setTimeout(() => {
            showError();
            entered = '';
            renderDots();
          }, 150);
        }
      }
    }

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'empty', '0', 'del'];
    keys.forEach((k) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (k === 'empty') {
        btn.className = 'keypad-btn keypad-empty';
      } else if (k === 'del') {
        btn.className = 'keypad-btn keypad-del';
        btn.textContent = '지움';
        btn.addEventListener('click', () => onKey('del'));
      } else {
        btn.className = 'keypad-btn';
        btn.textContent = k;
        btn.addEventListener('click', () => onKey(k));
      }
      keypad.appendChild(btn);
    });

    renderDots();
  }

  window.DiaryLock = { isUnlocked, reset, render };
})();
