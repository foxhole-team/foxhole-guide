'use strict';

(() => {
  const LOCALES = [
    {code:'en',flag:'gb',short:'EN',name:'English',dir:'ltr'},
    {code:'ru',flag:'ru',short:'RU',name:'Русский',dir:'ltr'},
    {code:'de',flag:'de',short:'DE',name:'Deutsch',dir:'ltr'},
    {code:'fr',flag:'fr',short:'FR',name:'Français',dir:'ltr'},
    {code:'es',flag:'es',short:'ES',name:'Español',dir:'ltr'},
    {code:'ja',flag:'jp',short:'JA',name:'日本語',dir:'ltr'},
    {code:'zh-CN',flag:'cn',short:'ZH',name:'简体中文',dir:'ltr'},
    {code:'ar',flag:'ae',short:'AR',name:'العربية',dir:'rtl'}
  ];
  const STRINGS = Object.fromEntries(Object.entries(window.FH_CONTENT || {}).map(([code,content])=>[code,content.ui]));
  window.FH_ROUTER_TOUR_COPY = Object.fromEntries(Object.entries(window.FH_CONTENT || {}).map(([code, content]) => [code, content.routerTour]));
  const THEME_ICONS = {light: 'sun', dark: 'moon', night: 'eclipse'};
  const appearances = window.FH_GUIDE_THEMES;
  const SECTION_ICONS = {overview:'book',install:'download',web:'globe',android:'phone',pairing:'router',routing:'list',games:'gamepad',home:'home',updates:'refresh',troubleshooting:'tool',verification:'shield'};
  const $ = (s, parent=document) => parent.querySelector(s);
  const $$ = (s, parent=document) => [...parent.querySelectorAll(s)];
  const validLanguage = value => LOCALES.some(item=>item.code===value);
  const validTheme = value => ['light','dark','night'].includes(value);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => `<svg aria-hidden="true"><use href="#icon-${name}"/></svg>`;
  const safeWrite = (key,value) => {try{localStorage.setItem(key,value);return true;}catch(_){return false;}};
  const queryLanguage = new URLSearchParams(location.search).get('lang');
  // The head initializer resolves URL, saved and browser preferences before paint.
  let language = validLanguage(document.documentElement.lang) ? document.documentElement.lang : 'en';
  let theme = validTheme(document.documentElement.dataset.theme) ? document.documentElement.dataset.theme : 'night';
  let openPreference = null;
  let preferenceReturnFocus = null;
  let navigationTicket = 0;
  let startupActive = document.documentElement.dataset.startup === 'loading' && Boolean($('#startup-settings')) && !window.__fhBootFailed;
  let startupSaving = false;
  let startupReadyTimer;
  const pendingExits = new Map();
  let sections = [];
  let readingGeometry;
  const readingResize = new ResizeObserver(() => {
    readingGeometry=null;
    updateReading();
  });
  let searchIndex = [];
  let activeSection = '';
  let revealObserver;
  let toastTimer;
  let scrollQueued = false;
  let codeBlocks = [];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const siteHeader = $('.site-header');
  const headerActions = $('#header-actions');
  const headerToggle = $('.header-toggle',siteHeader);
  const headerTitleToggle = $('.header-title-toggle',siteHeader);
  const sidebarToggle = $('.sidebar-toggle');
  const sidebar = $('#guide-sidebar');
  const desktopNavigation = window.matchMedia('(min-width: 901px)');
  const layout = document.documentElement.dataset;
  const compactScrollThreshold = 96;
  let headerScrolled = window.scrollY >= compactScrollThreshold;
  let headerOverride = null;
  const t = key => STRINGS[language]?.[key] || key;

  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3000);
  }

  const FLAG_ART = {
    gb:'<path fill="#21468b" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="5" d="m0 0 30 20M30 0 0 20"/><path stroke="#c8102e" stroke-width="2" d="m0 0 30 20M30 0 0 20"/><path fill="#fff" d="M11 0h8v20h-8zM0 6h30v8H0z"/><path fill="#c8102e" d="M13 0h4v20h-4zM0 8h30v4H0z"/>',
    ru:'<path fill="#fff" d="M0 0h30v7H0z"/><path fill="#1659c7" d="M0 7h30v6H0z"/><path fill="#d82d43" d="M0 13h30v7H0z"/>',
    de:'<path fill="#151515" d="M0 0h30v7H0z"/><path fill="#d92932" d="M0 7h30v6H0z"/><path fill="#f6c744" d="M0 13h30v7H0z"/>',
    fr:'<path fill="#2448a5" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#e33d4b" d="M20 0h10v20H20z"/>',
    es:'<path fill="#c32639" d="M0 0h30v20H0z"/><path fill="#f8cb44" d="M0 5h30v10H0z"/><path fill="#b12837" d="M8 8h3v5H8z"/>',
    jp:'<path fill="#fff" d="M0 0h30v20H0z"/><circle fill="#bc002d" cx="15" cy="10" r="5.5"/>',
    cn:'<path fill="#de2910" d="M0 0h30v20H0z"/><path fill="#ffde00" d="m6 3 1 2.8h3L7.6 7.6l.9 2.9L6 8.7l-2.5 1.8.9-2.9L2 5.8h3zM12 2l.5 1.2 1.3.1-1 .8.3 1.2-1.1-.7-1.1.7.3-1.2-1-.8 1.3-.1zM15 5l.4.9 1 .1-.8.6.3 1-1-.6-.8.6.3-1-.8-.6 1-.1zM15 9l.4.9 1 .1-.8.6.3 1-1-.6-.8.6.3-1-.8-.6 1-.1zM12 12l.4.9 1 .1-.8.6.3 1-.9-.6-.9.6.3-1-.8-.6 1-.1z"/>',
    ae:'<path fill="#138a54" d="M0 0h30v7H0z"/><path fill="#fff" d="M0 7h30v6H0z"/><path fill="#151515" d="M0 13h30v7H0z"/><path fill="#e43b42" d="M0 0h8v20H0z"/>'
  };
  const flagMarkup = locale => `<svg viewBox="0 0 30 20" aria-hidden="true" focusable="false">${FLAG_ART[locale.flag]}</svg>`;

  const languageOptionMarkup = (item,attribute) => `<button type="button" class="preference-option language-choice" role="menuitemradio" data-${attribute}="${item.code}" dir="ltr" aria-checked="${item.code===language}" tabindex="-1"><span class="country-flag" aria-hidden="true">${flagMarkup(item)}</span><strong lang="${item.code}" dir="${item.dir}">${item.name}</strong><span class="language-code">${item.short}</span><svg class="preference-check" aria-hidden="true"><use href="#icon-check"/></svg></button>`;

  function renderLanguageOptions() {
    $('#language-menu .language-options').innerHTML=LOCALES.map(item=>languageOptionMarkup(item,'language')).join('');
  }

  function swatchColors(item) {
    return item.swatch ? item.swatch.map(color=>`<i style="background:${color}"></i>`).join('') : '<i></i><i></i><i></i>';
  }

  function appearanceOption(item,startup) {
    const attr = startup ? 'data-startup-theme' : item.name ? 'data-palette-choice' : 'data-set-theme';
    const glyph = item.name ? 'palette' : THEME_ICONS[item.base];
    const colors = swatchColors(item);
    return `<button type="button" class="preference-option theme-choice" role="menuitemradio" ${attr}="${item.id}" aria-checked="false" tabindex="-1"><span class="theme-choice-icon">${icon(glyph)}</span><strong ${item.name?'':'data-i18n="'+item.id+'"'}>${escapeHtml(item.name||t(item.id))}</strong><span class="theme-palette palette-${item.base}" aria-hidden="true">${colors}</span><svg class="preference-check" aria-hidden="true"><use href="#icon-check"/></svg></button>`;
  }

  function syncAppearance() {
    const current = appearances.find(item=>item.id===(layout.palette || theme));
    if (!current) return;
    const sample = $('#startup-theme-palette');
    sample.className='theme-palette palette-'+current.base;
    sample.innerHTML=swatchColors(current);
    const label = current.name || t(current.base), glyph = current.name ? 'palette' : THEME_ICONS[current.base];
    for (const selector of ['#current-theme-name','#startup-theme-label']) $(selector).textContent=label;
    for (const selector of ['#current-theme-icon','#startup-theme-icon']) $(selector).setAttribute('href','#icon-'+glyph);
    for (const selector of ['#appearance-button','#startup-theme-trigger']) {const trigger=$(selector);trigger.title=label;trigger.setAttribute('aria-label',t('chooseTheme')+' · '+label);}
    $$('[data-palette-choice],[data-set-theme],[data-startup-theme]').forEach(button=>{
      const key=button.dataset.paletteChoice || button.dataset.setTheme || button.dataset.startupTheme;
      button.setAttribute('aria-checked',String(key===current.id));
    });
    $('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  }

  function selectAppearance(key,persist) {
    const choice=appearances.find(item=>item.id===key);
    if (!choice) return;
    if (layout.palette!==key) delete layout.accent;
    if (choice.name) layout.palette=key; else delete layout.palette;
    setTheme(choice.base,persist);
    if (persist) {
      const url=new URL(location.href);
      if (url.searchParams.has('theme') || url.searchParams.has('palette')) {
        url.searchParams.set('theme',theme);
        if (layout.palette) url.searchParams.set('palette',layout.palette); else url.searchParams.delete('palette');
        if (layout.accent) url.searchParams.set('accent',layout.accent); else url.searchParams.delete('accent');
        try {history.replaceState(null,'',url);} catch (_) {}
      }
    }
  }

  function saveAppearance() {
    const writes = [safeWrite('fh-guide-theme',theme),safeWrite('fh-guide-palette',layout.palette || ''),safeWrite('fh-guide-accent',layout.accent || '')];
    return writes.every(Boolean);
  }

  function renderStartupOptions() {
    const languages=$('#startup-language-options');
    const themes=$('#startup-theme-options');
    if(!languages || !themes)return;
    languages.innerHTML=LOCALES.map(item=>languageOptionMarkup(item,'startup-language')).join('');
    themes.innerHTML=appearances.map(item=>appearanceOption(item,true)).join('');
    $('#appearance-options').innerHTML=appearances.map(item=>appearanceOption(item,false)).join('');
  }

  function updateStartupPreferences() {
    const label=$('#startup-language-label');
    if(!label)return;
    const locale=LOCALES.find(item=>item.code===language);
    label.textContent=locale.name;label.lang=locale.code;label.dir=locale.dir;
    $('#startup-language-flag').innerHTML=flagMarkup(locale);
    syncAppearance();
    $$('[data-startup-language]').forEach(button=>button.setAttribute('aria-checked',String(button.dataset.startupLanguage===language)));
  }

  // CSS supplies the exit animation; the timer is a fallback for interrupted frames.
  function clearExitState(element) {
    element.classList.remove('is-closing');
    element.inert=false;
    element.removeAttribute('aria-hidden');
  }

  function cancelExit(element) {
    const pending=pendingExits.get(element);
    if(pending){
      clearTimeout(pending.timer);
      element.removeEventListener('animationend',pending.onEnd);
      pendingExits.delete(element);
      pending.resolve(false);
    }
    clearExitState(element);
  }

  function exitOverlay(element,finalize,immediate=false) {
    if(immediate || reducedMotion.matches){cancelExit(element);finalize();return Promise.resolve(true);}
    if(pendingExits.has(element))return pendingExits.get(element).promise;
    const duration=getComputedStyle(element).getPropertyValue('--overlay-exit-duration').trim();
    const parsed=parseFloat(duration)*(duration.endsWith('ms')?1:1000);
    const delay=Number.isFinite(parsed)?Math.max(0,Math.min(parsed,600)):160;
    if(!delay){cancelExit(element);finalize();return Promise.resolve(true);}
    let resolve;
    const promise=new Promise(done=>{resolve=done;});
    const pending={promise,resolve,timer:null,onEnd:null,finish:null};
    pending.finish=()=>{
      if(pendingExits.get(element)!==pending)return;
      clearTimeout(pending.timer);
      element.removeEventListener('animationend',pending.onEnd);
      pendingExits.delete(element);
      finalize();
      clearExitState(element);
      resolve(true);
    };
    pending.onEnd=event=>{if(event.target===element)pending.finish();};
    pendingExits.set(element,pending);
    element.addEventListener('animationend',pending.onEnd);
    element.classList.add('is-closing');
    pending.timer=setTimeout(pending.finish,delay+50);
    return promise;
  }

  function closePreference(restoreFocus=false,immediate=false) {
    if(!openPreference)return;
    const id=openPreference;
    const menu=document.getElementById(id);
    const returnFocus=preferenceReturnFocus;
    openPreference=null;
    preferenceReturnFocus=null;
    $(`[data-dropdown="${id}"]`).setAttribute('aria-expanded','false');
    if(restoreFocus && returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    menu.inert=true;
    menu.setAttribute('aria-hidden','true');
    exitOverlay(menu,()=>{menu.hidden=true;},immediate);
  }

  function keepPreferenceVisible(choice,menu) {
    if(!choice)return;
    const item=choice.getBoundingClientRect(),frame=menu.getBoundingClientRect();
    if(item.bottom>frame.bottom-9)menu.scrollTop+=item.bottom-frame.bottom+9;
    if(item.top<frame.top+9)menu.scrollTop-=frame.top-item.top+9;
  }

  function openPreferenceMenu(id,origin=null,edge=null) {
    const menu=document.getElementById(id);if(!menu)return;
    if(headerActions.inert && headerActions.contains(menu)){
      setHeaderCollapsed(false);
    }
    closePreference();
    if(!menu.closest('#startup-settings'))closeDialogs(true);
    cancelExit(menu);
    const trigger=$(`[data-dropdown="${id}"]`);
    openPreference=id;
    preferenceReturnFocus=origin || trigger;
    menu.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    const choices=$$('[role="menuitemradio"]',menu);
    const selected=edge==='last'?choices.at(-1):edge==='first'?choices[0]:$('[aria-checked="true"]',menu)||choices[0];
    selected?.focus({preventScroll:true});
    keepPreferenceVisible(selected,menu);
  }

  function translateChrome() {
    $$('[data-i18n]').forEach(el => {el.textContent=t(el.dataset.i18n);});
    $$('[data-i18n-aria]').forEach(el => {el.setAttribute('aria-label',t(el.dataset.i18nAria));});
    $$('[data-i18n-alt]').forEach(el => {el.setAttribute('alt',t(el.dataset.i18nAlt));});
    $$('[data-i18n-placeholder]').forEach(el => {el.setAttribute('placeholder',t(el.dataset.i18nPlaceholder));});
    const locale=LOCALES.find(item=>item.code===language);
    document.documentElement.lang=language;
    document.documentElement.dir=locale.dir;
    $('#current-language').textContent=locale.short;
    $('#current-language-flag').innerHTML=flagMarkup(locale);
    $('#footer-language-flag').innerHTML=flagMarkup(locale);
    updateStartupPreferences();
    document.title=t('documentTitle');
    const content=window.FH_CONTENT && window.FH_CONTENT[language];
    if(content) $('meta[name="description"]').content=content.description;
    $$('[data-language]').forEach(button=>button.setAttribute('aria-checked',String(button.dataset.language===language)));
  }

  function setTheme(value,persist=true) {
    if(!validTheme(value))return;
    theme=value;
    document.documentElement.dataset.theme=value;
    syncAppearance();
    if(persist && !saveAppearance())toast(t('preferencesSession'));
  }

  function navMarkup(items) {
    return items.map(section=>`<a class="toc-link" href="#${section.id}">${icon(SECTION_ICONS[section.id]||'book')}<span>${escapeHtml(section.nav)}</span></a>`).join('');
  }

  function prepareMemoryPlanner(root) {
    const unit = root.dataset.unit;
    const mib = 1024 * 1024;
    const strings = window.FH_CONTENT[language].routerCheck;
    root.id='router-memory';
    root.tabIndex=-1;
    const initial=new Map([...root.querySelectorAll('input, select')].map(control=>
      [control,control.type==='checkbox'?control.checked:control.value]));
    const annotation=document.createElement('p');
    annotation.className='rc-disclaimer';
    annotation.hidden=true;
    root.querySelector('h3').after(annotation);
    const capacity = key => {
      const picker = root.querySelector('[data-capacity="'+key+'"]');
      const input = root.querySelector('[data-custom="'+key+'"]');
      const editable = picker.value === 'custom';
      input.parentElement.hidden = !editable;
      input.disabled = !editable;
      const text = editable ? input.value : picker.value;
      const valid = /^[0-9]{1,5}$/.test(text) && Number(text) >= 1 && Number(text) <= 65536;
      input.setAttribute('aria-invalid', String(!valid));
      return valid ? Number(text) * mib : null;
    };
    const controls = Object.fromEntries(Array.from(root.querySelectorAll('[data-feature]'), el => [el.dataset.feature, el]));
    const fmt = new Intl.NumberFormat(language, {maximumFractionDigits: 2});
    const amount = bytes => fmt.format(bytes / mib);
    // BASE is the 1.2.0 candidate. Clients use the signed Filogic catalog and share one runtime.
    const filogic = {
      hy2: [8524600, 2872655, 11394793],
      vless: [9704320, 3015078, 12716936],
      wg: [8459056, 2871565, 11328159],
      server: [21495934, 371021, 21863619],
    };
    const x86 = {
      hy2: [10597792,2872861,13468191],
      vless: [12031456,3015284,15044278],
      wg: [10544544,2871771,13413853],
      server: [23318654,371019,23686337],
    };
    let files=filogic;
    function selectBoard(board) {
      files=board?.target==='x86/64'?x86:filogic;
      annotation.hidden=!board;
      if(!board) {
        for(const [control,value] of initial) {
          if(control.type==='checkbox') control.checked=value;
          else control.value=value;
        }
      } else {
        annotation.textContent=board.label+' · '+strings.estimate;
        for(const key of ['ram','flash']) {
          const picker=root.querySelector('[data-capacity="'+key+'"]');
          const size=board[key]===null?'':String(board[key]);
          picker.value=Array.from(picker.options).some(o=>o.value===size)?size:'custom';
          root.querySelector('[data-custom="'+key+'"]').value=size;
        }
        root.querySelector('[data-in-ram]').checked=board.mode==='ram';
      }
      update();
    }
    function update(event) {
      if(event?.target.matches('[data-custom],[data-capacity],[data-in-ram]')&&!annotation.hidden)
        annotation.textContent=strings.changed+' · '+strings.estimate;
      if (event?.target === controls.ai && controls.ai.checked) controls.preset.checked = true;
      if (!controls.preset.checked) controls.ai.checked = false;
      const ram = root.querySelector('[data-in-ram]').checked;
      const budget = {ram: capacity('ram'), flash: capacity('flash')};
      root.querySelector('[data-total=flash]').previousElementSibling.lastChild.textContent =
        root.dataset.files + (ram ? ' · RAM' : ' · Flash');
      root.querySelector('.mem-breakdown thead th:last-child').textContent=(ram ? root.dataset.files : 'Flash')+' · '+unit;
      const client = ['hy2','vless','wg'].some(id => controls[id].checked);
      const rows = {base:[64*mib+(ram ? 6380571 : 0),ram ? 6380571 : 6380331], client:client ? [64*mib,0] : null};
      for (const [id, [volatile,loader,persistent]] of Object.entries(files)) {
        const server = id === 'server' ? 128*mib : 0;
        if (controls[id].checked) rows[id] = [server + (ram ? volatile + loader : 0), ram ? loader : persistent];
      }
      if (controls.preset.checked) rows.preset = [null,null];
      if (controls.ai.checked) {
        rows.ai = [8*mib,null];
        rows.reserve = [16*mib,0];
      }
      for (const row of root.querySelectorAll('[data-part]')) {
        const values = rows[row.dataset.part];
        row.hidden = !values;
        if (!values) continue;
        row.querySelectorAll('td').forEach((cell,i) => {
          cell.textContent = values[i] == null ? '—' : amount(values[i]);
        });
      }
      const over = [];
      for (const [column,key] of ['ram','flash'].entries()) {
        const sum = Object.values(rows).reduce((total,parts) => total + (parts?.[column] || 0), 0);
        const limit = budget[key], plot = root.querySelector('[data-plot="'+key+'"]');
        if (!limit) {
          plot.replaceChildren();
          const invalidLabel = root.querySelector('[data-total="'+key+'"]');
          invalidLabel.textContent = '—';
          invalidLabel.dataset.level = 'over';
          continue;
        }
        const ratio = sum / limit;
        const label = root.querySelector('[data-total="'+key+'"]');
        label.textContent = (controls.preset.checked ? '≥ ' : '') + amount(sum)+' / '+amount(limit)+' '+unit;
        label.dataset.level = ratio > 1 ? 'over' : ratio > .8 ? 'near' : 'normal';
        if (ratio > 1) over.push(key === 'ram' ? 'RAM' : 'Flash');
        const scale = Math.max(sum,limit);
        plot.replaceChildren();
        for (const [part,values] of Object.entries(rows)) {
          if (!values?.[column]) continue;
          const bar=document.createElement('span');
          bar.dataset.color=part;
          bar.style.inlineSize=(values[column]*100/scale)+'%';
          plot.append(bar);
        }
        if (ratio > 1) {
          const edge=document.createElement('i');
          edge.style.insetInlineStart=(limit*100/scale)+'%';
          plot.append(edge);
        }
      }
      const verdict=root.querySelector('[data-verdict]');
      const invalid = !budget.ram || !budget.flash;
      verdict.dataset.level=invalid || over.length ? 'over':'normal';
      verdict.textContent=invalid ? root.dataset.invalid :
        (over.length ? root.dataset.over+' · '+over.join(' + ') : root.dataset.under) +
        (controls.preset.checked ? ' · '+root.dataset.unknown : '');
    }
    root.addEventListener('change', update);
    root.addEventListener('input', e => { if (e.target.matches('[data-custom]')) update(e); });
    window.FHRouterCheck.mount(document.getElementById('router-check'),strings,language,unit,selectBoard);
    update();
  }


  function enhanceContent() {
    const content=$('#guide-content');
    const installHeading=$('#install h3',content);
    if(installHeading && !$('a',installHeading)) {
      const verification=document.createElement('a');verification.href='#verification';
      verification.textContent=installHeading.textContent;installHeading.replaceChildren(verification);
    }
    for (const heading of $$('.guide-section h2, .guide-section h3',content)) {
      if (heading.querySelector('svg')) continue;
      const sectionId=heading.closest('.guide-section').id;
      heading.insertAdjacentHTML('afterbegin',icon(SECTION_ICONS[sectionId] || 'book'));
    }
    for (const link of $$('#overview table:first-of-type tbody td:first-child a',content)) {
      const repo=link.getAttribute('href').match(/^https:\/\/github\.com\/foxhole-team\/foxhole-(vpn|guard|core|openwrt-client|db)\/?$/);
      if (repo) {
        link.classList.add('ecosystem-link');
        link.insertAdjacentHTML('afterbegin',icon('repo-'+repo[1].replace('-client','')));
      }
    }
    $$('table',content).forEach(table=>{
      if (table.closest('.fh-night-mem')) return;
      let wrap=table.parentElement;
      if(!wrap.classList.contains('table-wrap')){wrap=document.createElement('div');table.before(wrap);wrap.append(table);}
      wrap.classList.add('table-scroll');
      wrap.setAttribute('role','region');
      wrap.setAttribute('aria-label',t('tableLabel'));
      const headers=$$('thead th',table).map(el=>el.textContent);
      table.dataset.columns=String(headers.length||2);
      $$('tbody tr',table).forEach(row=>[...row.children].forEach((cell,i)=>{cell.dataset.label=headers[i]||'';}));
    });
    codeBlocks=[];
    $$('pre',content).forEach(pre=>{
      pre.dir='ltr';
      const code=$('code',pre)||pre;
      const index=codeBlocks.push(code.textContent)-1;
      const frame=document.createElement('div');frame.className='code-frame';
      const toolbar=document.createElement('div');toolbar.className='code-toolbar';
      toolbar.innerHTML=`<span>${t('codeLabel')} / sh</span><button type="button" class="copy-button" data-copy-code="${index}">${icon('copy')}<span>${t('copy')}</span></button>`;
      pre.before(frame);frame.append(toolbar,pre);
    });
    $$('figure fh-app-screen',content).forEach(screen=>{
      const caption=screen.closest('figure').querySelector('figcaption')?.textContent || screen.getAttribute('aria-label');
      const button=document.createElement('button'); button.type='button'; button.className='image-button screen-example-button';
      button.dataset.expandScreen=screen.getAttribute('variant'); button.dataset.caption=caption;
      button.setAttribute('aria-label',t('zoom')+' '+(screen.getAttribute('aria-label') || caption));
      screen.before(button); button.append(screen);
      const indicator=document.createElement('span');indicator.className='zoom-indicator';indicator.innerHTML=icon('zoom');button.append(indicator);
    });
    $$('a[href^="https://"]',content).forEach(a=>{a.target='_blank';a.rel='noopener noreferrer';});
  }

  function setupReveal() {
    if(revealObserver)revealObserver.disconnect();
    document.documentElement.classList.remove('reveal-ready');
    if(reducedMotion.matches || !('IntersectionObserver' in window))return;
    document.documentElement.classList.add('reveal-ready');
    revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target);}});
    },{rootMargin:'0px 0px 90px 0px',threshold:0});
    $$('.guide-section').forEach(section=>{
      if(section.getBoundingClientRect().top<window.innerHeight+100)section.classList.add('is-visible');
      else revealObserver.observe(section);
    });
  }

  function renderContent() {
    const content=window.FH_CONTENT && window.FH_CONTENT[language];
    translateChrome();
    if(!content){$('#guide-content').innerHTML=`<p class="note">${t('missingContent')}</p>`;return;}
    sections=content.sections;
    $('#guide-content').innerHTML=sections.map(section=>`<section id="${section.id}" class="guide-section" tabindex="-1" aria-labelledby="heading-${section.id}"><h2 id="heading-${section.id}">${escapeHtml(section.title)}<a class="section-link" href="#${section.id}" aria-label="${t('sectionLink')}">#</a></h2>${section.intro?`<p class="section-intro">${escapeHtml(section.intro)}</p>`:''}${section.html}</section>`).join('');
    const nav=navMarkup(sections);$('#desktop-contents').innerHTML=nav;$('#mobile-contents').innerHTML=nav;
    enhanceContent();
    document.querySelectorAll('.mem-planner').forEach(prepareMemoryPlanner);
    searchIndex=sections.map(section=>{
      const doc=document.createElement('div');doc.innerHTML=section.html;
      const text=(section.intro+' '+doc.textContent).replace(/\s+/g,' ').trim();
      return {...section,text,searchText:(section.title+' '+section.nav+' '+text).toLocaleLowerCase(language).replace(/ё/g,'е')};
    });
    activeSection='';
    setupReveal();
    readingGeometry=null;
    readingResize.disconnect();
    [$('#guide'),$('.hero'),...$$('.guide-section')].filter(Boolean).forEach(node=>readingResize.observe(node));
    updateReading();
  }

  function setLanguage(value,persist=true) {
    if(!validLanguage(value))return;
    const current=window.scrollY>$('#guide').offsetTop-120 ? (activeSection||location.hash.slice(1)) : '';
    language=value;
    if(persist && !safeWrite('fh-guide-lang',value))toast(STRINGS[value].preferencesSession);
    try{const url=new URL(location.href);url.searchParams.set('lang',value);history.replaceState(null,'',url);}catch(_){}
    closeDialogs();
    renderContent();
    setTheme(theme,false);
    if(current)requestAnimationFrame(()=>scrollToSection(current,false,false));
  }

  function syncDialogScroll() {
    document.body.style.overflow=startupActive || $('dialog[open]')?'hidden':'';
  }

  function closeDialog(dialog,immediate=false) {
    if(dialog.id==='startup-settings' && startupActive && !startupSaving)return Promise.resolve(false);
    if(!dialog.open && !dialog.hasAttribute('open'))return Promise.resolve(true);
    return exitOverlay(dialog,()=>{
      if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');
      syncDialogScroll();
    },immediate);
  }

  function openDialog(id) {
    if(startupActive && id!=='startup-settings')return;
    const dialog=document.getElementById(id);if(!dialog)return;
    navigationTicket++;
    closePreference();
    // A replacement dialog takes focus immediately; stale exits cannot close it later.
    $$('dialog[open]').filter(other=>other!==dialog).forEach(other=>closeDialog(other,true));
    cancelExit(dialog);
    if(!dialog.open && !dialog.hasAttribute('open')){
      if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    }
    syncDialogScroll();
    if(id==='search-dialog'){
      $('#search-input').value='';renderSearch();
      requestAnimationFrame(()=>{if(dialog.open && !dialog.classList.contains('is-closing'))$('#search-input').focus();});
    }
  }

  function closeDialogs(immediate=false) {
    const closing=$$('dialog[open]').map(dialog=>closeDialog(dialog,immediate));
    if(!closing.length)syncDialogScroll();
    return Promise.all(closing).then(results=>results.every(Boolean));
  }

  function scrollToSection(id,smooth=true,push=true) {
    if(startupActive)return;
    const target=document.getElementById(id);if(!target)return;
    const ticket=++navigationTicket;
    const navigate=()=>{
      if(ticket!==navigationTicket || !target.isConnected)return;
      if(push){try{history.pushState(null,'',`#${encodeURIComponent(id)}`);}catch(_){location.hash=id;}}
      target.classList.add('is-visible');
      target.scrollIntoView({behavior:smooth&&!reducedMotion.matches?'smooth':'auto',block:'start'});
      if(target.hasAttribute('tabindex'))target.focus({preventScroll:true});
      setActive(id==='router-check'||id==='router-memory'?'install':id);
    };
    // Native dialogs keep the page inert until close, so focus follows their exit.
    if($('dialog[open]'))closeDialogs().then(closed=>{if(closed)navigate();});
    else navigate();
  }

  function releaseStartup() {
    startupActive=false;startupSaving=false;
    clearTimeout(window.__fhBootFailsafe);
    clearTimeout(startupReadyTimer);
    const shell=$('#site-shell');
    if(shell){shell.inert=false;shell.removeAttribute('aria-busy');}
    const preloader=$('#startup-preloader');
    if(preloader){preloader.hidden=true;preloader.inert=true;preloader.setAttribute('aria-hidden','true');}
    document.documentElement.dataset.startup='ready';
    const dialog=$('#startup-settings');
    if(dialog)closeDialog(dialog,true);
    syncDialogScroll();updateHeroMotion();
  }

  async function beginStartup() {
    if(!startupActive){releaseStartup();return;}
    const shell=$('#site-shell'),preloader=$('#startup-preloader'),dialog=$('#startup-settings');
    if(!shell || !preloader || !dialog || !$('#startup-save')){releaseStartup();return;}
    shell.inert=true;shell.setAttribute('aria-busy','true');
    document.documentElement.dataset.startup='loading';
    preloader.removeAttribute('aria-hidden');
    syncDialogScroll();updateHeroMotion();
    if(document.documentElement.dataset.appLaunch==='true'){
      const text={en:'LOADING DATA',ru:'ЗАГРУЗКА ДАННЫХ',ar:'تحميل البيانات',de:'DATEN WERDEN GELADEN',es:'CARGANDO DATOS',fr:'CHARGEMENT DES DONNÉES',ja:'データを読み込み中','zh-CN':'正在加载数据'};
      const label=preloader.querySelector('.startup-loading-label');
      if(label){label.textContent=text[language]||text.en;label.lang=language;label.dir=language==='ar'?'rtl':'ltr';}
    }
    const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
    const painted=new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const minimum=painted.then(()=>wait(1300));
    const fonts=document.fonts?.ready || Promise.resolve();
    const logos=$$('img',preloader).map(img=>typeof img.decode==='function'?Promise.resolve().then(()=>img.decode()).catch(()=>{}):Promise.resolve());
    let assetsTimeout;
    const assets=Promise.race([
      Promise.all([fonts,...logos]).catch(()=>{}),
      new Promise(resolve=>{assetsTimeout=setTimeout(resolve,1800);})
    ]).finally(()=>clearTimeout(assetsTimeout));
    try{
      await Promise.all([minimum,assets]);
      if(window.__fhBootFailed || !startupActive){releaseStartup();return;}
      if(document.documentElement.dataset.skipStartupSettings==='true'){releaseStartup();return;}
      document.documentElement.dataset.startup='settings';
      preloader.setAttribute('aria-hidden','true');
      openDialog('startup-settings');
      clearTimeout(window.__fhBootFailsafe);
      requestAnimationFrame(()=>$('#startup-language-trigger')?.focus({preventScroll:true}));
    }catch(_){releaseStartup();}
  }

  function previewStartupLanguage(value) {
    if(!startupActive || startupSaving || !validLanguage(value))return;
    language=value;
    renderContent();setTheme(theme,false);
  }

  async function saveStartup() {
    if(!startupActive || startupSaving || document.documentElement.dataset.startup!=='settings')return;
    startupSaving=true;
    const save=$('#startup-save');save.disabled=true;
    closePreference(false,true);
    const languageSaved=safeWrite('fh-guide-lang',language);
    const themeSaved=saveAppearance();
    try{const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);}catch(_){}
    const closed=await closeDialog($('#startup-settings'));
    if(!closed){startupSaving=false;save.disabled=false;return;}
    startupActive=false;
    const shell=$('#site-shell'),preloader=$('#startup-preloader');
    document.documentElement.dataset.startup='revealing';
    shell.inert=false;shell.removeAttribute('aria-busy');
    preloader.inert=true;preloader.setAttribute('aria-hidden','true');
    syncDialogScroll();updateHeroMotion();
    if(!languageSaved || !themeSaved)toast(t('preferencesSession'));
    const ticket=++navigationTicket;
    requestAnimationFrame(()=>{
      if(ticket===navigationTicket && !openPreference && !$('dialog[open]'))$('#hero-title')?.focus({preventScroll:true});
    });
    const finish=()=>{
      if(document.documentElement.dataset.startup!=='revealing')return;
      document.documentElement.dataset.startup='ready';
      preloader.hidden=true;save.disabled=false;startupSaving=false;
      if(location.hash && ticket===navigationTicket)scrollToSection(decodeURIComponent(location.hash.slice(1)),false,false);
    };
    const duration=getComputedStyle(document.documentElement).getPropertyValue('--startup-reveal-duration').trim();
    const parsed=parseFloat(duration)*(duration.endsWith('ms')?1:1000);
    const delay=Number.isFinite(parsed)?Math.max(0,Math.min(parsed,1500)):700;
    if(reducedMotion.matches || !delay)finish();else startupReadyTimer=setTimeout(finish,delay);
  }

  function setActive(id) {
    if(id===activeSection)return;
    activeSection=id;
    $$('.toc-link').forEach(link=>{if(link.getAttribute('href')===`#${id}`)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
    const section=sections.find(item=>item.id===id);
    $('#mobile-current-section').textContent=section?section.nav:t('contents');
  }

  function syncHeaderLayout() {
    const desktop=desktopNavigation.matches;
    const sidebarCollapsed=desktop && layout.sidebarCollapsed==='true';
    const mobileCollapsed=!desktop && layout.mobileHeaderCollapsed==='true';
    const collapsed=sidebarCollapsed || (headerOverride ?? (headerScrolled || mobileCollapsed));
    const logoControlsSidebar=desktop && (sidebarCollapsed || !collapsed);
    const logoLabel=logoControlsSidebar ? 'guideNavigation' : 'siteControls';
    if(collapsed && openPreference && headerActions.contains(document.getElementById(openPreference)))closePreference(false,true);
    const focused=document.activeElement;
    if((collapsed && headerActions.contains(focused)) ||
      (sidebarCollapsed && (sidebar.contains(focused) || focused===sidebarToggle || focused===headerTitleToggle))){
      headerToggle.focus({preventScroll:true});
    }
    layout.headerCollapsed=String(collapsed);
    headerActions.inert=collapsed;
    headerToggle.dataset.i18nAria=logoLabel;
    headerToggle.setAttribute('aria-label',t(logoLabel));
    headerToggle.setAttribute('aria-controls',logoControlsSidebar?'guide-sidebar':'header-actions');
    headerToggle.setAttribute('aria-expanded',String(logoControlsSidebar ? !sidebarCollapsed : !collapsed));
    headerTitleToggle.setAttribute('aria-expanded',String(!sidebarCollapsed));
    sidebarToggle.setAttribute('aria-expanded',String(!sidebarCollapsed));
  }

  function toggleHeader() {
    const collapsed=layout.headerCollapsed==='true';
    if(desktopNavigation.matches){
      if(!collapsed || layout.sidebarCollapsed==='true'){
        toggleSidebar();
        return;
      }
      headerOverride=false;
    }else{
      if(headerScrolled)headerOverride=!collapsed;
      layout.mobileHeaderCollapsed=String(!collapsed);
      safeWrite('fh-guide-header-collapsed',layout.mobileHeaderCollapsed);
    }
    syncHeaderLayout();
  }

  function toggleSidebar() {
    layout.sidebarCollapsed=String(layout.sidebarCollapsed!=='true');
    safeWrite('fh-guide-sidebar-collapsed',layout.sidebarCollapsed);
    headerOverride=null;
    syncHeaderLayout();
    updateReading();
  }

  syncHeaderLayout();
  desktopNavigation.addEventListener('change',()=>{headerOverride=null;syncHeaderLayout();updateReading();});

  function updateReading({pageScrolled=false}={}) {
    const scrolled=window.scrollY>=compactScrollThreshold;
    if(scrolled!==headerScrolled || (pageScrolled && desktopNavigation.matches && headerOverride!==null)){
      headerScrolled=scrolled;
      headerOverride=null;
      syncHeaderLayout();
    }
    const guide=$('#guide');if(!guide)return;
    const y=window.scrollY, height=window.innerHeight;
    if(!readingGeometry){
      const box=guide.getBoundingClientRect();
      const points=$$('.guide-section',guide).map(node=>({id:node.id,top:node.getBoundingClientRect().top+y}));
      readingGeometry={start:box.top+y-100,bottom:box.bottom+y,points};
    }
    const {start,bottom,points}=readingGeometry;
    const progress=Math.max(0,Math.min(1,(y-start)/Math.max(1,bottom-height-start)));
    $('#reading-progress-fill').style.transform=`scaleX(${progress})`;
    $('.mobile-reader-tools').classList.toggle('visible',y>start-60);
    let current=points[0]?.id||'';
    for(const section of points){
      if(section.top>y+height*.35)break;
      current=section.id;
    }
    setActive(current);
  }

  function markedText(text,query) {
    if(!query)return escapeHtml(text);
    const at=text.toLocaleLowerCase(language).replace(/ё/g,'е').indexOf(query);
    if(at<0)return escapeHtml(text);
    return `${escapeHtml(text.slice(0,at))}<mark>${escapeHtml(text.slice(at,at+query.length))}</mark>${escapeHtml(text.slice(at+query.length))}`;
  }

  function renderSearch() {
    const query=$('#search-input').value.trim().slice(0,120).toLocaleLowerCase(language).replace(/ё/g,'е');
    const matches=searchIndex.filter(item=>!query||item.searchText.includes(query));
    $('#search-status').textContent=query?(matches.length?`${t('results')} ${matches.length}`:t('searchEmpty')):t('searchHint');
    $('#search-results').innerHTML=matches.map(item=>{
      const at=item.text.toLocaleLowerCase(language).replace(/ё/g,'е').indexOf(query);
      const start=query&&at>65?at-65:0;
      const snippet=(start?'…':'')+item.text.slice(start,start+185)+(item.text.length>start+185?'…':'');
      return `<a class="search-result" href="#${item.id}"><strong>${markedText(item.nav,query)}</strong><p>${markedText(snippet,query)}</p></a>`;
    }).join('');
  }

  async function copyCode(button) {
    const code=codeBlocks[Number(button.dataset.copyCode)];if(typeof code!=='string')return;
    let copied=false;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(code);copied=true;}}catch(_){}
    if(!copied){
      const field=document.createElement('textarea');field.value=code;field.style.cssText='position:fixed;left:-9999px;top:0';field.setAttribute('readonly','');document.body.append(field);field.select();
      try{copied=document.execCommand('copy');}catch(_){}field.remove();button.focus({preventScroll:true});
    }
    if(!copied){toast(t('copyFailed'));return;}
    button.innerHTML=`${icon('check')}<span>${t('copied')}</span>`;
    setTimeout(()=>{if(button.isConnected)button.innerHTML=`${icon('copy')}<span>${t('copy')}</span>`;},2200);
  }

  document.addEventListener('click',event=>{
    if(event.target.closest('.header-toggle')){toggleHeader();return;}
    if(event.target.closest('.header-title-toggle,.sidebar-toggle')){toggleSidebar();return;}
    if(event.target.closest('#startup-save')){saveStartup();return;}
    const startupLanguage=event.target.closest('[data-startup-language]');
    if(startupLanguage){closePreference(true);previewStartupLanguage(startupLanguage.dataset.startupLanguage);return;}
    const startupTheme=event.target.closest('[data-startup-theme]');
    if(startupTheme){closePreference(true);if(startupActive && !startupSaving)selectAppearance(startupTheme.dataset.startupTheme,false);return;}

    const languageButton=event.target.closest('[data-language]');
    if(languageButton){closePreference(true);setLanguage(languageButton.dataset.language);return;}
    const choice=event.target.closest('[data-palette-choice],[data-set-theme]');
    if(choice){closePreference(true);selectAppearance(choice.dataset.paletteChoice || choice.dataset.setTheme,true);return;}
    const preferenceTrigger=event.target.closest('[data-dropdown]');
    if(preferenceTrigger){if(openPreference===preferenceTrigger.dataset.dropdown)closePreference(true);else openPreferenceMenu(preferenceTrigger.dataset.dropdown);return;}
    const languageShortcut=event.target.closest('[data-language-shortcut]');
    if(languageShortcut){openPreferenceMenu('language-menu',languageShortcut);return;}
    if(openPreference && !event.target.closest('.preference-menu'))closePreference();
    const opener=event.target.closest('[data-open]');
    if(opener){openDialog(opener.dataset.open);return;}
    const closer=event.target.closest('[data-close]');
    if(closer){closeDialogs();return;}
    const copy=event.target.closest('[data-copy-code]');
    if(copy){copyCode(copy);return;}
    const preview=event.target.closest('[data-expand-screen]');
    if(preview){
      const screen=document.createElement('fh-app-screen');
      screen.setAttribute('variant',preview.dataset.expandScreen);screen.setAttribute('aria-label',preview.dataset.caption);
      $('#expanded-screen').replaceChildren(screen);$('#image-caption').textContent=preview.dataset.caption;
      openDialog('image-dialog');return;
    }
    const anchor=event.target.closest('a[href^="#"]');
    if(anchor && event.button===0 && !event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){const id=decodeURIComponent(anchor.hash.slice(1));if(document.getElementById(id)){event.preventDefault();scrollToSection(id);}}
  });
  $$('dialog').forEach(dialog=>{
    dialog.addEventListener('close',()=>{if(!dialog.open){cancelExit(dialog);if(dialog.id==='image-dialog')$('#expanded-screen').replaceChildren();}syncDialogScroll();});
    dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog(dialog);});
    dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){closeDialogs();}});
  });
  $('#search-input').addEventListener('input',renderSearch);
  document.addEventListener('focusin',event=>{
    if(openPreference && !document.getElementById(openPreference).contains(event.target) && event.target!==$(`[data-dropdown="${openPreference}"]`))closePreference();
  });
  document.addEventListener('keydown',event=>{
    const trigger=event.target.closest('[data-dropdown]');
    if(trigger && ['ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();openPreferenceMenu(trigger.dataset.dropdown,trigger,event.key==='ArrowUp'?'last':'first');return;
    }
    if(openPreference){
      const menu=document.getElementById(openPreference);
      const choices=$$('[role="menuitemradio"]',menu);
      const current=choices.indexOf(document.activeElement);
      if(event.key==='Escape'){event.preventDefault();closePreference(true);return;}
      if(event.key==='Tab'){closePreference(true);return;}
      if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();
        const index=event.key==='Home'?0:event.key==='End'?choices.length-1:(current+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
        choices[index]?.focus({preventScroll:true});keepPreferenceVisible(choices[index],menu);return;
      }
    }
    if(event.key==='/' &&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!$('dialog[open]')&&!event.target.matches('input,textarea,[contenteditable=true]')){event.preventDefault();openDialog('search-dialog');}
  });
  window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(()=>{updateReading({pageScrolled:true});scrollQueued=false;});}},{passive:true});
  window.addEventListener('resize',()=>updateReading(),{passive:true});
  window.addEventListener('storage',event=>{
    if (['fh-guide-theme','fh-guide-palette','fh-guide-accent'].includes(event.key)) {
      try {
        const value=localStorage.getItem('fh-guide-theme'), id=localStorage.getItem('fh-guide-palette');
        const accent=localStorage.getItem('fh-guide-accent'), named=appearances.find(item=>item.name && item.id===id);
        if (named && value!=='night') layout.palette=id; else delete layout.palette;
        if (layout.palette && ['mint','gold','coral','blue'].includes(accent)) layout.accent=accent; else delete layout.accent;
        setTheme(layout.palette ? named.base : value,false);
      } catch (_) {}
    }
    if(event.key==='fh-guide-lang'&&validLanguage(event.newValue)&&event.newValue!==language)setLanguage(event.newValue,false);
    if(event.key==='fh-guide-header-collapsed'){
      layout.mobileHeaderCollapsed=String(event.newValue==='true');
      if(!desktopNavigation.matches)headerOverride=null;
      syncHeaderLayout();
    }
    if(event.key==='fh-guide-sidebar-collapsed'){layout.sidebarCollapsed=String(event.newValue==='true');syncHeaderLayout();updateReading();}
  });
  window.addEventListener('popstate',()=>{const lang=new URLSearchParams(location.search).get('lang');if(validLanguage(lang)&&lang!==language){language=lang;renderContent();setTheme(theme,false);}if(location.hash)scrollToSection(decodeURIComponent(location.hash.slice(1)),false,false);else window.scrollTo({top:0,behavior:'auto'});});
  const heroMedia=$('.hero-media');
  let heroVisible=true;
  function updateHeroMotion() {
    if(heroMedia)heroMedia.dataset.motion=startupActive || document.hidden || reducedMotion.matches || !heroVisible?'paused':'running';
  }
  if(heroMedia){
    const bounds=heroMedia.getBoundingClientRect();
    heroVisible=bounds.bottom>0 && bounds.top<window.innerHeight && bounds.width>0 && bounds.height>0;
    if('IntersectionObserver' in window){
      const orbitObserver=new IntersectionObserver(entries=>{
        heroVisible=entries[0].isIntersecting;updateHeroMotion();
      },{threshold:0});
      orbitObserver.observe(heroMedia);
    }
    updateHeroMotion();
  }
  document.addEventListener('visibilitychange',updateHeroMotion);
  window.addEventListener('fh-startup-failed',releaseStartup);
  reducedMotion.addEventListener?.('change',()=>{
    if(reducedMotion.matches)[...pendingExits.values()].forEach(pending=>pending.finish());
    setupReveal();updateHeroMotion();
  });

  renderLanguageOptions();
  renderStartupOptions();
  renderContent();
  setTheme(theme,false);
  if(startupActive)beginStartup().catch(releaseStartup);
  else{
    releaseStartup();
    if(validLanguage(queryLanguage))safeWrite('fh-guide-lang',queryLanguage);
    if(location.hash)requestAnimationFrame(()=>scrollToSection(decodeURIComponent(location.hash.slice(1)),false,false));
  }
})();
