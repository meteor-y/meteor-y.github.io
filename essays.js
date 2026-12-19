(() => {
  const section = document.querySelector('#essays');
  const list = section.querySelector('.essay-list');
  const rows = [...list.querySelectorAll('.essay')];
  if (!rows.length) return;

  const size = Number(list.dataset.pageSize);
  const total = Math.ceil(rows.length / size);
  const pager = section.querySelector('.pager');
  const prev = pager.querySelector('.prev');
  const next = pager.querySelector('.next');
  const numbers = pager.querySelector('.numbers');
  const form = pager.querySelector('.jump');
  const input = form.querySelector('input');
  pager.querySelector('.total').textContent = '共 ' + total + ' 页';
  input.max = total;
  input.disabled = total === 1;
  pager.hidden = false;
  let compact = pager.clientWidth < 430;
  let current;

  // Keep the first, last and selected pages visible, even on narrow screens.
  function renderNumbers() {
    const focused = numbers.contains(document.activeElement);
    numbers.replaceChildren();
    let last = 0;
    for (let n = 1; n <= total; n++) {
      if (compact && total > 4) {
        if (n !== 1 && n !== total && n !== current) continue;
      } else if (total > 7) {
        const edge = current <= 3 || current > total - 3;
        const visible = edge ? n <= 3 || n > total - 3
          : n === 1 || n === total || Math.abs(n - current) <= 1;
        if (!visible) continue;
      }
      if (n > last + 1) {
        const gap = document.createElement('span');
        gap.textContent = '…';
        gap.setAttribute('aria-hidden', 'true');
        numbers.append(gap);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = n;
      button.dataset.page = n;
      button.setAttribute('aria-label', '第 ' + n + ' 页');
      if (n === current) button.setAttribute('aria-current', 'page');
      numbers.append(button);
      last = n;
    }
    if (focused) numbers.querySelector('[aria-current]').focus({preventScroll:true});
  }

  function show(page) {
    const n = Math.min(total, Math.max(1, page));
    input.value = n;
    if (n === current) return;
    current = n;
    rows.forEach((row, i) => row.hidden = Math.floor(i / size) + 1 !== n);
    prev.disabled = n === 1;
    next.disabled = n === total;
    renderNumbers();
  }

  function go(page) {
    const before = current;
    show(page);
    if (before !== current) {
      history.pushState(null, '', current === 1 ? '#essays' : '#essays-' + current);
    }
  }

  function restore() {
    const match = location.hash.match(/^#essays-(\d+)$/);
    show(match ? Number(match[1]) : 1);
    if (match) section.scrollIntoView({behavior:'instant'});
  }

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  numbers.addEventListener('click', event => {
    if (event.target.dataset.page) go(Number(event.target.dataset.page));
  });
  function jump() {
    const n = input.valueAsNumber;
    go(Number.isInteger(n) ? n : current);
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    jump();
  });
  input.addEventListener('change', jump);
  window.addEventListener('hashchange', restore);
  restore();
  new ResizeObserver(() => {
    const narrow = pager.clientWidth < 430;
    if (compact !== narrow) {
      compact = narrow;
      renderNumbers();
    }
  }).observe(pager);
})();
