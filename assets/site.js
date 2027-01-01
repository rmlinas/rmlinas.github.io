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
    link.addEventListener('click', () => {
      closeMenu();
      header.classList.remove('is-hidden');
    });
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
  const progress = document.querySelector('.scroll-progress');
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    progress.style.transform = `scaleX(${value})`;
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  onScroll();
  updateProgress();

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
  const markCurrentSection = () => {
    navLinks.forEach(link => link.removeAttribute('aria-current'));
    if (window.scrollY < 120) return;
    const marker = 140;
    let current = null;
    sections.forEach(section => {
      if (section.getBoundingClientRect().top <= marker) current = section;
    });
    if (!current) return;
    const link = navLinks.find(item => item.getAttribute('href') === `#${current.id}`);
    if (link) link.setAttribute('aria-current', 'true');
  };
  if (sections.length) {
    window.addEventListener('scroll', markCurrentSection, { passive: true });
    window.addEventListener('resize', markCurrentSection);
    markCurrentSection();
  }

  const ossItems = document.querySelectorAll('[data-oss-item]');
  document.querySelectorAll('[data-oss-count]').forEach(node => {
    node.textContent = String(ossItems.length);
  });

  const ossFilters = [...document.querySelectorAll('[data-oss-filter]')];
  const ossGroups = [...document.querySelectorAll('[data-oss-group]')];
  const applyOssFilter = (filter, scroll) => {
    ossFilters.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.ossFilter === filter));
    });
    ossGroups.forEach(group => {
      group.hidden = filter !== 'all' && group.dataset.ossGroup !== filter;
    });
    if (!scroll) return;
    const target = filter === 'all'
      ? document.getElementById('development')
      : document.getElementById(`oss-${filter}`);
    if (target) target.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };
  if (ossFilters.length && ossGroups.length) {
    ossFilters.forEach(button => {
      button.addEventListener('click', () => applyOssFilter(button.dataset.ossFilter, true));
    });
    if (mobile.matches) applyOssFilter('commerce', false);
  }

  const field = document.querySelector('.oss-field');
  const fieldHost = document.getElementById('development');
  if (field && fieldHost && !reduceMotion.matches) {
    const gl = field.getContext('webgl', { alpha: true, antialias: false, depth: false });
    if (gl) startField(gl, field, fieldHost);
  }

  function startField(gl, canvas, host) {
    const vertex = `
      attribute vec2 a_pos;
      attribute float a_size;
      attribute float a_alpha;
      varying float v_alpha;
      void main() {
        v_alpha = a_alpha;
        gl_Position = vec4(a_pos, 0.0, 1.0);
        gl_PointSize = a_size;
      }
    `;
    const fragment = `
      precision mediump float;
      varying float v_alpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = dot(p, p);
        if (d > 0.25) discard;
        float glow = smoothstep(0.25, 0.0, d);
        gl_FragColor = vec4(0.89, 0.76, 0.55, glow * v_alpha);
      }
    `;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    const mobileField = window.matchMedia('(max-width: 760px)');
    const particles = [];
    const seed = () => {
      const total = mobileField.matches ? 28 : 64;
      particles.length = 0;
      for (let i = 0; i < total; i += 1) {
        particles.push({
          x: Math.random() * 2 - 1,
          y: Math.random() * 2 - 1,
          vx: (Math.random() - 0.5) * 0.00035,
          vy: (Math.random() - 0.5) * 0.00028,
          size: mobileField.matches ? 2.2 + Math.random() * 2.4 : 2.4 + Math.random() * 3.6,
          alpha: 0.18 + Math.random() * 0.28,
        });
      }
    };
    seed();

    const buffer = gl.createBuffer();
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const sizeLoc = gl.getAttribLocation(program, 'a_size');
    const alphaLoc = gl.getAttribLocation(program, 'a_alpha');
    let frame = 0;
    let visible = false;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, mobileField.matches ? 1.25 : 1.5);
      const width = Math.max(1, Math.floor(host.clientWidth * ratio));
      const height = Math.max(1, Math.floor(host.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const draw = () => {
      frame = 0;
      if (!visible) return;
      resize();
      const data = new Float32Array(particles.length * 4);
      particles.forEach((particle, index) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x > 1.05) particle.x = -1.05;
        if (particle.x < -1.05) particle.x = 1.05;
        if (particle.y > 1.05) particle.y = -1.05;
        if (particle.y < -1.05) particle.y = 1.05;
        const offset = index * 4;
        data[offset] = particle.x;
        data[offset + 1] = particle.y;
        data[offset + 2] = particle.size;
        data[offset + 3] = particle.alpha;
      });
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(sizeLoc);
      gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 16, 8);
      gl.enableVertexAttribArray(alphaLoc);
      gl.vertexAttribPointer(alphaLoc, 1, gl.FLOAT, false, 16, 12);
      gl.drawArrays(gl.POINTS, 0, particles.length);
      frame = window.requestAnimationFrame(draw);
    };

    const setVisible = next => {
      visible = next;
      if (visible && !frame) frame = window.requestAnimationFrame(draw);
      if (!visible && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        setVisible(entries.some(entry => entry.isIntersecting));
      }, { rootMargin: '80px 0px' });
      observer.observe(host);
    } else {
      setVisible(true);
    }
    mobileField.addEventListener('change', seed);
    window.addEventListener('resize', resize);
  }
})();
