// 운동 메뉴 진입 시 선택하는 "누가 기록하는지"를 세션 동안 기억하는 전역 상태.
// 운동 탭을 벗어나면(router.js에서) 초기화되어 다음 방문 때 다시 선택하게 된다.
(function () {
  const META = {
    husband: { userName: '세훈', mizpahName: '이명세훈', label: '몸짱남편', color: 'blue' },
    wife: { userName: '민정', mizpahName: '김민정', label: '몸짱아내', color: 'pink' },
  };

  let current = null; // null | 'husband' | 'wife'

  function get() {
    return current;
  }

  function set(key) {
    if (META[key]) current = key;
  }

  function reset() {
    current = null;
  }

  function meta(key) {
    return META[key || current] || null;
  }

  function userName() {
    return current ? META[current].userName : null;
  }

  window.ActivePerson = { get, set, reset, meta, userName, META };
})();
