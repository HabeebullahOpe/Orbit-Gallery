const extraImages = [
    "src/IMG_0493.jpg",
    "src/IMG_0613.jpg",
    "src/IMG_0616.jpg",
    "src/IMG_0368.jpg",
    "src/IMG_0618.jpg",
    "src/IMG_0619.jpg",
    "src/IMG_0620.jpg",
    "src/IMG_0621.jpg",
    "src/IMG_0623.jpg",
  ];

  let imageData = [
    { src: "src/IMG_0114.jpg",  name: "user_01" },
    { src: "src/IMG_0367.jpg",  name: "user_02" },
    { src: "src/IMG_0366.jpg",  name: "user_03" },
    { src: "src/IMG_0365.jpg",  name: "user_04" },
    { src: "src/IMG_0254.jpg",  name: "user_05" },
    { src: "src/IMG_0180.jpg",  name: "user_06" },
    { src: "src/IMG_0178.jpg",  name: "user_07" },
    { src: "src/IMG_0159.jpg",  name: "user_08" },
  ];

  let angleOffset = 0;
  let speedMultiplier = 1;
  let baseSpeed = 0.003;
  let paused = false;
  let focusedIndex = null;
  let dragStartAngle = null;
  let dragStartOffset = null;
  let isDragging = false;
  let lastDragAngle = null;
  let dragVelocity = 0;
  let animFrame;
  let extraIndex = 0;

  const scene = document.getElementById('scene');
  const hub = document.getElementById('hub');
  const hubImg = document.getElementById('hubImg');
  const countEl = document.getElementById('count');
  const hubLabel = document.getElementById('hubLabel');
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');

  canvas.width = 500;
  canvas.height = 500;

  // ─── Particles ───────────────────────────────────────────
  let particles = [];

  function spawnParticles(x, y, color) {
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.03 + Math.random() * 0.03,
        size: 2 + Math.random() * 3,
        color
      });
    }
  }

  function updateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.life -= p.decay;
      const radius = Math.max(0, p.size * p.life); // never negative
      if (radius <= 0) return;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // ─── Render orbit ─────────────────────────────────────────
  function getOrbitItems() {
    return scene.querySelectorAll('.img-item');
  }

  function buildOrbit() {
    // remove old items
    getOrbitItems().forEach(el => el.remove());

    const cx = 250, cy = 250;
    const radius = 185;
    const total = imageData.length;

    imageData.forEach((data, i) => {
      const item = document.createElement('div');
      item.classList.add('img-item');
      item.dataset.index = i;

      const img = document.createElement('img');
      img.src = data.src;
      img.alt = data.name;

      const tip = document.createElement('div');
      tip.classList.add('tooltip');
      tip.textContent = data.name;

      item.appendChild(img);
      item.appendChild(tip);
      scene.appendChild(item);

      item.addEventListener('click', () => handleFocus(i, item));
    });

    countEl.textContent = total;
    updatePositions();
  }

  function updatePositions() {
    const items = getOrbitItems();
    const total = items.length;
    const cx = 250, cy = 250;
    const radius = 185;

    items.forEach((item, i) => {
      const angle = (2 * Math.PI / total) * i + angleOffset;
      const x = cx + radius * Math.cos(angle);
      const y = cy + radius * Math.sin(angle);
      item.style.left = x + 'px';
      item.style.top = y + 'px';
    });
  }

  // ─── Focus logic ──────────────────────────────────────────
  function handleFocus(index, el) {
    if (focusedIndex === index) {
      resetFocus();
      return;
    }

    focusedIndex = index;
    const items = getOrbitItems();

    items.forEach((item, i) => {
      item.classList.toggle('dimmed', i !== index);
      item.classList.toggle('active', i === index);
    });

    // show in hub
    hubImg.src = imageData[index].src;
    hubImg.classList.add('visible');
    hub.classList.add('focused');
    countEl.style.opacity = '0';
    hubLabel.textContent = imageData[index].name;

    // particle burst at item position
    const rect = el.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    const px = rect.left - sceneRect.left + rect.width / 2;
    const py = rect.top - sceneRect.top + rect.height / 2;
    spawnParticles(px, py, '#ff3cac');
  }

  function resetFocus() {
    focusedIndex = null;
    getOrbitItems().forEach(item => {
      item.classList.remove('dimmed', 'active');
    });
    hubImg.classList.remove('visible');
    hub.classList.remove('focused');
    countEl.style.opacity = '1';
    hubLabel.textContent = 'members';
    setTimeout(() => { hubImg.src = ''; }, 400);
    if (!paused) baseSpeed = 0.003; // always restore orbit
  }

  // ─── Drag to spin ─────────────────────────────────────────
  scene.addEventListener('mousedown', e => {
    if (e.target.closest('.img-item') || e.target.closest('.hub')) return;
    const rect = scene.getBoundingClientRect();
    const mx = e.clientX - rect.left - 250;
    const my = e.clientY - rect.top - 250;
    dragStartAngle = Math.atan2(my, mx);
    dragStartOffset = angleOffset;
    lastDragAngle = dragStartAngle;
    isDragging = true;
    dragVelocity = 0;
    scene.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', e => {
    if (!isDragging) return;
    const rect = scene.getBoundingClientRect();
    const mx = e.clientX - rect.left - 250;
    const my = e.clientY - rect.top - 250;
    const currentAngle = Math.atan2(my, mx);
    const delta = currentAngle - dragStartAngle;
    dragVelocity = currentAngle - lastDragAngle;
    lastDragAngle = currentAngle;
    angleOffset = dragStartOffset + delta;
    updatePositions();
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      scene.style.cursor = 'default';
      // apply momentum
      baseSpeed = dragVelocity * 0.6;
    }
  });

  // ─── Animation loop ───────────────────────────────────────
  function animate() {
    if (!isDragging && !paused) {
      angleOffset += baseSpeed * speedMultiplier;
      // ease back to default speed
      const target = 0.003 * speedMultiplier;
      baseSpeed += (target - baseSpeed) * 0.02;
      updatePositions();
    }
    updateParticles();
    animFrame = requestAnimationFrame(animate);
  }

  // ─── Controls ─────────────────────────────────────────────
  document.getElementById('addBtn').addEventListener('click', () => {
    if (extraIndex >= extraImages.length) extraIndex = 0;
    imageData.push({
      src: extraImages[extraIndex++],
      name: `user_${String(imageData.length + 1).padStart(2, '0')}`
    });
    baseSpeed = 0.003; // force restore before rebuild
    resetFocus();
    buildOrbit();
    spawnParticles(250, 250, '#00ffcc');
  });

  document.getElementById('removeBtn').addEventListener('click', () => {
    if (imageData.length <= 2) return;
    imageData.pop();
    baseSpeed = 0.003; // force restore before rebuild
    resetFocus();
    buildOrbit();
  });

  document.getElementById('pauseBtn').addEventListener('click', function() {
    paused = !paused;
    this.textContent = paused ? 'Resume' : 'Pause';
    this.style.borderColor = paused ? 'var(--accent2)' : '';
    this.style.color = paused ? 'var(--accent2)' : '';
  });

  document.getElementById('resetBtn').addEventListener('click', resetFocus);

  document.getElementById('speedSlider').addEventListener('input', function() {
    speedMultiplier = parseFloat(this.value);
  });

  // ─── Init ─────────────────────────────────────────────────
  buildOrbit();
  animate();