const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');

if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? '关闭导航' : '打开导航');
    nav.classList.toggle('is-open', isOpen);
  });

  nav.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', '打开导航');
    });
  });
}

const sectionIds = ['susi', 'decathlon', 'more', 'creator', 'experience', 'contact'];
const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
const sectionLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];

if ('IntersectionObserver' in window && sections.length) {
  const observer = new IntersectionObserver((entries) => {
    const current = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    sectionLinks.forEach((link) => {
      if (link.getAttribute('href') === `#${current.target.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-18% 0px -65% 0px', threshold: [0, 0.2, 0.5, 0.8] });
  sections.forEach((section) => observer.observe(section));
}

const progress = document.querySelector('.reading-progress > span');
if (progress) {
  let progressPending = false;
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.transform = `scaleX(${ratio})`;
    progressPending = false;
  };
  const requestProgressUpdate = () => {
    if (progressPending) return;
    progressPending = true;
    window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', requestProgressUpdate, { passive: true });
  window.addEventListener('resize', requestProgressUpdate);
  updateProgress();
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const waterfall = document.querySelector('.waterfall');
const waterfallTiles = waterfall
  ? [...waterfall.querySelectorAll('.waterfall-set:not([aria-hidden="true"]) .waterfall-tile')].map((tile) => tile.cloneNode(true))
  : [];

const waterfallColumnCount = () => {
  if (window.matchMedia('(min-width: 1440px)').matches) return 5;
  if (window.matchMedia('(min-width: 1100px)').matches) return 4;
  if (window.matchMedia('(min-width: 800px)').matches) return 3;
  return 2;
};

const renderWaterfall = () => {
  if (!waterfall || !waterfallTiles.length) return;
  const count = waterfallColumnCount();
  const buckets = Array.from({ length: count }, () => []);
  waterfallTiles.forEach((tile, index) => buckets[index % count].push(tile.cloneNode(true)));

  const fragment = document.createDocumentFragment();
  const durations = [132, 148, 138, 156, 144];
  buckets.forEach((tiles, index) => {
    const column = document.createElement('div');
    column.className = 'waterfall-column';
    column.style.setProperty('--flow-duration', `${durations[index]}s`);

    const track = document.createElement('div');
    track.className = 'waterfall-track';
    const originalSet = document.createElement('div');
    originalSet.className = 'waterfall-set';
    tiles.forEach((tile) => {
      tile.tabIndex = 0;
      originalSet.append(tile);
    });

    const duplicateSet = originalSet.cloneNode(true);
    duplicateSet.setAttribute('aria-hidden', 'true');
    duplicateSet.querySelectorAll('a').forEach((link) => { link.tabIndex = -1; });
    track.append(originalSet, duplicateSet);
    column.append(track);
    fragment.append(column);
  });

  waterfall.replaceChildren(fragment);
  waterfall.dataset.columns = String(count);
};

if (waterfall && waterfallTiles.length) {
  renderWaterfall();
  if (reduceMotion) {
    waterfall.setAttribute('tabindex', '0');
    waterfall.setAttribute('role', 'region');
    waterfall.setAttribute('aria-label', '溯思品牌与课程内容作品，可纵向滚动浏览');
  }

  let waterfallResizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(waterfallResizeTimer);
    waterfallResizeTimer = window.setTimeout(() => {
      if (waterfall.dataset.columns !== String(waterfallColumnCount())) renderWaterfall();
    }, 140);
  }, { passive: true });
}
const revealTargets = document.querySelectorAll(
  '.hero-copy, .hero-aside, .number-card, .section-intro, .case-block, .block-heading, .need-grid article, .ratio-panel, .diagram-card, .action-list li, .campaign-card, .sop-feature, .optimize-grid article, .waterfall-column, .category-card, .category-image, .result-statement, .egypt-case, .egypt-header, .egypt-prototype-block, .egypt-art-tile, .egypt-gallery-block, .palette-gallery, .palette-tile, .creator-project-header, .creator-case, .timeline article, .about-section'
);
if (!reduceMotion && 'IntersectionObserver' in window && revealTargets.length) {
  document.documentElement.classList.add('motion-ready');
  revealTargets.forEach((element, index) => {
    element.classList.add('reveal');
    element.style.setProperty('--reveal-delay', `${(index % 4) * 60}ms`);
  });
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
  revealTargets.forEach((element) => revealObserver.observe(element));
}

// Images remain local for the preview; this fallback also covers older Project Storage links.
document.addEventListener('error', (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.src.includes('/manus-storage/')) return;
  if (image.dataset.localFallback) return;

  const storedName = decodeURIComponent(image.src.split('/').pop() || '');
  const localName = storedName.replace(/_[a-f0-9]{8}(?=\.[^.]+$)/i, '');
  let localPath = null;
  if (localName.endsWith('.svg')) localPath = `assets/diagrams/${localName}`;
  else if (/^(brand-|course-)/.test(localName)) localPath = `assets/portfolio/susi/${localName}`;
  else if (/^(water|running|cycling)\./.test(localName)) localPath = `assets/portfolio/decathlon/${localName}`;
  else if (/^(background|mockup|prototype-|palette-|ui-)/.test(localName)) localPath = `assets/portfolio/egypt/${localName}`;
  if (!localPath) return;

  image.dataset.localFallback = 'true';
  image.src = localPath;
}, true);

const imageViewer = document.querySelector('#image-viewer');
const viewerImage = document.querySelector('#image-viewer-image');
const viewerScroll = document.querySelector('.image-viewer-scroll');
const viewerCaption = document.querySelector('#image-viewer-caption');
const viewerClose = document.querySelector('.image-viewer-close');

if (imageViewer && viewerImage && viewerScroll && viewerCaption) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-viewer]');
    if (!link) return;
    event.preventDefault();

    const thumbnail = link.querySelector('img');
    viewerImage.src = link.href;
    viewerImage.alt = thumbnail?.alt || link.dataset.caption || '';
    viewerCaption.textContent = link.dataset.caption || thumbnail?.alt || '';
    viewerScroll.scrollTop = 0;
    if (typeof imageViewer.showModal === 'function') imageViewer.showModal();
    else imageViewer.setAttribute('open', '');
  });

  viewerClose?.addEventListener('click', () => imageViewer.close());
  imageViewer.addEventListener('click', (event) => {
    if (event.target === imageViewer) imageViewer.close();
  });
  imageViewer.addEventListener('close', () => {
    viewerImage.removeAttribute('src');
    viewerImage.alt = '';
    viewerCaption.textContent = '';
    viewerScroll.scrollTop = 0;
  });
}


// 全站固定的 WebGL 点阵场：透视投影形成有高度的起伏面，鼠标在面上激起三维波纹。
// 首页上半部运营词组跟随同一指针受力，以弹簧阻尼回到各自锚点。
(() => {
  const canvas = document.querySelector('.global-dot-field');
  const hero = document.querySelector('.hero');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const orbitWords = [...document.querySelectorAll('.hero-orbit-word')].map((element, index) => ({
    element, index, x: 0, y: 0, vx: 0, vy: 0, angle: element.dataset.angle || '0deg',
    // 每个词在“纸面”上有自己的纵深，整层摆动时形成视差
    depth: ((index * 37) % 9 - 4) * 42,
  }));
  const pointer = { x: 0.5, y: 0.5, active: false };
  let ctx = null;
  let dots = [];
  let fieldW = 1;
  let fieldH = 1;
  let dotSprite = null;
  let pixelRatio = 1;
  let frame = 0;
  // —— 仿参考站（three.js 墨点纸面）的场参数 ——
  const CAM_BASE = { x: 0, y: 5.6, z: 12.5 };
  const LOOK_AT = { x: 0, y: 0, z: -2.5 };
  const FOV_TAN = Math.tan((46 / 2) * Math.PI / 180);
  const GRID = { W: 34, D: 30, z0: 7 };
  const camOff = { x: 0, y: 0, z: 0 };
  const mouseWorld = { x: 999, z: 999, on: 0, ready: false };
  const RIPPLE_MAX = 5;
  const ripples = [];
  let hotSprite = null;
  let lastTime = 0;
  const plane = { yaw: 0, pitch: 0 };

  if (canvas) {
    ctx = canvas.getContext('2d', { alpha: true });
  }

  // 词层从首屏里提出来，挂到 body 上做固定在视口的“纸面”，滚动时始终在场
  const orbitField = document.querySelector('.hero-orbit-words');
  if (orbitField && orbitField.parentElement !== document.body) {
    document.body.appendChild(orbitField);
  }

  const DOT_RGB = [122, 20, 15];

  const resize = () => {
    if (!canvas || !ctx) return;
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    pixelRatio = 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    fieldW = width;
    fieldH = height;
    // 照搬参考站：34 x 24 的纸面网格，(i, j) 均匀铺开 + 0.08 抖动
    const small = width < 760;
    const COLS = small ? 96 : 170;
    const ROWS = small ? 68 : 112;
    const W = GRID.W;
    const D = GRID.D;
    dots = new Array(COLS * ROWS);
    let index = 0;
    for (let j = 0; j < ROWS; j += 1) {
      for (let i = 0; i < COLS; i += 1) {
        const seedA = ((i * 73 + j * 151 + 19) % 997) / 997;
        const seedB = ((i * 149 + j * 61 + 3) % 907) / 907;
        const seedC = ((i * 37 + j * 211 + 7) % 811) / 811;
        const x = (i / (COLS - 1) - 0.5) * W + (seedA - 0.5) * 0.08;
        const z = (j / (ROWS - 1)) * -D + GRID.z0 + (seedB - 0.5) * 0.08;
        // 起伏三连的相位预先算好 sin/cos，逐帧只做线性组合
        dots[index] = {
          x, z,
          s1: Math.sin(x * 0.32), c1: Math.cos(x * 0.32),
          s2: Math.sin(z * 0.46 + x * 0.14), c2: Math.cos(z * 0.46 + x * 0.14),
          s3: Math.sin((x + z) * 0.85), c3: Math.cos((x + z) * 0.85),
          rand: seedC,
        };
        index += 1;
      }
    }
    dots.length = index;
    camOff.z = CAM_BASE.z + (width < height ? 4 : 0);
    mouseWorld.ready = false;
    // 圆点贴图：深红墨点 + 受热时的亮红
    const makeSprite = (rgb) => {
      const c = document.createElement('canvas');
      const size = Math.max(10, Math.round(10 * pixelRatio));
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, `rgba(${rgb},1)`);
      grad.addColorStop(0.62, `rgba(${rgb},0.92)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      g.fill();
      return c;
    };
    dotSprite = makeSprite('122,20,15');
    hotSprite = makeSprite('207,58,34');
    requestRender();
  };

  const layoutOrbitWords = () => {
    const field = document.querySelector('.hero-orbit-words');
    if (!field || !orbitWords.length) return;
    // 词层铺满整个视口（含左右留白），而不是只占内容栏
    const viewportWidth = document.documentElement.clientWidth;
    field.style.setProperty('width', `${viewportWidth}px`, 'important');
    field.style.setProperty('left', '0px', 'important');
    field.style.setProperty('right', 'auto', 'important');
    const width = field.clientWidth;
    const height = field.clientHeight;
    if (width < 1 || height < 1) return;
    const seedText = `${width}x${height}`;
    let seed = 2166136261;
    for (const char of seedText) { seed ^= char.charCodeAt(0); seed = Math.imul(seed, 16777619); }
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const placed = [];
    const scrambled = [...orbitWords].sort(() => random() - 0.5);
    const order = [...scrambled.filter((w) => w.element.classList.contains('is-chip')), ...scrambled.filter((w) => !w.element.classList.contains('is-chip'))];
    const fieldRect = field.getBoundingClientRect();

    // 落词区域：左右的整条留白 + 顶部横条（正文栏内不再落词）
    const copyEl = hero.querySelector('.hero-copy');
    const asideEl = hero.querySelector('.hero-aside');
    const titleEl = hero.querySelector('#hero-title');
    const headerEl = document.querySelector('.site-header');
    const copyRect = copyEl ? copyEl.getBoundingClientRect() : { left: fieldRect.left, right: fieldRect.left };
    const asideRect = asideEl ? asideEl.getBoundingClientRect() : { left: fieldRect.right, right: fieldRect.right };
    const titleRect = titleEl ? titleEl.getBoundingClientRect() : { top: fieldRect.top + height * 0.5 };
    const eyebrowEl = hero.querySelector('.hero-copy .eyebrow');
    const eyebrowTop = eyebrowEl ? eyebrowEl.getBoundingClientRect().top - fieldRect.top : titleRect.top - fieldRect.top - 30;
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : 0;
    const gutLeft = Math.max(0, copyRect.left - fieldRect.left);
    const gutRight = Math.max(0, asideRect.right - fieldRect.left);
    const stripTop = headerH + 10;
    const stripBottom = Math.max(stripTop + 90, Math.min(titleRect.top - fieldRect.top, eyebrowTop) - 14);
    const vw = field.clientWidth;
    const vh = field.clientHeight;
    // 窄屏（手机）没有左右留白可用：改为在标题上方整块区域做两列网格散布
    const narrow = vw < 720;
    const gridRegion = { x: 8, y: stripTop, w: vw - 16, h: Math.max(220, Math.min(stripBottom - stripTop, vh * 0.62)), grid: true };
    let regions = narrow ? [gridRegion] : [
      { x: 0, y: stripTop, w: gutLeft, h: vh - stripTop },
      { x: gutRight, y: stripTop, w: vw - gutRight, h: vh - stripTop },
      { x: gutLeft, y: stripTop, w: gutRight - gutLeft, h: stripBottom - stripTop },
    ].filter((region) => region.w > 150 && region.h > 110);
    // 窗口偏窄时左右留白不够宽，改用整块网格铺开，避免全部挤进顶部横条
    if (!narrow && regions.length < 2) regions = [gridRegion];
    const useGrid = regions.length === 1 && regions[0].grid;

    const areaSum = regions.reduce((sum, region) => sum + region.w * region.h, 0) || 1;
    const counts = regions.map((region) => Math.max(1, Math.round(order.length * (region.w * region.h) / areaSum)));
    let drift = order.length - counts.reduce((sum, n) => sum + n, 0);
    while (drift !== 0) {
      const index = drift > 0 ? counts.indexOf(Math.min(...counts)) : counts.indexOf(Math.max(...counts));
      counts[index] += drift > 0 ? 1 : -1;
      drift += drift > 0 ? -1 : 1;
    }

    // 每个区域内等间距布点：左/右留白纵向均分，顶部横条横向均分
    const slotList = (region, need, index) => {
      if (region.grid) {
        const cols = region.w >= 320 ? 3 : 2;
        const rows = Math.ceil(need / cols);
        const cellW = region.w / cols;
        const cellH = region.h / rows;
        const slots = [];
        for (let i = 0; i < need; i += 1) {
          const row = Math.floor(i / cols);
          const col = i % cols;
          slots.push({
            cx: region.x + cellW * (col + 0.5),
            cy: region.y + cellH * (row + 0.5),
            cw: cellW, ch: cellH,
          });
        }
        return slots;
      }
      const vertical = index < 2;
      const slots = [];
      const span = vertical ? region.h : region.w;
      for (let i = 0; i < need; i += 1) {
        const ratio = (i + 0.5) / need;
        slots.push(vertical
          ? { cx: region.x + region.w / 2, cy: region.y + span * ratio, cw: region.w, ch: Math.min(150, span / need) }
          : { cx: region.x + span * ratio, cy: region.y + region.h * 0.5, cw: Math.min(230, span / need), ch: region.h });
      }
      return slots;
    };


    if (useGrid) {
      // 留白不足时：多列瀑布式排布，同一列纵向累加，天然不重叠
      const region = regions[0];
      const cols = narrow ? 3 : Math.min(6, Math.max(2, Math.round(region.w / 240)));
      const colW = region.w / cols;
      const gap = narrow ? 26 : 58;
      const cursorY = new Array(cols).fill(0);
      for (const [index, word] of order.entries()) {
        const element = word.element;
        element.style.transform = 'none';
        const w = element.offsetWidth;
        const h = element.offsetHeight;
        const angle = (parseFloat(word.angle) || 0) * Math.PI / 180;
        const rw = Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle)) + 8;
        const rh = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle)) + 8;
        const col = index % cols;
        const cx = region.x + colW * (col + 0.5);
        const x = Math.round(Math.min(region.x + region.w - rw - 4, Math.max(region.x + 4, cx - rw / 2)));
        const y = Math.round(Math.min(region.y + region.h - rh - (narrow ? 0 : 84), region.y + cursorY[col]));
        cursorY[col] += rh + gap;
        element.style.setProperty('--scatter-x', `${x + (rw - w) / 2}px`);
        element.style.setProperty('--scatter-y', `${y + (rh - h) / 2}px`);
        placed.push({ x, y, right: x + rw, bottom: y + rh });
        word.x = word.y = word.vx = word.vy = 0;
      }
      return;
    }

    let cursor = 0;
    regions.forEach((region, regionIndex) => {
      for (const cell of slotList(region, counts[regionIndex], regionIndex)) {
        const word = order[cursor];
        if (!word) return;
        cursor += 1;
        const element = word.element;
        element.style.transform = 'none';
        const w = element.offsetWidth;
        const h = element.offsetHeight;
        const angle = (parseFloat(word.angle) || 0) * Math.PI / 180;
        const rw = Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle));
        const rh = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle));
        const padX = Math.max(6, (cell.cw - rw) / 2);
        const padY = Math.max(4, (cell.ch - rh) / 2);
        let chosen = null;
        for (let attempt = 0; attempt < 12; attempt += 1) {
          const margin = narrow ? 34 : 46;
          const minX = region.x + margin;
          const maxX = Math.max(minX, region.x + region.w - rw - margin);
          const minY = region.y + margin * 0.5;
          const maxY = Math.max(minY, region.y + region.h - rh - margin * 0.5);
          const x = Math.round(Math.min(maxX, Math.max(minX, cell.cx - rw / 2 + (random() - 0.5) * 2 * padX * 0.9)));
          const y = Math.round(Math.min(maxY, Math.max(minY, cell.cy - rh / 2 + (random() - 0.5) * 2 * padY * 0.9)));
          const box = { x, y, right: x + rw, bottom: y + rh };
          const clear = placed.every((other) => box.right <= other.x - 6 || box.x >= other.right + 6 || box.bottom <= other.y - 6 || box.y >= other.bottom + 6);
          if (clear) { chosen = { x: x + (rw - w) / 2, y: y + (rh - h) / 2, box, rw, rh }; break; }
        }
        if (!chosen) {
          const margin = narrow ? 34 : 46;
          const x = Math.round(Math.min(Math.max(cell.cx - rw / 2, region.x + margin), region.x + region.w - rw - margin));
          const y = Math.round(cell.cy - rh / 2);
          chosen = { x: x + (rw - w) / 2, y: y + (rh - h) / 2, box: { x, y, right: x + rw, bottom: y + rh }, rw, rh };
        }
        if (element.classList.contains('is-chip')) chosen.x = region.x + (region.w - w) / 2;
        element.style.setProperty('--scatter-x', `${chosen.x}px`);
        element.style.setProperty('--scatter-y', `${chosen.y}px`);
        placed.push(chosen.box);
        word.x = word.y = word.vx = word.vy = 0;
      }
    });
  };

  const renderWords = () => {
    if (!hero || !orbitWords.length) return;
    const fieldBounds = document.querySelector('.hero-orbit-words').getBoundingClientRect();
    const now = performance.now() * 0.001;
    const repelRadius = 280;
    for (const word of orbitWords) {
      const anchorX = fieldBounds.left + word.element.offsetLeft + word.element.offsetWidth / 2;
      const anchorY = fieldBounds.top + word.element.offsetTop + word.element.offsetHeight / 2;
      let targetX = Math.cos(now * 0.78 + word.index * 1.7) * 10;
      let targetY = Math.sin(now * 0.61 + word.index * 2.3) * 12;
      if (motionPreference.matches) {
        word.x = 0;
        word.y = 0;
        word.vx = 0;
        word.vy = 0;
        word.element.style.transform = `rotate(${word.angle})`;
        continue;
      }
      if (pointer.active) {
        const dx = anchorX - pointer.x * window.innerWidth;
        const dy = anchorY - pointer.y * window.innerHeight;
        const distance = Math.hypot(dx, dy);
        if (distance < repelRadius) {
          const angle = distance > 0.001 ? Math.atan2(dy, dx) : word.index * 2.399;
          const intensity = ((repelRadius - distance) / repelRadius) ** 2;
          const force = 88 * intensity;
          targetX = Math.cos(angle) * force;
          targetY = Math.sin(angle) * force;
        }
      }
      word.vx = (word.vx + (targetX - word.x) * 0.17) * 0.73;
      word.vy = (word.vy + (targetY - word.y) * 0.17) * 0.73;
      const nextX = word.x + word.vx;
      const nextY = word.y + word.vy;
      const left = word.element.offsetLeft + nextX;
      const top = word.element.offsetTop + nextY;
      const collides = orbitWords.some((other) => {
        if (other === word) return false;
        const otherLeft = other.element.offsetLeft + other.x;
        const otherTop = other.element.offsetTop + other.y;
        return left < otherLeft + other.element.offsetWidth + 5
          && left + word.element.offsetWidth + 5 > otherLeft
          && top < otherTop + other.element.offsetHeight + 5
          && top + word.element.offsetHeight + 5 > otherTop;
      });
      if (!collides) { word.x = nextX; word.y = nextY; }
      else { word.vx *= -0.25; word.vy *= -0.25; }
      const wobble = Math.sin(now * 0.85 + word.index * 2.6) * 2.4;
      word.element.style.transform = `translate3d(${word.x.toFixed(2)}px, ${word.y.toFixed(2)}px, ${word.depth}px) rotate(${(parseFloat(word.angle) || 0) + wobble}deg)`;
    }
  };

  // 把屏幕坐标打到 y=0 的纸面上（对应 GLSL 里 raycaster ray.intersectPlane(ground)）
  const screenToGround = (ndcX, ndcY, basis) => {
    const aspect = fieldW / Math.max(fieldH, 1);
    const dx = basis.fx + basis.rx * ndcX * FOV_TAN * aspect + basis.ux * ndcY * FOV_TAN;
    const dy = basis.fy + basis.ry * ndcX * FOV_TAN * aspect + basis.uy * ndcY * FOV_TAN;
    const dz = basis.fz + basis.rz * ndcX * FOV_TAN * aspect + basis.uz * ndcY * FOV_TAN;
    if (Math.abs(dy) < 0.0001) return null;
    const t = -basis.cy / dy;
    if (t <= 0.1) return null;
    return { x: basis.cx + dx * t, z: basis.cz + dz * t };
  };

  const draw = (time = 0) => {
    if (ctx && dots.length) {
      const dt = Math.min(0.05, Math.max(0.001, (time - lastTime) / 1000));
      lastTime = time;
      const t = time * 0.001;
      const aspect = fieldW / Math.max(fieldH, 1);

      // 相机随鼠标轻微视差（整面随之转动）
      const ndcX = pointer.active ? pointer.x * 2 - 1 : 0;
      const ndcY = pointer.active ? -(pointer.y * 2 - 1) : 0;
      camOff.x += (ndcX - camOff.x) * 0.04;
      camOff.y += (ndcY - camOff.y) * 0.04;
      const cx = camOff.x * 1.2;
      const cy = CAM_BASE.y + camOff.y * 0.6;
      const cz = camOff.z;

      // lookAt(0, 0, -2.5)，据此求出 f / r / u 三轴
      let fx = LOOK_AT.x - cx;
      let fy = LOOK_AT.y - cy;
      let fz = LOOK_AT.z - cz;
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl; fy /= fl; fz /= fl;
      let rx = -fz, ry = 0, rz = fx; // cross(f, up)
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl; ry /= rl; rz /= rl;
      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      const basis = { cx, cy, cz, fx, fy, fz, rx, ry, rz, ux, uy, uz };

      // 鼠标在纸面上的落点：带 0.15 的阻尼跟随
      mouseWorld.on += ((pointer.active ? 1 : 0) - mouseWorld.on) * 0.05;
      const hitPt = pointer.active ? screenToGround(ndcX, ndcY, basis) : null;
      if (hitPt) {
        if (!mouseWorld.ready) { mouseWorld.x = hitPt.x; mouseWorld.z = hitPt.z; mouseWorld.ready = true; }
        mouseWorld.x += (hitPt.x - mouseWorld.x) * 0.15;
        mouseWorld.z += (hitPt.z - mouseWorld.z) * 0.15;
      }

      // 点击留下的扩散波
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (t - ripples[i].born > 3.5) ripples.splice(i, 1);
      }

      const beta1 = t * 0.55;
      const beta2 = -t * 0.42;
      const beta3 = t * 0.8;
      const sb1 = Math.sin(beta1), cb1 = Math.cos(beta1);
      const sb2 = Math.sin(beta2), cb2 = Math.cos(beta2);
      const sb3 = Math.sin(beta3), cb3 = Math.cos(beta3);
      const useRipple = ripples.length > 0;
      const scaleFactor = 10.0;
      const horizonNdc = Math.abs(uy) > 0.0001 ? -fy / (uy * FOV_TAN) : 1.2;

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, fieldW, fieldH);
      let currentAlpha = -1;
      let currentHotFill = -1;
      const mx = mouseWorld.x;
      const mz = mouseWorld.z;
      const mon = mouseWorld.on;

      for (let i = 0; i < dots.length; i += 1) {
        const dot = dots[i];
        // 纸面自身的呼吸起伏
        let h = (dot.s1 * cb1 + dot.c1 * sb1) * 0.17
              + (dot.s2 * cb2 + dot.c2 * sb2) * 0.14
              + (dot.s3 * cb3 + dot.c3 * sb3) * 0.03;

        // 鼠标把纸面顶起一块，并带 2.4 频率的脉动
        let bump = 0;
        if (mon > 0.001) {
          const dx = dot.x - mx;
          const dz = dot.z - mz;
          const d2 = dx * dx + dz * dz;
          if (d2 < 40) {
            const d = Math.sqrt(d2);
            bump = Math.exp(-d2 * 0.16) * mon;
            h += bump * (0.9 + 0.35 * Math.sin(d * 2.4 - t * 4.0));
          }
        }

        // 点击波：一圈以 6/s 扩散的前锋
        let rip = 0;
        if (useRipple) {
          for (let k = 0; k < ripples.length; k += 1) {
            const r = ripples[k];
            const age = t - r.born;
            if (age <= 0 || age >= 3.5) continue;
            const dx = dot.x - r.x;
            const dz = dot.z - r.z;
            const rd = Math.sqrt(dx * dx + dz * dz);
            const front = age * 6.0;
            const gap = rd - front;
            const w = Math.exp(-gap * gap * 0.5);
            rip += Math.sin(gap * 2.6) * w * r.amp * (1 - age / 3.5);
          }
          h += rip;
        }

        const heat = Math.min(1, bump * 0.9 + Math.abs(rip) * 0.7);

        // 投影
        const vx = dot.x - cx;
        const vy = h - cy;
        const vz = dot.z - cz;
        const depth = vx * fx + vy * fy + vz * fz;
        if (depth < 3.4 || depth > 40) continue;
        const sx = (vx * rx + vy * ry + vz * rz) / (depth * FOV_TAN * aspect);
        const sy = (vx * ux + vy * uy + vz * uz) / (depth * FOV_TAN);
        if (sx < -1.12 || sx > 1.12 || sy < -1.12 || sy > 1.12) continue;
        const screenX = (sx * 0.5 + 0.5) * fieldW;
        const screenY = (0.5 - sy * 0.5) * fieldH;

        // 边缘与远近淡出（照搬参考站的 vFade），并在接近地平线前收干净，避免挤成一条硬边
        const edge = Math.min(1, Math.max(0, (GRID.W / 2 - Math.abs(dot.x)) / 5));
        let fade = Math.min(1, (38 - depth) / 28);
        fade *= (depth - 3.4) / 3.6;
        fade *= edge;
        fade *= Math.min(1, Math.max(0, (horizonNdc - sy) / 0.3));
        // 顶部淡入，抹掉地平线附近的密集带
        fade *= Math.min(1, Math.max(0, (screenY - 118) / 190));
        if (fade <= 0.01) continue;

        const size = Math.min(6.4, (0.92 + dot.rand * 0.62 + heat * 3.0) * (scaleFactor / depth));
        if (size < 0.6) continue;
        const isHot = heat > 0.22 || dot.rand > 0.972;
        const alpha = Math.min(1, (0.32 + heat * 0.6 + (dot.rand > 0.972 ? 0.2 : 0)) * fade
          * Math.min(1, size / 1.8));
        const bucket = Math.round(alpha * 20) / 20;
        if (bucket !== currentAlpha) {
          currentAlpha = bucket;
          ctx.globalAlpha = bucket;
        }
        // 小点用 fillRect（比 drawImage 快一倍），只有鼠标附近的大点才用圆形贴图
        if (size < 2.6) {
          if (isHot !== currentHotFill) {
            currentHotFill = isHot;
            ctx.fillStyle = isHot ? 'rgb(207,58,34)' : 'rgb(122,20,15)';
          }
          ctx.fillRect(screenX - size / 2, screenY - size / 2, size, size);
        } else {
          ctx.drawImage(isHot ? hotSprite : dotSprite, screenX - size / 2, screenY - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (orbitField) {
      const targetYaw = (pointer.x * 2 - 1) * (pointer.active ? 4 : 0);
      const targetPitch = (pointer.y * 2 - 1) * (pointer.active ? 5 : 0);
      plane.yaw += (targetYaw - plane.yaw) * 0.09;
      plane.pitch += (targetPitch - plane.pitch) * 0.09;
      orbitField.style.transform = `perspective(1250px) rotateY(${plane.yaw.toFixed(2)}deg) rotateX(${(-plane.pitch).toFixed(2)}deg)`;
    }
    renderWords();
  };

  const animate = (time) => {
    frame = 0;
    draw(time);
    if (!motionPreference.matches && !document.hidden) frame = window.requestAnimationFrame(animate);
  };
  function requestRender() {
    if (!frame && !document.hidden) frame = window.requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize, { passive: true });
  let wordLayoutTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(wordLayoutTimer);
    wordLayoutTimer = window.setTimeout(() => { layoutOrbitWords(); requestRender(); }, 140);
  }, { passive: true });
  const relayout = () => { resize(); layoutOrbitWords(); requestRender(); };
  layoutOrbitWords();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  window.addEventListener('load', relayout);
  [280, 760, 1500].forEach((delay) => window.setTimeout(relayout, delay));
  window.addEventListener('scroll', requestRender, { passive: true });
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || !ctx || !dots.length) return;
    const ndcX = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ndcY = -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    const basis = { cx: camOff.x * 1.2, cy: CAM_BASE.y + camOff.y * 0.6, cz: camOff.z };
    let fx = LOOK_AT.x - basis.cx;
    let fy = LOOK_AT.y - basis.cy;
    let fz = LOOK_AT.z - basis.cz;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; ry /= rl; rz /= rl;
    basis.fx = fx; basis.fy = fy; basis.fz = fz;
    basis.rx = rx; basis.ry = ry; basis.rz = rz;
    basis.ux = ry * fz - rz * fy;
    basis.uy = rz * fx - rx * fz;
    basis.uz = rx * fy - ry * fx;
    const pt = screenToGround(ndcX, ndcY, basis);
    if (!pt) return;
    ripples.push({ x: pt.x, z: pt.z, born: performance.now() / 1000, amp: 0.9 });
    if (ripples.length > RIPPLE_MAX) ripples.shift();
    requestRender();
  }, { passive: true });

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX / Math.max(1, window.innerWidth);
    pointer.y = event.clientY / Math.max(1, window.innerHeight);
    pointer.active = true;
    requestRender();
  }, { passive: true });
  window.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) {
      pointer.active = false;
      requestRender();
    }
  }, { passive: true });
  window.addEventListener('blur', () => { pointer.active = false; requestRender(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    } else requestRender();
  });
  motionPreference.addEventListener?.('change', () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    if (motionPreference.matches) draw(performance.now());
    else requestRender();
  });
  resize();
  requestRender();
})();

