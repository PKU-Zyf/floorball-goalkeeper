/* 既有章、节、图、练习锚点也可在关闭脚本时直接访问。 */
(() => {
  const root = document.documentElement;
  const controls = document.querySelector('.reader-controls');
  const contents = document.getElementById('contents');
  const viewer = document.getElementById('photo-viewer');
  const chapters = Array.from(document.querySelectorAll('section.chapter'));
  const modes = controls.querySelectorAll('[data-mode]');
  const pairs = document.querySelectorAll('.bilingual, .paired-table');
  const byId = id => document.getElementById(id);
  const onPhone = window.matchMedia('(max-width: 768px)');

  function selectMode(mode) {
    root.dataset.reading = mode;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  }

  // 按段展开原文。练习表格用一个开关，保留目的、布置和步骤之间的联系。
  pairs.forEach(pair => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toggle-en';
    button.setAttribute('aria-expanded', 'false');
    button.textContent = '查看英文';
    button.addEventListener('click', () => {
      const expanded = pair.classList.toggle('expanded');
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? '收起英文' : '查看英文';
      if (!expanded && button.getBoundingClientRect().top < 0) pair.scrollIntoView();
    });
    if (pair.classList.contains('paired-table')) pair.prepend(button);
    else pair.querySelector(':scope > .zh').after(button);
  });

  function toolbarEnd() {
    return byId('textbook-nav').getBoundingClientRect().bottom + 16;
  }

  // 切换整本书的语言时保留当前段落。
  modes.forEach(button => button.addEventListener('click', () => {
    if (root.dataset.reading === button.dataset.mode) return;
    const top = toolbarEnd();
    const anchor = document.elementFromPoint(window.innerWidth / 2, top)
      ?.closest('.bilingual, .drill-card, .img-figure, h2, h3, h4, .table-wrap, .note-box, .quality-grid, .series-grid')
      || Array.from(document.querySelectorAll('.chapter > *')).find(el => el.getBoundingClientRect().bottom > top);
    const before = anchor?.getBoundingClientRect().top;
    selectMode(button.dataset.mode);
    if (anchor && before < window.innerHeight && window.scrollY > top) {
      window.scrollBy(0, anchor.getBoundingClientRect().top - before);
    }
  }));

  function linkTo(item, label, className) {
    const link = document.createElement('a');
    link.href = '#' + item.id;
    link.textContent = label;
    if (className) link.className = className;
    return link;
  }

  const toc = contents.querySelector('nav');
  const groups = chapters.map(chapter => {
    const group = document.createElement('details');
    const title = document.createElement('summary');
    const label = chapter.querySelector('h2').firstChild.textContent.trim();
    title.textContent = label;
    group.append(title);
    const entries = document.createElement('div');
    entries.className = 'entries';
    entries.append(linkTo(chapter, '本章开头'));
    for (const heading of chapter.querySelectorAll('h3[id], h4[id], h5[id]')) {
      if (heading.closest('.drill-card, .series-card, .en')) continue;
      const text = heading.firstChild.textContent.trim().split('（')[0];
      entries.append(linkTo(heading, text, heading.matches('h4, h5') ? 'sub' : ''));
    }
    const refs = document.createElement('div');
    refs.className = 'references';
    for (const item of chapter.querySelectorAll('.drill-card[id], .img-figure[id], [role=group][id^=fig-]')) {
      const number = item.id.match(/^fig-(\d+[ab]?)$/i);
      let text;
      if (item.classList.contains('drill-card')) {
        text = item.id === 'drill-test' ? '九球测试' : '练习 ' + item.id.slice(6) + ' · ' + item.querySelector('table').getAttribute('aria-label');
      } else if (number) {
        text = '图 ' + number[1].toUpperCase();
      } else if (item.closest('.series-card')) {
        text = '动作 ' + (1 + Array.from(chapter.querySelectorAll('.series-card img')).indexOf(item.querySelector('img')));
      } else if (item.querySelector('img[src$=".svg"]') && !item.closest('.drill-card')) {
        text = item.querySelector('img').alt;
      } else continue;
      const ref = linkTo(item, text);
      const caption = item.querySelector('figcaption')?.textContent.trim();
      if (caption) ref.title = caption;
      refs.append(ref);
    }
    if (refs.childElementCount) entries.append(refs);
    group.append(entries);
    toc.append(group);
    return group;
  });

  byId('contents-button').addEventListener('click', () => {
    let current = 0;
    chapters.forEach((chapter, i) => {
      if (chapter.getBoundingClientRect().top <= toolbarEnd() + 30) current = i;
    });
    groups.forEach((group, i) => { group.open = i === current; });
    root.classList.add('reading-dialog');
    contents.showModal();
    contents.scrollTop = Math.max(0, groups[current].offsetTop - contents.querySelector('.dialog-head').offsetHeight);
  });
  toc.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    contents.close();
    if (link.hash === location.hash) byId(link.hash.slice(1))?.scrollIntoView();
  });

  // 原文脚注的回链可能指向单语模式下折叠的段落。
  function revealHash(initial = false) {
    const target = byId(location.hash.slice(1));
    if (!target) return;
    const hidden = !target.getClientRects().length;
    if (hidden && target.closest('.en, .zh')) selectMode('both');
    if (initial || hidden) target.scrollIntoView();
  }
  window.addEventListener('hashchange', () => revealHash());

  for (const dialog of [contents, viewer]) {
    dialog.addEventListener('close', () => root.classList.remove('reading-dialog'));
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  const large = document.createElement('img');
  viewer.querySelector('.photo-stage').append(large);
  const caption = viewer.querySelector('figcaption');
  let source;
  document.querySelectorAll('.img-figure img').forEach(img => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-haspopup', 'dialog');
    img.setAttribute('aria-label', '放大查看 · ' + img.alt);
    img.addEventListener('click', () => {
      source = img;
      large.src = img.currentSrc || img.src;
      large.alt = img.alt;
      large.classList.toggle('turned', !!img.closest('.turn-right'));
      caption.textContent = img.closest('.img-figure').querySelector('figcaption')?.textContent.trim() || img.alt;
      large.parentElement.classList.toggle('turned', large.classList.contains('turned'));
      root.classList.add('reading-dialog');
      viewer.showModal();
      viewer.scrollTop = 0;
    });
    img.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        img.click();
      }
    });
  });
  large.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    large.removeAttribute('src');
    source?.focus({ preventScroll: true });
  });

  selectMode(onPhone.matches ? 'zh' : 'both');
  controls.hidden = false;
  // 脚本在正文末尾同步运行。图片有固有比例，首次定位不必等待图片加载。
  root.style.setProperty('--chapter-height', byId('textbook-nav').offsetHeight + 'px');
  if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate') revealHash(true);
})();
