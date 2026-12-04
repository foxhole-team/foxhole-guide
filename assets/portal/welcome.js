const WIDTH = 252, HEIGHT = 280, CELLS = 12, FRAMES = 178, FRAME_MS = 40;
const ORANGE = [240, 122, 20];
const preference = matchMedia('(prefers-reduced-motion: reduce)');

function rgb(css) {
  const context = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  context.fillStyle = css.trim();
  context.fillRect(0, 0, 1, 1);
  return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
}

async function decodedImage(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

async function image(sheet, role, signal, embeddedFrames) {
  const name = 'entrance-' + sheet + '-' + role + '.webp';
  if (embeddedFrames) {
    const uri = embeddedFrames[name];
    if (typeof uri !== 'string' || !uri.startsWith('data:image/webp;base64,')) {
      throw new Error('Embedded portal artwork unavailable');
    }
    return decodedImage(uri);
  }
  const response = await fetch(new URL('frames/' + name, import.meta.url), {signal});
  if (!response.ok) throw new Error('Portal artwork unavailable');
  const objectUrl = URL.createObjectURL(await response.blob());
  try {
    return await decodedImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function pixels(img) {
  const buffer = document.createElement('canvas');
  buffer.width = img.width;
  buffer.height = img.height;
  const ctx = buffer.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height).data;
}

async function decode(sheet, tint, highlight, signal, embeddedFrames) {
  const original = tint.every((c, i) => c === ORANGE[i] && highlight[i] === c);
  const roles = original ? ['art'] : ['art', 'material', 'weight'];
  const sources = await Promise.all(roles.map(role => image(sheet, role, signal, embeddedFrames)));
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const [art, material, weight] = sources.map(pixels);
  const atlas = document.createElement('canvas');
  atlas.width = WIDTH * 4;
  atlas.height = HEIGHT * 3;
  const ctx = atlas.getContext('2d');
  const frame = ctx.createImageData(WIDTH, HEIGHT);
  const bytes = WIDTH * 4;
  for (let cell = 0; cell < CELLS; cell++) {
    for (let y = 0; y < HEIGHT; y++) {
      const src = (y * CELLS + cell) * bytes, dst = y * bytes;
      frame.data.set(art.subarray(src, src + bytes), dst);
      if (!weight) continue;
      for (let x = 0; x < bytes; x += 4) {
        const p = src + x;
        if (!weight[p + 3]) continue;
        const a = weight[p], b = weight[p + 1];
        for (let k = 0; k < 3; k++) {
          const neutral = material[p + 3] ? material[p + k] : art[p + k] - Math.round((a + b) * ORANGE[k] / 255);
          frame.data[dst + x + k] = neutral + Math.round((a * tint[k] + b * highlight[k]) / 255);
        }
      }
    }
    ctx.putImageData(frame, cell % 4 * WIDTH, Math.floor(cell / 4) * HEIGHT);
  }
  return atlas;
}

export async function play(embeddedFrames = null) {
  const root = document.documentElement;
  if (root.dataset.appLaunch === 'true' || preference.matches || !root.hasAttribute('data-welcome-portal')) return;
  const stage = document.getElementById('welcome-portal');
  const ctx = stage?.getContext('2d');
  if (!ctx) return;
  const style = getComputedStyle(root);
  const tint = rgb(style.getPropertyValue('--accent'));
  const highlight = rgb(style.getPropertyValue('--accent-hover'));
  const fence = new AbortController();
  const cache = new Map();
  let raf = 0, previous, elapsed = 0, shown = -1, stopped = false, resume;
  const finished = new Promise(resolve => { resume = resolve; });
  const stop = () => {
    if (stopped) return;
    stopped = true;
    fence.abort();
    cancelAnimationFrame(raf);
    resume();
  };
  const reduced = () => { if (preference.matches) stop(); };
  const sheetFor = index => {
    if (!cache.has(index)) {
      const entry = {atlas: null};
      cache.set(index, entry);
      entry.ready = decode(index, tint, highlight, fence.signal, embeddedFrames)
        .then(atlas => { entry.atlas = atlas; }).catch(stop);
    }
    return cache.get(index);
  };
  const tick = now => {
    if (stopped || document.hidden) return;
    const step = previous === undefined ? 0 : Math.min(80, now - previous);
    previous = now;
    const next = Math.min(FRAMES - 1, Math.floor((elapsed + step) / FRAME_MS));
    const index = Math.floor(next / CELLS), cell = next % CELLS;
    const entry = sheetFor(index);
    if (entry.atlas) {
      elapsed += step;
      if (shown !== next) {
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        ctx.drawImage(entry.atlas, cell % 4 * WIDTH, Math.floor(cell / 4) * HEIGHT, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
        shown = next;
      }
      if (index < Math.floor((FRAMES - 1) / CELLS)) sheetFor(index + 1);
      cache.delete(index - 1);
    }
    if (elapsed >= FRAMES * FRAME_MS) stop();
    else raf = requestAnimationFrame(tick);
  };
  const focus = () => {
    previous = undefined;
    cancelAnimationFrame(raf);
    if (!stopped && !document.hidden) raf = requestAnimationFrame(tick);
  };
  window.addEventListener('pagehide', stop, {once: true});
  window.addEventListener('fh-startup-failed', stop, {once: true});
  document.addEventListener('visibilitychange', focus);
  preference.addEventListener('change', reduced);
  try {
    await sheetFor(0).ready;
    if (!stopped) {
      root.dataset.welcomePortal = 'playing';
      stage.hidden = false;
      try { localStorage.setItem('fh-guide-portal-seen', '1'); } catch (_) {
        try { sessionStorage.setItem('fh-guide-portal-seen', '1'); } catch (_) {}
      }
      focus();
      await finished;
    }
  } finally {
    stop();
    cache.clear();
    stage.hidden = true;
    delete root.dataset.welcomePortal;
    document.removeEventListener('visibilitychange', focus);
    window.removeEventListener('pagehide', stop);
    window.removeEventListener('fh-startup-failed', stop);
    preference.removeEventListener('change', reduced);
  }
}