const returnToTopControls = document.querySelectorAll('.footer-line a[href="#top"], #back-to-top-button');
returnToTopControls.forEach((control) => {
  control.addEventListener('click', (event) => {
    if (control.matches('a[href="#top"]')) {
      event.preventDefault();
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#top`);
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
});

const backToTopButton = document.querySelector('#back-to-top-button');
if (backToTopButton) {
  const footerElement = document.querySelector('#contact');
  let footerInView = false;
  const updateBackToTopButton = () => {
    const visible = window.scrollY > 320 && !footerInView;
    backToTopButton.classList.toggle('is-visible', visible);
    backToTopButton.disabled = !visible;
    backToTopButton.setAttribute('aria-hidden', String(!visible));
  };
  // 滚到页脚区域时收起浮动按钮，避免压住页脚最后一行内容
  if (footerElement && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      footerInView = entry.isIntersecting;
      updateBackToTopButton();
    }, { threshold: 0.08 }).observe(footerElement);
  }
  window.addEventListener('scroll', updateBackToTopButton, { passive: true });
  updateBackToTopButton();
}

// 运营标签的底色光斑跟随指针，轻弹性强调悬停状态。
document.querySelectorAll('.hero-topics span, .tag-row span').forEach((tag) => {
  tag.addEventListener('pointermove', (event) => {
    const rect = tag.getBoundingClientRect();
    tag.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    tag.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, { passive: true });
});


(() => {
  const viewport = document.querySelector('.egypt-gallery-viewport');
  const track = viewport?.querySelector('.image-grid-egypt');
  if (!viewport || !track || track.dataset.loopReady) return;
  track.dataset.loopReady = 'true';
  const originals = [...track.children];
  originals.forEach((tile) => {
    const clone = tile.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a').forEach((link) => {
      link.removeAttribute('data-viewer');
      link.removeAttribute('href');
      link.setAttribute('tabindex', '-1');
    });
    clone.querySelectorAll('img').forEach((img) => img.setAttribute('alt', ''));
    track.appendChild(clone);
  });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let half = 0;
  let lastTime = 0;
  const plane = { yaw: 0, pitch: 0 };
  let paused = false;
  let dragging = false;
  let startX = 0;
  let startScroll = 0;
  let dragged = false;
  const updateHalf = () => { half = track.scrollWidth / 2; };
  updateHalf();
  if ('ResizeObserver' in window) new ResizeObserver(updateHalf).observe(track);
  window.addEventListener('resize', updateHalf, { passive: true });
  const step = (time) => {
    if (lastTime && !paused && !dragging && !reduceMotion.matches && !document.hidden && half > 0) {
      viewport.scrollLeft += Math.min(40, time - lastTime) * 0.014;
      if (viewport.scrollLeft >= half) viewport.scrollLeft -= half;
    }
    lastTime = time;
    window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
  viewport.addEventListener('mouseenter', () => { paused = true; });
  viewport.addEventListener('mouseleave', () => { paused = false; });
  viewport.addEventListener('focusin', () => { paused = true; });
  viewport.addEventListener('focusout', () => { paused = false; });
  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') { paused = true; return; }
    if (event.button !== 0) return;
    dragging = true;
    dragged = false;
    startX = event.clientX;
    startScroll = viewport.scrollLeft;
    viewport.classList.add('is-dragging');
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 4) dragged = true;
    viewport.scrollLeft = startScroll - delta;
  });
  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
  };
  viewport.addEventListener('pointerup', finishDrag);
  viewport.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('pointerup', (event) => { if (event.pointerType === 'touch') paused = false; });
  viewport.addEventListener('pointercancel', (event) => { if (event.pointerType === 'touch') paused = false; });
  viewport.addEventListener('click', (event) => {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    dragged = false;
  }, true);
})();

(() => {
  const copy = document.querySelector('.egypt-grid .egypt-copy');
  const mockup = document.querySelector('.egypt-grid .egypt-mockup');
  if (!copy || !mockup) return;
  const syncHeight = () => {
    mockup.style.height = window.innerWidth <= 720 ? '340px' : `${Math.round(copy.getBoundingClientRect().height)}px`;
  };
  syncHeight();
  if ('ResizeObserver' in window) new ResizeObserver(syncHeight).observe(copy);
  window.addEventListener('resize', syncHeight, { passive: true });
})();
