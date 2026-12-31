(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('enhanced');
  const nav = document.getElementById('main-nav');
  const toggle = document.querySelector('.menu-toggle');
  const mobile = window.matchMedia('(max-width: 720px)');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.dataset.open = String(open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false); toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.topbar')) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));
})();
