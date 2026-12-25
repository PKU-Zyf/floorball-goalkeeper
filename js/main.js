/* 以实际高度为准，避免换行、字体缩放或手机横竖屏切换遮住跳转目标。 */
(() => {
  const nav = document.getElementById('nav');
  const chapters = document.getElementById('textbook-nav');
  const root = document.documentElement;
  function measure() {
    root.style.setProperty('--nav-height', nav.offsetHeight + 'px');
    if (chapters) root.style.setProperty('--chapter-height', chapters.offsetHeight + 'px');
  }
  if (nav) {
    measure();
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(measure);
      observer.observe(nav);
      if (chapters) observer.observe(chapters);
    } else window.addEventListener('resize', measure);
    const updateNav = () => nav.classList.toggle('scrolled', window.scrollY > 50);
    window.addEventListener('scroll', updateNav, { passive: true });
    updateNav();
  }
})();

// 保留首页和教材卡片原有的点击反馈。键盘激活时使用焦点轮廓。
document.querySelectorAll('a.card, a.content-item').forEach(card => {
  card.addEventListener('click', event => {
    if (event.detail === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = card.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'card-ripple';
    ripple.style.left = (event.clientX - bounds.left - 10) + 'px';
    ripple.style.top = (event.clientY - bounds.top - 10) + 'px';
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    card.append(ripple);
  });
});
