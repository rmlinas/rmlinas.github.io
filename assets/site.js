(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('enhanced');

  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('.menu-toggle');
  const sheet = document.getElementById('site-menu');
  const closeBtn = document.querySelector('.menu-close');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');

  const setExpanded = open => {
    toggle.setAttribute('aria-expanded', String(open));
  };

  const openMenu = () => {
    if (!sheet.open) sheet.showModal();
    setExpanded(true);
  };

  const closeMenu = () => {
    if (sheet.open) sheet.close();
    setExpanded(false);
  };

  toggle.addEventListener('click', () => {
    if (sheet.open) closeMenu();
    else openMenu();
  });
  closeBtn.addEventListener('click', closeMenu);
  sheet.addEventListener('close', () => setExpanded(false));
  sheet.addEventListener('click', event => {
    if (event.target === sheet) closeMenu();
  });
  sheet.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) closeMenu();
  });

  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    if (!mobile.matches || reduceMotion.matches || sheet.open) {
      header.classList.remove('is-hidden');
      lastY = y;
      return;
    }
    if (y > lastY + 6 && y > 160) header.classList.add('is-hidden');
    if (y < lastY - 6) header.classList.remove('is-hidden');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reveals = document.querySelectorAll('[data-reveal]');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    reveals.forEach(node => node.classList.add('is-in'));
  } else {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(node => observer.observe(node));
  }

  const navLinks = [...document.querySelectorAll('.desktop-nav a[href^="#"]')];
  const sections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      navLinks.forEach(link => link.removeAttribute('aria-current'));
      if (!visible || window.scrollY < 120) return;
      const current = navLinks.find(link => link.getAttribute('href') === `#${visible.target.id}`);
      if (current) current.setAttribute('aria-current', 'true');
    }, { rootMargin: '-35% 0px -50% 0px', threshold: [0.1, 0.25, 0.5] });
    sections.forEach(section => spy.observe(section));
  }
})();
