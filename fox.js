/* ===== 狐狸互动：首帧优先，进入主页后分批加载其余帧 ===== */
(() => {
  const canvas = document.getElementById('fox-c');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const TOTAL = 121;
  const lightweightCanvas = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
  const WIDTH = lightweightCanvas ? 960 : 1280;
  const HEIGHT = lightweightCanvas ? 540 : 720;
  const EASE = 0.055;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const frames = new Array(TOTAL);
  let currentFrame = 0;
  let targetFrame = 0;
  let nextToLoad = 1;
  let loadingStarted = false;
  let lastDrawnFrame = -1;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const framePath = index => `frames_clean/f_${String(index + 1).padStart(3, '0')}.jpg`;

  function loadFrame(index, onDone) {
    if (frames[index]) {
      onDone?.();
      return;
    }
    const image = new Image();
    image.decoding = 'async';
    if (index === 0) image.fetchPriority = 'high';
    image.onload = image.onerror = () => onDone?.();
    image.src = framePath(index);
    frames[index] = image;
  }

  function loadNextBatch() {
    const batchEnd = Math.min(nextToLoad + 6, TOTAL);
    let remaining = batchEnd - nextToLoad;
    if (!remaining) return;
    const batchDone = () => {
      remaining -= 1;
      if (remaining > 0) return;
      nextToLoad = batchEnd;
      if (nextToLoad < TOTAL) {
        const schedule = window.requestIdleCallback || (callback => setTimeout(callback, 120));
        schedule(loadNextBatch, { timeout: 800 });
      }
    };
    for (let index = nextToLoad; index < batchEnd; index += 1) loadFrame(index, batchDone);
  }

  function startLoading() {
    if (loadingStarted) return;
    loadingStarted = true;
    // 先让入场动画和音乐稳定，再在浏览器空闲时间加载其余帧。
    setTimeout(() => {
      const schedule = window.requestIdleCallback || (callback => setTimeout(callback, 120));
      schedule(loadNextBatch, { timeout: 1000 });
    }, 950);
  }

  function pointAt(clientX, clientY) {
    const x = clamp((clientX - innerWidth / 2) / (innerWidth / 2), -1, 1);
    const y = clamp((clientY - innerHeight / 2) / (innerHeight / 2), -1, 1);
    const angle = Math.atan2(x, -y);
    const turn = angle >= 0 ? angle / Math.PI * 4 : (angle + Math.PI) / Math.PI * 4 + 4;
    targetFrame = turn / 8 * TOTAL;
  }

  function draw() {
    const difference = ((targetFrame - currentFrame + TOTAL * 1.5) % TOTAL) - TOTAL / 2;
    currentFrame = (currentFrame + difference * EASE + TOTAL) % TOTAL;
    const frameIndex = Math.round(currentFrame) % TOTAL;
    const image = frames[frameIndex];
    if (frameIndex !== lastDrawnFrame && image?.complete && image.naturalWidth) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
      lastDrawnFrame = frameIndex;
    }
    requestAnimationFrame(draw);
  }

  loadFrame(0, () => { lastDrawnFrame = -1; });
  window.addEventListener('xjy:entered', startLoading, { once: true });
  window.addEventListener('mousemove', event => pointAt(event.clientX, event.clientY));
  window.addEventListener('touchstart', event => pointAt(event.touches[0].clientX, event.touches[0].clientY), { passive: true });
  window.addEventListener('touchmove', event => pointAt(event.touches[0].clientX, event.touches[0].clientY), { passive: true });
  draw();
})();
