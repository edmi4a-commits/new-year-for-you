(() => {
  'use strict';

  const body = document.body;
  const coverStage = document.getElementById('cover-stage');
  const lanternHandle = document.getElementById('lantern-handle');
  const tapUnwrapBtn = document.getElementById('tap-unwrap-btn');
  const curtainOverlay = document.getElementById('curtain-overlay');
  const mainContent = document.getElementById('main-content');
  const continueBtn = document.getElementById('continue-btn');
  const audioBtn = document.getElementById('audio-btn');
  const iconAudioOff = document.getElementById('icon-audio-off');
  const iconAudioOn = document.getElementById('icon-audio-on');
  const fxCanvas = document.getElementById('fx-canvas');
  const toastEl = document.getElementById('toast');

  // SVG ribbon parts
  const ribbonBow = document.getElementById('ribbon-bow');
  const lace1a = document.getElementById('lace-1a');
  const lace1b = document.getElementById('lace-1b');
  const lace2a = document.getElementById('lace-2a');
  const lace2b = document.getElementById('lace-2b');
  const lace3a = document.getElementById('lace-3a');
  const lace3b = document.getElementById('lace-3b');
  const tailLeft = document.getElementById('tail-left');
  const tailRight = document.getElementById('tail-right');
  const centerSeam = document.getElementById('center-seam');

  let currentRecipient = 'Kajal';

  // =========================================================
  // 1. SAFE TOAST
  // =========================================================
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2400);
  }

  // =========================================================
  // 2. PRIVATE HASH / QUERY PERSONALIZATION (DEFAULT: KAJAL)
  // =========================================================
  function decodePayload(str) {
    try {
      const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }

  function encodePayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function applyNames(toName, fromName) {
    const coverEyebrow = document.getElementById('cover-eyebrow');
    const coverDate = document.querySelector('.cover-date');
    const heroEyebrow = document.getElementById('hero-eyebrow');
    const recipientBadge = document.getElementById('recipient-badge');
    const recipientDisplay = document.getElementById('recipient-name-display');
    const closingSign = document.getElementById('closing-sign');

    const cleanTo = (toName || '').trim().slice(0, 40) || 'Kajal';
    const cleanFrom = (fromName || '').trim().slice(0, 40);
    currentRecipient = cleanTo;

    coverEyebrow.textContent = `ESPECIALLY FOR ${cleanTo.toUpperCase()}`;
    heroEyebrow.textContent = `FOR YOU, ${cleanTo.toUpperCase()}`;
    recipientBadge.textContent = 'Especially For You';

    if (cleanTo.toLowerCase() === 'kajal') {
      coverDate.textContent = '1 January 2027 · काजल के नाम';
      recipientDisplay.textContent = 'Kajal · काजल';
    } else {
      coverDate.textContent = `1 January 2027 · For ${cleanTo}`;
      recipientDisplay.textContent = cleanTo;
    }
    recipientDisplay.hidden = false;

    closingSign.textContent = cleanFrom || 'Someone Who Cares';
  }

  (function loadInitialNames() {
    const hash = window.location.hash;
    if (hash.startsWith('#w=')) {
      const data = decodePayload(hash.slice(3));
      if (data) {
        applyNames(data.t, data.f);
        return;
      }
    }
    const qs = new URLSearchParams(window.location.search);
    if (qs.has('to') || qs.has('from')) {
      applyNames(qs.get('to'), qs.get('from'));
    }
  })();

  // =========================================================
  // 3. BUILT-IN WEB AUDIO AMBIENT MUSIC & SILK CHIMES
  // =========================================================
  let audioCtx = null;
  let musicEnabled = false;
  let melodyTimer = null;
  let noteStep = 0;

  const melody = [
    261.63, 329.63, 392.00, 493.88, 587.33, 493.88, 392.00, 329.63,
    174.61, 261.63, 329.63, 440.00, 523.25, 440.00, 329.63, 261.63,
    220.00, 261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 261.63,
    196.00, 293.66, 392.00, 440.00, 587.33, 440.00, 392.00, 293.66
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playPluck(freq, duration = 1.6, vol = 0.045) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = ctx.createGain();
    g2.gain.value = 0.14;

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  function playRevealChime() {
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, idx) => {
      setTimeout(() => playPluck(f, 2.0, 0.05), idx * 95);
    });
  }

  function updateAudioIcons() {
    iconAudioOn.hidden = !musicEnabled;
    iconAudioOff.hidden = musicEnabled;
    audioBtn.setAttribute('aria-pressed', String(musicEnabled));
  }

  function startMusic() {
    ensureAudio();
    if (musicEnabled) return;
    musicEnabled = true;
    updateAudioIcons();
    clearInterval(melodyTimer);
    playPluck(melody[noteStep % melody.length], 1.7, 0.042);
    noteStep++;
    melodyTimer = setInterval(() => {
      if (!musicEnabled) return;
      playPluck(melody[noteStep % melody.length], 1.7, 0.04);
      noteStep++;
    }, 520);
  }

  function stopMusic() {
    musicEnabled = false;
    clearInterval(melodyTimer);
    updateAudioIcons();
  }

  audioBtn.addEventListener('click', () => {
    if (musicEnabled) {
      stopMusic();
      showToast('Music Muted');
    } else {
      startMusic();
      showToast('Music Playing');
    }
  });

  // =========================================================
  // 4. GOLD SPARKLE / CONFETTI PARTICLE ENGINE
  // =========================================================
  const particles = [];
  let fxRunning = false;

  function resizeFx() {
    const rect = fxCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = rect.width * dpr;
    fxCanvas.height = rect.height * dpr;
    const ctx = fxCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeFx);
  resizeFx();

  function burstSparkles(count = 46, originYRatio = 0.5) {
    const w = fxCanvas.clientWidth || 400;
    const h = fxCanvas.clientHeight || 720;
    const colors = ['#D7B46A', '#F6E3A4', '#176B4E', '#B68B3A', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 4.5;
      particles.push({
        x: w * 0.5 + (Math.random() - 0.5) * 90,
        y: h * originYRatio + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 2.2 + Math.random() * 4.2,
        alpha: 1,
        decay: 0.008 + Math.random() * 0.01,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.14
      });
    }
    if (!fxRunning) runFxLoop();
  }

  function runFxLoop() {
    fxRunning = true;
    const ctx = fxCanvas.getContext('2d');
    const w = fxCanvas.clientWidth;
    const h = fxCanvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(runFxLoop);
    } else {
      fxRunning = false;
      ctx.clearRect(0, 0, w, h);
    }
  }

  // =========================================================
  // 5. CORSET RIBBON KINEMATICS & UNWRAP SEQUENCE
  // =========================================================
  const getMaxPull = () => (window.innerHeight <= 710 ? 112 : 140);
  let isDragging = false;
  let startY = 0;
  let currentPull = 0;
  let unwrapped = false;

  function renderCorsetProgress(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const offsetPx = clamped * getMaxPull();

    lanternHandle.style.transform = `translate(-50%, ${offsetPx}px)`;

    const bowFactor = Math.max(0, 1 - clamped / 0.32);
    ribbonBow.style.opacity = String(bowFactor);
    ribbonBow.setAttribute('transform', `translate(140, ${198 + offsetPx * 0.15}) scale(${0.55 + 0.45 * bowFactor})`);

    const setFade = (el, start, end) => {
      const f = Math.max(0, Math.min(1, 1 - (clamped - start) / (end - start)));
      el.style.opacity = String(f);
    };
    setFade(lace1a, 0.14, 0.34);
    setFade(lace1b, 0.22, 0.42);
    setFade(lace2a, 0.38, 0.58);
    setFade(lace2b, 0.48, 0.68);
    setFade(lace3a, 0.64, 0.85);
    setFade(lace3b, 0.72, 0.90);

    const tailOpacity = Math.min(1, clamped / 0.22);
    const knotY = 204 + offsetPx;
    const anchorY = clamped < 0.6 ? 164 : 164 + (clamped - 0.6) * 100;
    const anchorXL = 82 + clamped * 44;
    const anchorXR = 198 - clamped * 44;

    tailLeft.setAttribute('opacity', String(tailOpacity));
    tailRight.setAttribute('opacity', String(tailOpacity));
    tailLeft.setAttribute('d', `M ${anchorXL} ${anchorY} Q ${anchorXL + 8} ${(anchorY + knotY) / 2} 134 ${knotY}`);
    tailRight.setAttribute('d', `M ${anchorXR} ${anchorY} Q ${anchorXR - 8} ${(anchorY + knotY) / 2} 146 ${knotY}`);

    if (clamped > 0.62) {
      const s = Math.min(1, (clamped - 0.62) / 0.3);
      centerSeam.style.opacity = String(s);
      centerSeam.style.transform = `translateX(-50%) scaleX(${0.3 + 0.7 * s})`;
    } else {
      centerSeam.style.opacity = '0';
    }
  }

  function triggerUnwrap() {
    if (unwrapped) return;
    unwrapped = true;
    tapUnwrapBtn.textContent = 'Opening...';
    tapUnwrapBtn.disabled = true;

    if (navigator.vibrate) navigator.vibrate([15, 35, 25]);

    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      try {
        Promise.resolve(document.documentElement.requestFullscreen()).catch(() => {});
      } catch {
        // Ignore if disallowed by embed container
      }
    }

    startMusic();
    playRevealChime();

    let curtainsTriggered = false;
    const launchCurtains = () => {
      if (curtainsTriggered) return;
      curtainsTriggered = true;
      renderCorsetProgress(1);
      openVelvetCurtains();
    };

    const startVal = currentPull;
    const startTime = performance.now();
    function animFinish(now) {
      if (curtainsTriggered) return;
      const t = Math.min(1, (now - startTime) / 340);
      const eased = 1 - Math.pow(1 - t, 3);
      renderCorsetProgress(startVal + (1 - startVal) * eased);
      if (t < 1) {
        requestAnimationFrame(animFinish);
      } else {
        launchCurtains();
      }
    }
    requestAnimationFrame(animFinish);
    setTimeout(launchCurtains, 420);
  }

  function openVelvetCurtains() {
    curtainOverlay.classList.add('is-active', 'is-closed');
    curtainOverlay.classList.remove('is-open');

    setTimeout(() => {
      coverStage.classList.add('is-hidden');
      mainContent.classList.add('is-visible');
      body.classList.remove('locked');

      requestAnimationFrame(() => {
        curtainOverlay.classList.remove('is-closed');
        curtainOverlay.classList.add('is-open');
        burstSparkles(42, 0.42);
      });
    }, 420);

    setTimeout(() => {
      curtainOverlay.classList.remove('is-active');
    }, 2250);
  }

  function springBack() {
    const startVal = currentPull;
    const startTime = performance.now();
    function animBack(now) {
      if (isDragging || unwrapped) return;
      const t = Math.min(1, (now - startTime) / 340);
      const eased = 1 - Math.pow(1 - t, 3);
      currentPull = startVal * (1 - eased);
      renderCorsetProgress(currentPull);
      if (t < 1) requestAnimationFrame(animBack);
    }
    requestAnimationFrame(animBack);
  }

  lanternHandle.addEventListener('pointerdown', (e) => {
    if (unwrapped) return;
    isDragging = true;
    startY = e.clientY - currentPull * getMaxPull();
    lanternHandle.setPointerCapture(e.pointerId);
    ensureAudio();
  });

  lanternHandle.addEventListener('pointermove', (e) => {
    if (!isDragging || unwrapped) return;
    const dy = e.clientY - startY;
    currentPull = Math.max(0, Math.min(1, dy / getMaxPull()));
    renderCorsetProgress(currentPull);

    if (currentPull >= 0.86) {
      isDragging = false;
      triggerUnwrap();
    }
  });

  function endDrag() {
    if (!isDragging || unwrapped) return;
    isDragging = false;
    if (currentPull >= 0.52) {
      triggerUnwrap();
    } else {
      springBack();
    }
  }

  lanternHandle.addEventListener('pointerup', endDrag);
  lanternHandle.addEventListener('pointercancel', endDrag);
  lanternHandle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerUnwrap();
    }
  });
  tapUnwrapBtn.addEventListener('click', triggerUnwrap);

  // =========================================================
  // 6. SMOOTH CONTINUE & SCROLL REVEAL OBSERVER
  // =========================================================
  continueBtn.addEventListener('click', () => {
    const target = document.getElementById('story-start');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  // =========================================================
  // 7. INTERACTIVE SEALED NOTES FOR KAJAL
  // =========================================================
  const blessingNotes = [
    {
      hi: 'काजल, 2027 आपको हर उस ख़ुशी से नवाज़े जिसकी आपने कभी चुपचाप उम्मीद की थी।',
      en: '“May every quiet hope in your heart find its way to you this year.”'
    },
    {
      hi: 'वक़्त चाहे कितना भी व्यस्त हो या फ़ासले कितने भी हों, आपके लिए इज़्ज़त और फ़िक्र हमेशा वैसी ही रहेगी।',
      en: '“No matter how busy the seasons get, my respect and care for you remain unchanged.”'
    },
    {
      hi: 'जब भी यह कार्ड खोलें, बस याद रखिएगा — कोई है जो बिना शोर किए आपकी सबसे ज़्यादा क़द्र करता है।',
      en: '“Whenever you open this card, remember someone quietly wishes the very best for you.”'
    }
  ];

  const blessingTabs = document.querySelectorAll('.blessing-tab');
  const blessingMsgEl = document.getElementById('blessing-message');
  const blessingHiEl = document.getElementById('blessing-hi');
  const blessingEnEl = document.getElementById('blessing-en');

  blessingTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.note);
      const note = blessingNotes[idx];
      if (!note) return;

      blessingTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      playPluck(587.33 + idx * 90, 1.3, 0.045);
      blessingMsgEl.classList.add('is-switching');
      setTimeout(() => {
        blessingHiEl.textContent = note.hi;
        blessingEnEl.textContent = note.en;
        blessingMsgEl.classList.remove('is-switching');
      }, 170);
    });
  });

  // =========================================================
  // 8. LIVE 2027 COUNTDOWN + SKY LANTERN WISH RELEASE
  // =========================================================
  const targetMidnight = new Date('2027-01-01T00:00:00').getTime();
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const cdEyebrow = document.getElementById('cd-eyebrow');
  const cdHeading = document.getElementById('cd-heading');
  let celebratedMidnight = false;

  function pad2(n) {
    return String(Math.max(0, n)).padStart(2, '0');
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = targetMidnight - now;

    if (diff <= 0) {
      cdDays.textContent = '00';
      cdHours.textContent = '00';
      cdMins.textContent = '00';
      cdSecs.textContent = '00';
      cdEyebrow.textContent = 'THE MOMENT HAS ARRIVED';
      cdHeading.textContent = 'Happy New Year 2027';
      if (!celebratedMidnight) {
        celebratedMidnight = true;
        if (unwrapped) burstSparkles(60, 0.5);
      }
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    cdDays.textContent = pad2(Math.floor(totalSec / 86400));
    cdHours.textContent = pad2(Math.floor((totalSec % 86400) / 3600));
    cdMins.textContent = pad2(Math.floor((totalSec % 3600) / 60));
    cdSecs.textContent = pad2(totalSec % 60);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  const releaseLanternBtn = document.getElementById('release-lantern-btn');
  const lanternBtnLabel = document.getElementById('lantern-btn-label');

  function spawnSkyLantern() {
    const el = document.createElement('div');
    el.className = 'released-lantern';
    const drift = ((Math.random() - 0.5) * 90).toFixed(0) + 'px';
    el.style.setProperty('--drift', drift);
    el.innerHTML = `
      <svg viewBox="0 0 60 80" width="48" height="64" aria-hidden="true">
        <defs>
          <radialGradient id="sky-l-glow" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stop-color="#FFFBE4"/>
            <stop offset="55%" stop-color="#F6CE73"/>
            <stop offset="100%" stop-color="#C98A2C"/>
          </radialGradient>
        </defs>
        <path d="M 16 14 Q 30 4 44 14 L 40 62 Q 30 66 20 62 Z" fill="url(#sky-l-glow)" stroke="#A67422" stroke-width="1.5"/>
        <ellipse cx="30" cy="60" rx="7" ry="2.2" fill="#FFF7D4"/>
      </svg>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3700);
  }

  releaseLanternBtn.addEventListener('click', () => {
    playRevealChime();
    burstSparkles(34, 0.65);
    spawnSkyLantern();
    setTimeout(spawnSkyLantern, 280);
    lanternBtnLabel.textContent = '2027 Wish Lit ✨';
    showToast(`2027 Lantern Lit For ${currentRecipient}`);
    setTimeout(() => {
      lanternBtnLabel.textContent = 'Light Another Lantern';
    }, 2400);
  });

  // =========================================================
  // 9. INTERACTIVE SHARE, CALENDAR KEEPSAKE & PRIVATE LINK
  // =========================================================
  const shareBtn = document.getElementById('share-btn');
  const shareBtnLabel = document.getElementById('share-btn-label');
  const calendarBtn = document.getElementById('calendar-btn');
  const calendarBtnLabel = document.getElementById('calendar-btn-label');

  shareBtn.addEventListener('click', async () => {
    shareBtnLabel.textContent = 'Sharing...';
    burstSparkles(26, 0.68);

    const shareData = {
      title: `Happy New Year 2027 — For ${currentRecipient}`,
      text: `काजल, नया साल 2027 मुबारक हो ✨ यह ख़ास कार्ड आपके लिए है:`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        shareBtnLabel.textContent = 'Shared';
        showToast('Card Shared');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        shareBtnLabel.textContent = 'Copied';
        showToast('Wish & Link Copied');
      } else {
        showToast('Ready to Share');
        shareBtnLabel.textContent = 'Ready';
      }
    } catch {
      shareBtnLabel.textContent = 'Share Card';
      return;
    }

    setTimeout(() => {
      shareBtnLabel.textContent = 'Share Card';
    }, 2200);
  });

  calendarBtn.addEventListener('click', () => {
    calendarBtnLabel.textContent = 'Saving...';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NewYear2027//ForKajal//EN',
      'BEGIN:VEVENT',
      'UID:ny2027-kajal@wishes',
      'DTSTAMP:20261231T183000Z',
      'DTSTART;VALUE=DATE:20270101',
      'DTEND;VALUE=DATE:20270102',
      `SUMMARY:Happy New Year 2027 — For ${currentRecipient}`,
      'DESCRIPTION:May 2027 bring peace, light, and endless smiles.',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Happy-New-Year-2027-Kajal.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    calendarBtnLabel.textContent = 'Saved';
    showToast('2027 Reminder Saved');
    setTimeout(() => {
      calendarBtnLabel.textContent = 'Save Reminder';
    }, 2200);
  });

  const toggleCustomizerBtn = document.getElementById('toggle-customizer-btn');
  const customizerPanel = document.getElementById('customizer-panel');
  const inputTo = document.getElementById('input-to');
  const inputFrom = document.getElementById('input-from');
  const applyPersonalizeBtn = document.getElementById('apply-personalize-btn');
  const applyLabel = document.getElementById('apply-label');

  toggleCustomizerBtn.addEventListener('click', () => {
    const isOpen = customizerPanel.classList.toggle('is-open');
    if (isOpen) {
      setTimeout(() => {
        applyPersonalizeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 150);
    }
  });

  applyPersonalizeBtn.addEventListener('click', async () => {
    const t = inputTo.value.trim();
    const f = inputFrom.value.trim();
    applyNames(t, f);

    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const finalUrl = (t || f) ? `${baseUrl}#w=${encodePayload({ t, f })}` : baseUrl;
    history.replaceState(null, '', finalUrl);

    applyLabel.textContent = 'Applying...';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(finalUrl);
        applyLabel.textContent = 'Copied Private Link';
        showToast('Private Link Copied');
      } else {
        applyLabel.textContent = 'Applied';
        showToast('Card Updated Locally');
      }
    } catch {
      applyLabel.textContent = 'Applied';
      showToast('Card Updated Locally');
    }

    setTimeout(() => {
      applyLabel.textContent = 'Apply & Copy Private Link';
    }, 2400);
  });
})();
