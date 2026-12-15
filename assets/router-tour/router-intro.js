// Play the original model's filmed turn once. Only the Inspect button needs a 3D viewer.
(() => {
  'use strict';

  const seenKey = 'fh-guide-router-intro-v1';
  const base = new URL('assets/router-tour/posters/', document.baseURI);
  let seenInPage = false;

  function seen() {
    if (seenInPage) return true;
    for (const name of ['localStorage', 'sessionStorage']) {
      try { if (window[name].getItem(seenKey) === '1') return true; } catch {}
    }
    return false;
  }

  function remember() {
    seenInPage = true;
    for (const name of ['localStorage', 'sessionStorage']) {
      try { window[name].setItem(seenKey, '1'); return; } catch {}
    }
  }

  function node(tag, className, parent) {
    const element = document.createElement(tag);
    element.className = className;
    parent.append(element);
    return element;
  }

  function button(parent, symbol) {
    const b = node('button', 'fh-router-control', parent);
    b.type = 'button';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#icon-' + symbol);
    svg.append(use);
    b.append(svg);
    return b;
  }

  class RouterIntro extends HTMLElement {
    connectedCallback() {
      if (this.life) return;
      this.life = new AbortController();
      const opts = {signal: this.life.signal};
      this.replaceChildren();
      this.dataset.view = 'poster';
      this.inView = false;
      this.attempted = seen();

      const card = node('div', 'fh-router-card', this);
      this.screen = node('div', 'fh-router-screen', card);
      this.poster = node('div', 'fh-router-poster', this.screen);
      this.poster.setAttribute('role', 'img');
      const controls = node('div', 'fh-router-controls', card);
      this.replay = button(controls, 'refresh');
      this.replay.classList.add('fh-router-replay');
      this.replay.hidden = true;
      this.replay.addEventListener('click', () => this.playFilm(true), opts);
      this.skip = node('button', 'fh-router-control fh-router-skip', controls);
      this.skip.type = 'button';
      this.skip.hidden = true;
      this.skip.addEventListener('click', () => { remember(); this.stopFilm(); }, opts);
      this.views = node('div', 'fh-router-views', controls);
      this.views.hidden = true;
      this.previous = button(this.views, 'chevron');
      this.next = button(this.views, 'chevron');
      this.status = node('span', 'fh-router-status', controls);
      this.status.setAttribute('role', 'status');
      this.toggle = button(controls, 'router');
      this.caption = node('span', '', this.toggle);
      this.readout = node('div', 'fh-router-readout', card);
      this.readout.setAttribute('aria-live', 'polite');
      this.toggle.setAttribute('aria-expanded', 'false');
      this.screen.id = this.id + '-stage';
      this.toggle.setAttribute('aria-controls', this.screen.id);
      this.addEventListener('keydown', event => {
        if (event.key === 'Escape' && this.inspecting) {
          event.preventDefault();
          this.closeInspector();
          this.toggle.focus({preventScroll: true});
        }
      }, opts);
      this.toggle.addEventListener('click', () => this.toggleInspector(), opts);
      this.previous.addEventListener('click', () => this.viewer?.navigate(-1), opts);
      this.next.addEventListener('click', () => this.viewer?.navigate(1), opts);

      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.motion.addEventListener('change', () => this.reconcile(), opts);
      navigator.connection?.addEventListener('change', () => this.reconcile(), opts);
      document.addEventListener('visibilitychange', () => this.reconcile(), opts);
      window.addEventListener('pagehide', () => this.stopFilm(), opts);
      window.addEventListener('storage', event => {
        if (event.key === seenKey && event.newValue === '1') {
          seenInPage = true;
          this.attempted = true;
          this.stopFilm();
        }
      }, opts);
      this.theme = this.currentTheme();
      this.attributesObserver = new MutationObserver(() => {
        const nextTheme = this.currentTheme();
        if (this.theme !== nextTheme) this.stopFilm();
        this.theme = nextTheme;
        this.updateCopy();
        this.reconcile();
      });
      this.attributesObserver.observe(document.documentElement, {
        attributes: true, attributeFilter: ['lang', 'data-theme', 'data-startup']
      });
      this.updateCopy();

      if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) {
        controls.hidden = true;
        this.dataset.near = '';
        return;
      }
      this.preloadObserver = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        this.dataset.near = '';
        this.preloadObserver.disconnect();
      }, {rootMargin: '320px 0px'});
      this.preloadObserver.observe(this.screen);
      this.visibilityObserver = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        // Enter at 45%, leave only when the stage is entirely outside the viewport.
        this.inView = entry.isIntersecting && (this.inView || entry.intersectionRatio >= 0.45);
        this.reconcile();
      }, {threshold: [0, 0.45]});
      this.visibilityObserver.observe(this.screen);
    }

    currentTheme() {
      const theme = document.documentElement.dataset.theme;
      return ['light', 'night'].includes(theme) ? theme : 'dark';
    }

    updateCopy() {
      const lang = document.documentElement.lang;
      const copy = window.FH_CONTENT?.[lang]?.routerTour || window.FH_CONTENT?.en?.routerTour;
      if (!copy) return;
      this.skip.textContent = copy.skip;
      this.replay.title = copy.replay;
      this.replay.setAttribute('aria-label', copy.replay);
      this.updateReplay();
      this.poster.setAttribute('aria-label', copy.front);
      this.previous.setAttribute('aria-label', copy.previous);
      this.next.setAttribute('aria-label', copy.next);
      this.caption.textContent = this.inspecting ? copy.close : copy.inspect;
      this.status.textContent = this.failed ? copy.unavailable
        : this.inspecting && this.dataset.view !== 'inspect' ? copy.loading : '';
    }

    updateReplay() {
      this.replay.hidden = !this.attempted || this.inspecting || Boolean(this.film) ||
        this.motion.matches || navigator.connection?.saveData || this.noVideo;
    }

    reconcile() {
      this.updateReplay();
      this.toggleAttribute('data-interactive', Boolean(this.inspecting && this.inView));
      const startup = document.documentElement.dataset.startup;
      if (this.motion.matches || navigator.connection?.saveData) {
        this.stopFilm();
        return;
      }
      if (!this.inView || document.hidden || (startup && startup !== 'ready')) {
        this.film?.pause();
      } else if (this.film?.paused) {
        this.resumeFilm(this.film);
      } else if (!this.film && !this.attempted && !this.inspecting && !seen()) this.playFilm();
    }

    resumeFilm(video) {
      video.play().catch(() => {
        // A visibility change may interrupt an outstanding play() request.
        if (this.film === video && this.inView && !document.hidden && video.paused) this.stopFilm();
      });
    }

    playFilm(replay = false) {
      if (this.inspecting || this.film) return;
      this.attempted = true;
      const video = document.createElement('video');
      if (!video.canPlayType('video/mp4; codecs="avc1.640020"')) {
        this.noVideo = true;
        this.updateReplay();
        return;
      }
      const focusSkip = replay && document.activeElement === this.replay;
      this.film = video;
      this.updateReplay();
      this.dataset.near = '';
      video.className = 'fh-router-film';
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.disablePictureInPicture = true;
      video.setAttribute('aria-hidden', 'true');
      const finish = () => { if (this.film === video) this.stopFilm(); };
      video.addEventListener('error', finish, {once: true});
      video.addEventListener('ended', () => {
        if (this.film === video) remember();
        finish();
      }, {once: true});
      const reveal = () => {
        if (this.film !== video || !this.inView || document.hidden) return;
        if (this.dataset.view === 'film') return;
        if (!replay && seen()) { finish(); return; }
        this.dataset.view = 'film';
        this.skip.hidden = false;
        if (focusSkip && document.activeElement === document.body) this.skip.focus({preventScroll:true});
      };
      video.addEventListener('playing', () => {
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
        else reveal();
      });
      const embedded = document.getElementById('fh-router-turn-' + this.theme);
      video.src = embedded ? 'data:video/mp4;base64,' + embedded.textContent.trim()
        : new URL('turn-' + this.theme + '.mp4', base).href;
      this.screen.append(video);
      this.resumeFilm(video);
    }

    stopFilm() {
      const video = this.film;
      if (!video) return;
      this.film = null;
      this.updateReplay();
      const restoreFocus = document.activeElement === this.skip;
      this.skip.hidden = true;
      if (restoreFocus) this.toggle.focus({preventScroll: true});
      this.dataset.view = 'poster';
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    }

    async toggleInspector() {
      if (this.inspecting) {
        this.closeInspector();
        return;
      }
      this.stopFilm();
      this.attempted = true;
      remember();
      const request = this.inspector = new AbortController();
      const opts = {signal: request.signal};
      this.inspecting = true;
      this.reconcile();
      this.failed = false;
      this.toggle.setAttribute('aria-expanded', 'true');
      this.screen.setAttribute('aria-busy', 'true');
      this.updateCopy();
      try {
        await window.FHLoadRouterViewer();
        if (request.signal.aborted) return;
        const viewer = this.viewer = document.createElement('fh-router-interactive');
        viewer.readout = this.readout;
        viewer.addEventListener('router-ready', () => {
          this.dataset.view = 'inspect';
          this.views.hidden = false;
          this.screen.removeAttribute('aria-busy');
          this.updateCopy();
          if (document.activeElement === this.toggle && this.toggle.matches(':focus-visible')) {
            viewer.querySelector('.fh-tour-stage')?.focus({preventScroll: true});
          }
        }, opts);
        viewer.addEventListener('router-error', () => this.closeInspector(true), opts);
        this.screen.append(viewer);
      } catch {
        if (!request.signal.aborted) this.closeInspector(true);
      }
    }

    closeInspector(failed = false) {
      this.inspector?.abort();
      this.viewer?.remove();
      this.viewer = null;
      this.inspecting = false;
      this.removeAttribute('data-interactive');
      this.failed = failed;
      this.dataset.view = 'poster';
      this.views.hidden = true;
      this.screen.removeAttribute('aria-busy');
      this.toggle.setAttribute('aria-expanded', 'false');
      this.updateCopy();
    }

    disconnectedCallback() {
      this.life.abort();
      this.stopFilm();
      this.closeInspector();
      this.preloadObserver?.disconnect();
      this.visibilityObserver?.disconnect();
      this.attributesObserver.disconnect();
      this.life = null;
    }
  }

  customElements.define('fh-router-tour', RouterIntro);
})();
