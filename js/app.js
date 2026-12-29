/**
 * ASUS ProArt X870E-CREATOR WIFI — Hlavní řídicí engine simulátoru
 * Zajišťuje:
 *  - plynulé přepínání 2D / 3D s volným natáčením, zoomem a posunem
 *  - přepínání vrstev (S chladiči / Bez chladičů PCB / Schéma)
 *  - postupně postupující barevné signálové cesty + částice + pulzy + popisky u součástek
 *  - 7 interaktivních scénářů včetně reakce na reálnou klávesu W
 *  - přepínání výkladu Základní / Pokročilý a inspektora libovolné součástky
 */
(function () {
  const { COMPONENTS, SCENARIOS, BUS_TYPES, renderSchematicSVG, MiniMonitor } = window.BoardSim;

  const state = {
    viewMode: '2d',       // '2d' | '3d'
    layerMode: 'dressed', // 'dressed' | 'bare' | 'schematic'
    level: 'basic',       // 'basic' | 'advanced'
    showGpu: true,
    showLabels: true,
    voiceEnabled: true,
    soundEnabled: true,
    manualStep: false,

    // Camera state
    zoom: 0.62,
    panX: 20,
    panY: 0,
    rotX: 0,
    rotZ: 0,

    // Simulation state (starts paused on page load — user starts manually)
    scenarioIdx: 0,
    stepIdx: 0,
    stepProgress: 0,      // 0..1 animation progress along current step trace
    playing: false,
    speed: 1,
    stepDuration: 4.7,    // seconds per step at 1x speed (half pace of original 2.35s)
    selectedComp: 'CPU'
  };

  // DOM References
  const elViewport = document.getElementById('viewport');
  const elThreeViewport = document.getElementById('three-viewport');
  const elCamera = document.getElementById('scene-camera');
  const elPivot = document.getElementById('board-pivot');
  const elBoardPlane = document.getElementById('board-plane');
  const elSvgSchematic = document.getElementById('svg-schematic');
  const elCompletedGroup = document.getElementById('signal-completed-group');
  const elActiveGroup = document.getElementById('signal-active-group');
  const elParticlesGroup = document.getElementById('signal-particles-group');
  const elPulseGroup = document.getElementById('signal-pulse-group');
  const elHotspots = document.getElementById('hotspots-layer');
  const elScenarioList = document.getElementById('scenario-list');
  const elBusLegend = document.getElementById('bus-legend');
  const elStepperTrack = document.getElementById('stepper-track');
  const elCalloutAnchor = document.getElementById('callout-anchor');
  const elCallout = document.getElementById('board-callout');
  const elCalloutStep = document.getElementById('callout-step-pill');
  const elCalloutComp = document.getElementById('callout-comp');
  const elCalloutText = document.getElementById('callout-text');
  const elHotkeyHint = document.getElementById('hotkey-hint');
  const elViewportHint = document.getElementById('viewport-hint-bottom');

  const elPlayBtn = document.getElementById('btn-play');
  const elKeyW = document.getElementById('btn-key-w');
  const elVoiceBtn = document.getElementById('btn-toggle-voice');

  // ElevenLabs pre-generated MP3 voiceover player (zero API key in browser)
  const audioManifest = window.BoardSim.AUDIO_FILES || { basic: [], advanced: [] };
  const voiceAudio = new Audio();
  voiceAudio.preload = 'auto';
  let voiceActiveForStep = false;
  let voiceEndedForStep = false;
  let voiceCurrentSrc = '';

  function hasVoiceFile(level, stepId) {
    const list = audioManifest[level];
    return Array.isArray(list) && list.includes(stepId);
  }

  function stopVoice() {
    voiceActiveForStep = false;
    voiceEndedForStep = false;
    voiceCurrentSrc = '';
    try {
      voiceAudio.pause();
      voiceAudio.currentTime = 0;
    } catch (_) {}
    if (elVoiceBtn) elVoiceBtn.classList.remove('is-speaking');
  }

  function playVoiceForCurrentStep() {
    if (!state.voiceEnabled) {
      stopVoice();
      return;
    }
    const sc = getScenario();
    const step = sc.steps[state.stepIdx];
    if (!step || !hasVoiceFile(state.level, step.id)) {
      stopVoice();
      return;
    }
    const src = `assets/audio/${state.level}/${step.id}.mp3`;
    voiceActiveForStep = true;
    voiceEndedForStep = false;

    if (voiceCurrentSrc !== src) {
      voiceCurrentSrc = src;
      voiceAudio.src = src;
    }
    // Voice ALWAYS plays at natural 1.0x speed regardless of visual animation speed (0.5x / 1x / 2x)
    voiceAudio.playbackRate = 1.0;
    voiceAudio.play().then(() => {
      if (elVoiceBtn) elVoiceBtn.classList.add('is-speaking');
    }).catch(() => {
      // If autoplay blocked or file missing, fall back silently to timed animation
      voiceActiveForStep = false;
      if (elVoiceBtn) elVoiceBtn.classList.remove('is-speaking');
    });
  }

  voiceAudio.addEventListener('ended', () => {
    voiceEndedForStep = true;
    if (elVoiceBtn) elVoiceBtn.classList.remove('is-speaking');
  });

  voiceAudio.addEventListener('error', () => {
    voiceActiveForStep = false;
    voiceEndedForStep = true;
    if (elVoiceBtn) elVoiceBtn.classList.remove('is-speaking');
  });

  // Subtle Web Audio API tactile click synthesizer (offline, zero external audio files)
  let audioCtx = null;
  function playClickSound(variant = 'default') {
    if (!state.soundEnabled) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      // Gentle, soft tactile click frequencies & very low gain
      const freqStart = variant === 'step' ? 680 : (variant === 'key' ? 520 : 600);
      const freqEnd = variant === 'step' ? 420 : (variant === 'key' ? 280 : 340);
      const peakGain = variant === 'key' ? 0.055 : 0.04;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.028);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch (_) {
      // Ignore audio errors if browser restricts autoplay
    }
  }

  // Right panel refs
  const elPanelStepBadge = document.getElementById('panel-step-badge');
  const elPanelBusPill = document.getElementById('panel-bus-pill');
  const elPanelStepTitle = document.getElementById('panel-step-title');
  const elPanelStepDesc = document.getElementById('panel-step-desc');
  const elTeleBus = document.getElementById('tele-bus');
  const elTeleSpeed = document.getElementById('tele-speed');
  const elTeleLatency = document.getElementById('tele-latency');

  const elInspName = document.getElementById('insp-name');
  const elInspSpecs = document.getElementById('insp-specs');
  const elInspDesc = document.getElementById('insp-desc');
  const elInspManual = document.getElementById('insp-manual-ref');

  const miniMonitorCanvas = document.getElementById('mini-monitor-canvas');
  const miniMonitor = new MiniMonitor(miniMonitorCanvas);
  let scene3d = null;

  // Active SVG path element cache for silky 60fps stroke-dashoffset progression
  let activePathEl = null;
  let activePathLen = 0;
  let activeExtraEls = [];
  let activeHeadEl = null;
  let activeFlowEl = null;
  let activeBusColor = '#00e5ff';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs = {}) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }

  // 2D peripheral center Y anchors matching spacious 2D layout (leaves 3D scene completely untouched)
  const PERIPH_2D_Y = {
    keyboard: 146,
    usbdrive: 242,
    router: 334,
    printer: 426,
    wifi_ant: 518,
    headphones: 610,
    monitor: 714,
    monitor_usb4: 50
  };

  function adaptPathFor2D(pts, step, scenario) {
    if (!pts || pts.length < 2) return pts;
    const pid = step && step.peripheral;
    if (!pid || pid === 'psu') return pts;
    const key = (pid === 'monitor' && scenario && scenario.id === 'usb4_dpin') ? 'monitor_usb4' : pid;
    const targetY = PERIPH_2D_Y[key];
    if (targetY === undefined) return pts;

    const out = pts.map(p => [p[0], p[1]]);
    const first = out[0];
    const last = out[out.length - 1];

    // If signal starts from a left peripheral (x <= -60), route cleanly from card center (-92, targetY)
    if (first[0] <= -60) {
      out[0] = [-92, targetY];
      out.splice(1, 0, [-28, targetY], [-28, first[1]]);
    }
    // If signal exits into a left peripheral (x <= -60), route cleanly into card center (-92, targetY)
    if (last[0] <= -60) {
      const origY = last[1];
      out[out.length - 1] = [-28, origY];
      out.push([-28, targetY], [-92, targetY]);
    }
    return out;
  }

  function pointsToPathD(pts) {
    if (!pts || pts.length === 0) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  }

  // ---------------- INITIALIZATION ----------------
  function init() {
    renderSchematicSVG(elSvgSchematic);
    buildScenarioList();
    buildBusLegend();
    buildHotspots();

    // Initialize real Three.js WebGL 3D scene if available
    if (window.THREE && window.BoardSim.Scene3D && elThreeViewport) {
      try {
        scene3d = new window.BoardSim.Scene3D(elThreeViewport, {
          miniMonitorCanvas,
          onSelectComponent: (compId) => {
            playClickSound('default');
            inspectComponent(compId);
          },
          onSelectPeripheral: (scenarioId) => {
            playClickSound('key');
            const idx = SCENARIOS.findIndex(s => s.id === scenarioId);
            if (idx !== -1) {
              if (scenarioId === 'key_w_move') triggerKeyW();
              else selectScenario(idx, true);
            }
          }
        });
      } catch (err) {
        console.warn('WebGL 3D fallback:', err);
        scene3d = null;
      }
    }

    fitBoardToViewport();
    bindEvents();
    selectScenario(0, false);
    inspectComponent('CPU');
    startLoop();
  }

  function fitBoardToViewport() {
    const rect = elViewport.getBoundingClientRect();
    const fitH = (rect.height - 96) / 1060;
    const fitW = (rect.width - 48) / 1490;
    state.zoom = Math.max(0.34, Math.min(0.84, Math.min(fitH, fitW)));
    state.panX = 16;
    state.panY = 4;
    applyCamera();
  }

  function buildScenarioList() {
    elScenarioList.innerHTML = '';
    SCENARIOS.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.className = 'scenario-btn';
      btn.dataset.idx = idx;
      btn.innerHTML = `
        <div class="sc-icon">${sc.icon}</div>
        <div class="sc-meta">
          <div class="sc-top">
            <div class="sc-title">${sc.shortTitle}</div>
            <span class="sc-key">${sc.hotkey}</span>
          </div>
          <div class="sc-cat">${sc.category}</div>
        </div>
      `;
      btn.addEventListener('click', () => selectScenario(idx, true));
      elScenarioList.appendChild(btn);
    });
  }

  function buildBusLegend() {
    elBusLegend.innerHTML = '';
    Object.values(BUS_TYPES).forEach(b => {
      const item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = `<span class="legend-swatch" style="background:${b.color}; box-shadow:0 0 8px ${b.glow}"></span><span>${b.short}</span>`;
      item.title = b.name;
      elBusLegend.appendChild(item);
    });
  }

  function buildHotspots() {
    elHotspots.innerHTML = '';
    Object.values(COMPONENTS).forEach(comp => {
      const rects = comp.rects || [{ x: comp.x, y: comp.y, w: comp.w, h: comp.h, showTag: true }];
      rects.forEach(r => {
        const div = document.createElement('div');
        div.className = 'comp-hotspot';
        div.dataset.comp = comp.id;
        div.style.left = `${r.x}px`;
        div.style.top = `${r.y}px`;
        div.style.width = `${r.w}px`;
        div.style.height = `${r.h}px`;
        if (r.showTag !== false) {
          div.innerHTML = `<span class="comp-tag">${comp.shortLabel}</span>`;
        }
        div.addEventListener('mouseenter', () => {
          document.querySelectorAll(`.comp-hotspot[data-comp="${comp.id}"]`).forEach(el => el.classList.add('vrm-hovered'));
        });
        div.addEventListener('mouseleave', () => {
          document.querySelectorAll(`.comp-hotspot[data-comp="${comp.id}"]`).forEach(el => el.classList.remove('vrm-hovered'));
        });
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          playClickSound('default');
          inspectComponent(comp.id);
        });
        elHotspots.appendChild(div);
      });
    });
  }

  // ---------------- CAMERA & VIEW MODES ----------------
  function applyCamera() {
    elCamera.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
    elPivot.style.transform = `perspective(1550px) rotateX(${state.rotX}deg) rotateZ(${state.rotZ}deg)`;
    updateCalloutScreenPosition();
  }

  function setViewMode(mode, preset = 'iso') {
    state.viewMode = mode;
    document.body.classList.toggle('mode-3d', mode === '3d');
    document.querySelectorAll('#view-mode-group .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.view === mode);
    });

    if (mode === '2d') {
      state.rotX = 0;
      state.rotZ = 0;
      if (scene3d) scene3d.setActive(false);
      elViewportHint.textContent = 'Tažením posouvej desku · Kolečkem přibližuj · Klikni na libovolnou součástku';
    } else {
      if (scene3d) {
        scene3d.setActive(true);
        scene3d.setLayerMode(state.layerMode);
        scene3d.setShowGpu(state.showGpu);
        scene3d.setShowLabels(state.showLabels);
        scene3d.setCameraPreset(typeof preset === 'string' ? preset : 'iso');
        scene3d.setScenarioStep(getScenario(), state.stepIdx, state.playing);
        scene3d.setSelectedComponent(state.selectedComp);
      } else {
        state.rotX = 52;
        state.rotZ = -24;
      }
      elViewportHint.textContent = '3D WebGL: Levým tažením otáčej 360° · Pravým / Shift = posun · Kolečko = zoom · Klikni na 3D součástku';
    }
    applyCamera();
    setTimeout(updateCalloutScreenPosition, 200);
  }

  function setLayerMode(layer) {
    state.layerMode = layer;
    elBoardPlane.classList.remove('layer-mode-dressed', 'layer-mode-bare', 'layer-mode-schematic');
    elBoardPlane.classList.add(`layer-mode-${layer}`);
    document.querySelectorAll('#layer-mode-group .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.layer === layer);
    });
    if (scene3d) scene3d.setLayerMode(layer);
  }

  function setLevel(level) {
    state.level = level;
    document.querySelectorAll('#level-mode-group .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.level === level);
    });
    updateStepUI();
    inspectComponent(state.selectedComp);
    if (state.playing) {
      stopVoice();
      playVoiceForCurrentStep();
    }
  }

  // ---------------- SCENARIO & STEP ENGINE ----------------
  function getScenario() {
    return SCENARIOS[state.scenarioIdx];
  }

  function selectScenario(idx, autoPlay = true) {
    state.scenarioIdx = idx;
    state.stepIdx = 0;
    state.stepProgress = 0;
    state.playing = autoPlay;
    miniMonitor.reset();

    document.querySelectorAll('.scenario-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === idx);
    });

    const sc = getScenario();
    elHotkeyHint.innerHTML = autoPlay
      ? `<kbd>${sc.hotkey}</kbd> ${sc.title} · <span style="color:#94a3b8">Mezerník = pauza, ←/→ = kroky</span>`
      : `<kbd>▶</kbd> Připraveno: <strong>${sc.shortTitle}</strong> · <span style="color:#94a3b8">Klikni na Přehrát nebo vyber scénář</span>`;

    // Highlight relevant peripherals for this scenario
    document.querySelectorAll('.periph-node').forEach(p => p.classList.remove('is-relevant', 'is-active'));
    (sc.peripherals || []).forEach(pid => {
      const node = document.getElementById(`periph-${pid === 'wifi_ant' ? 'wifi' : pid}`);
      if (node) node.classList.add('is-relevant');
    });

    // Position monitor next to USB4 EC1 in Scenario 6 (cleanly above keyboard), or below headphones otherwise
    const elMonitor = document.getElementById('periph-monitor');
    const elMonitorSub = document.getElementById('periph-monitor-sub');
    if (elMonitor) {
      if (sc.id === 'usb4_dpin') {
        elMonitor.style.top = '22px';
        if (elMonitorSub) elMonitorSub.textContent = 'USB4 Type-C (40G + 8K)';
      } else {
        elMonitor.style.top = '686px';
        if (elMonitorSub) elMonitorSub.textContent = 'DisplayPort (z GPU)';
      }
    }

    buildStepper();
    enterStep(0);
    updatePlayBtn();
  }

  function buildStepper() {
    const sc = getScenario();
    elStepperTrack.innerHTML = '';
    sc.steps.forEach((st, i) => {
      const bus = BUS_TYPES[st.bus] || BUS_TYPES.usb;
      const btn = document.createElement('button');
      btn.className = 'step-node';
      btn.style.setProperty('--step-color', bus.color);
      btn.style.setProperty('--step-glow', bus.glow);
      btn.innerHTML = `<span class="step-dot"></span><span>${i + 1}</span>`;
      btn.title = `${i + 1}. ${st.callout}`;
      btn.addEventListener('click', () => {
        playClickSound('step');
        state.stepIdx = i;
        state.stepProgress = 0;
        state.playing = true;
        enterStep(i);
        updatePlayBtn();
      });
      elStepperTrack.appendChild(btn);
    });
  }

  function enterStep(idx) {
    const sc = getScenario();
    state.stepIdx = Math.max(0, Math.min(sc.steps.length - 1, idx));
    state.stepProgress = 0;

    const step = sc.steps[state.stepIdx];
    const bus = BUS_TYPES[step.bus] || BUS_TYPES.usb;
    activeBusColor = bus.color;

    // 1. Rebuild completed cumulative colored paths (steps 0 .. stepIdx - 1)
    elCompletedGroup.innerHTML = '';
    for (let i = 0; i < state.stepIdx; i++) {
      const prev = sc.steps[i];
      const pBus = BUS_TYPES[prev.bus] || BUS_TYPES.usb;
      const d = pointsToPathD(adaptPathFor2D(prev.path, prev, sc));
      elCompletedGroup.appendChild(svgEl('path', {
        d,
        class: 'trace-done',
        stroke: pBus.color,
        'stroke-width': 5.5,
        filter: 'url(#glow-soft)'
      }));
      (prev.extraPaths || []).forEach(ep => {
        if (ep.gpuPower && !state.showGpu) return;
        elCompletedGroup.appendChild(svgEl('path', {
          d: pointsToPathD(ep.points),
          class: 'trace-done',
          stroke: pBus.color,
          'stroke-width': 5.0,
          filter: 'url(#glow-soft)'
        }));
      });
    }

    // 2. Build active animated progressive path
    elActiveGroup.innerHTML = '';
    elParticlesGroup.innerHTML = '';
    elPulseGroup.innerHTML = '';
    activeExtraEls = [];

    const activePts2D = adaptPathFor2D(step.path, step, sc);
    const dActive = pointsToPathD(activePts2D);
    // Faint guide track for current step
    elActiveGroup.appendChild(svgEl('path', {
      d: dActive,
      class: 'trace-bg',
      stroke: bus.color,
      'stroke-width': 8
    }));

    activePathEl = svgEl('path', {
      d: dActive,
      class: 'trace-active',
      stroke: bus.color,
      'stroke-width': 6.5,
      filter: 'url(#glow-strong)'
    });
    elActiveGroup.appendChild(activePathEl);
    activePathLen = activePathEl.getTotalLength();
    activePathEl.style.strokeDasharray = `${activePathLen}`;
    activePathEl.style.strokeDashoffset = `${activePathLen}`;

    // Secondary simultaneous branches (e.g., PSU -> GPU 12V power cable during POST step p2)
    (step.extraPaths || []).forEach(ep => {
      if (ep.gpuPower && !state.showGpu) return;
      const dEx = pointsToPathD(ep.points);
      elActiveGroup.appendChild(svgEl('path', {
        d: dEx,
        class: 'trace-bg',
        stroke: bus.color,
        'stroke-width': 7
      }));
      const exEl = svgEl('path', {
        d: dEx,
        class: 'trace-active',
        stroke: bus.color,
        'stroke-width': 6,
        filter: 'url(#glow-strong)'
      });
      elActiveGroup.appendChild(exEl);
      const exLen = exEl.getTotalLength();
      exEl.style.strokeDasharray = `${exLen}`;
      exEl.style.strokeDashoffset = `${exLen}`;
      activeExtraEls.push({ el: exEl, len: exLen });
    });

    activeFlowEl = svgEl('path', {
      d: dActive,
      class: 'trace-dash-flow',
      'stroke-width': 2.5
    });
    activeFlowEl.style.opacity = '0';
    elActiveGroup.appendChild(activeFlowEl);

    // Bright glowing signal comet head
    const startPt = activePts2D[0];
    activeHeadEl = svgEl('circle', {
      cx: startPt[0],
      cy: startPt[1],
      r: 9,
      fill: '#ffffff',
      stroke: bus.color,
      'stroke-width': 4,
      filter: 'url(#glow-strong)'
    });
    elParticlesGroup.appendChild(activeHeadEl);

    // Target component pulse ring
    const comp = COMPONENTS[step.component];
    if (comp) {
      elPulseGroup.appendChild(svgEl('circle', {
        cx: comp.cx,
        cy: comp.cy,
        r: 22,
        class: 'pulse-ring',
        stroke: bus.color
      }));
      // Position screen-space callout anchor on component
      elCalloutAnchor.style.left = `${comp.cx}px`;
      elCalloutAnchor.style.top = `${Math.max(45, comp.y + 10)}px`;
    }

    // 3. Highlight active component hotspot & 3D hardware
    document.querySelectorAll('.comp-hotspot').forEach(h => {
      const isAct = h.dataset.comp === step.component;
      h.classList.toggle('active-step', isAct);
      if (isAct) {
        h.style.setProperty('--active-bus-color', bus.color);
        h.style.setProperty('--active-bus-glow', bus.glow);
      }
    });

    document.querySelector('.hw-cpu').classList.toggle('is-active', step.component === 'CPU');
    document.querySelector('.hw-ram-bank').classList.toggle('is-active', step.component === 'RAM');
    document.getElementById('hw-gpu').classList.toggle('is-active', step.component === 'PCIE_1');

    // Highlight active peripheral node
    document.querySelectorAll('.periph-node').forEach(p => p.classList.remove('is-active'));
    if (step.peripheral) {
      const pId = step.peripheral === 'wifi_ant' ? 'wifi' : step.peripheral;
      const pEl = document.getElementById(`periph-${pId}`);
      if (pEl) pEl.classList.add('is-active');
    }

    // Q-LEDs state (Scenario 4 POST!)
    document.querySelectorAll('.qled').forEach(q => {
      q.classList.remove('lit-cpu', 'lit-dram', 'lit-vga', 'lit-boot');
    });
    if (step.qled) {
      const qEl = document.querySelector(`.qled[data-qled="${step.qled}"]`);
      if (qEl) qEl.classList.add(`lit-${step.qled}`);
    }

    // Auto-select component in inspector for effortless teaching
    if (step.component && COMPONENTS[step.component]) {
      inspectComponent(step.component);
    }

    updateStepUI();
    updateCalloutScreenPosition();
    if (scene3d) scene3d.setScenarioStep(sc, state.stepIdx, state.playing);

    // Start ElevenLabs narration for this step when playing
    if (state.playing) {
      playVoiceForCurrentStep();
    } else {
      stopVoice();
    }
  }

  function updateStepUI() {
    const sc = getScenario();
    const step = sc.steps[state.stepIdx];
    const bus = BUS_TYPES[step.bus] || BUS_TYPES.usb;
    const comp = COMPONENTS[step.component];

    // Stepper nodes
    document.querySelectorAll('.step-node').forEach((n, i) => {
      n.classList.toggle('done', i < state.stepIdx);
      n.classList.toggle('current', i === state.stepIdx);
    });

    // Right panel step card
    elPanelStepBadge.textContent = `Krok ${state.stepIdx + 1} / ${sc.steps.length}`;
    elPanelBusPill.textContent = bus.short;
    elPanelBusPill.style.background = bus.color;
    elPanelStepTitle.textContent = step.callout;
    elPanelStepDesc.textContent = state.level === 'advanced' ? step.advanced : step.basic;

    elTeleBus.textContent = step.telemetry.bus;
    elTeleSpeed.textContent = step.telemetry.speed;
    elTeleLatency.textContent = step.telemetry.latency;

    // On-board callout bubble (hidden on initial idle state before playback starts)
    const isInitialIdle = !state.playing && state.stepIdx === 0 && state.stepProgress === 0;
    elCallout.classList.toggle('hidden', isInitialIdle);
    elCallout.style.borderColor = bus.color;
    elCalloutStep.textContent = `Krok ${state.stepIdx + 1}/${sc.steps.length} · ${bus.short}`;
    elCalloutStep.style.color = bus.color;
    elCalloutStep.style.background = `${bus.color}22`;
    elCalloutComp.textContent = comp ? comp.shortLabel : '';
    elCalloutText.textContent = step.callout;
  }

  function updateCalloutScreenPosition() {
    if (!elViewport) return;
    const vpRect = elViewport.getBoundingClientRect();
    let x, y;

    if (state.viewMode === '3d' && scene3d) {
      const sc = getScenario();
      const step = sc && sc.steps[state.stepIdx];
      const comp = step && COMPONENTS[step.component];
      if (!comp) return;
      const proj = scene3d.projectBoardPoint(comp.cx, comp.cy);
      x = proj.x;
      y = proj.y;
    } else {
      if (!elCalloutAnchor) return;
      const aRect = elCalloutAnchor.getBoundingClientRect();
      x = aRect.left - vpRect.left;
      y = aRect.top - vpRect.top;
    }

    // Keep bubble comfortably inside viewport bounds
    x = Math.max(135, Math.min(vpRect.width - 135, x));
    y = Math.max(108, Math.min(vpRect.height - 24, y));

    elCallout.style.left = `${x}px`;
    elCallout.style.top = `${y}px`;
  }

  function inspectComponent(compId) {
    const comp = COMPONENTS[compId];
    if (!comp) return;
    state.selectedComp = compId;
    if (scene3d) scene3d.setSelectedComponent(compId);

    document.querySelectorAll('.comp-hotspot').forEach(h => {
      h.classList.toggle('selected', h.dataset.comp === compId);
    });

    elInspName.textContent = comp.name;
    elInspSpecs.textContent = comp.specs;
    elInspDesc.textContent = state.level === 'advanced' ? comp.advanced : comp.basic;
    elInspManual.textContent = comp.manualRef;
  }

  function updatePlayBtn() {
    elPlayBtn.textContent = state.playing ? '⏸ Pauza' : '▶ Přehrát';
  }

  function triggerKeyW() {
    playClickSound('key');
    elKeyW.classList.add('pressed');
    setTimeout(() => elKeyW.classList.remove('pressed'), 220);
    if (scene3d) scene3d.triggerKeyWVisual();

    const wIdx = SCENARIOS.findIndex(s => s.id === 'key_w_move');
    if (wIdx !== -1) selectScenario(wIdx, true);
  }

  // ---------------- ANIMATION LOOP (60 FPS) ----------------
  function startLoop() {
    let lastTs = performance.now();

    function frame(ts) {
      const dt = Math.min(0.08, (ts - lastTs) / 1000);
      lastTs = ts;

      const sc = getScenario();

      if (state.playing) {
        state.stepProgress += (dt * state.speed) / state.stepDuration;
        if (state.stepProgress >= 1) {
          state.stepProgress = 1;
          // When voiceover is active for this step, NEVER advance vectors to the next step until voice finishes!
          const waitingForVoice = voiceActiveForStep && !voiceEndedForStep;
          if (!waitingForVoice) {
            if (state.manualStep) {
              state.playing = false;
              stopVoice();
              updatePlayBtn();
            } else if (state.stepIdx < sc.steps.length - 1) {
              enterStep(state.stepIdx + 1);
            } else {
              // Brief pause at end of full trace, then pause cleanly so student can study full path
              state.playing = false;
              updatePlayBtn();
            }
          }
        }
      }

      // Smoothly progress the colored trace line & glowing comet head
      if (activePathEl && activePathLen > 0) {
        const isIdleZero = !state.playing && state.stepIdx === 0 && state.stepProgress === 0;
        const eased = Math.min(1, Math.max(0, state.stepProgress * 1.35));
        activePathEl.style.strokeDashoffset = `${activePathLen * (1 - eased)}`;
        activeExtraEls.forEach(ex => {
          // GPU power branch starts once power reaches the PSU (~45% of p2)
          const exProg = Math.min(1, Math.max(0, (eased - 0.35) / 0.65));
          ex.el.style.strokeDashoffset = `${ex.len * (1 - exProg)}`;
        });

        const pt = activePathEl.getPointAtLength(activePathLen * eased);
        if (activeHeadEl && pt) {
          activeHeadEl.setAttribute('cx', pt.x);
          activeHeadEl.setAttribute('cy', pt.y);
          activeHeadEl.style.opacity = isIdleZero ? '0' : (eased >= 0.99 ? '0.65' : '1');
        }
        if (activeFlowEl) {
          activeFlowEl.style.opacity = eased > 0.65 ? '0.8' : '0';
        }
        elPulseGroup.style.opacity = isIdleZero ? '0' : '1';
      }

      // Update live miniature monitor (also feeds the live 3D Monitor screen texture!)
      miniMonitor.setState({
        mode: sc.monitorMode,
        stepIndex: state.stepIdx,
        totalSteps: sc.steps.length,
        stepProgress: state.stepProgress,
        active: state.playing
      });
      miniMonitor.render(dt);

      // Update real Three.js 3D scene when in 3D mode
      if (scene3d && state.viewMode === '3d') {
        scene3d.update(dt, state);
      }

      // Keep floating callout smoothly synced in both 2D and 3D
      updateCalloutScreenPosition();

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // ---------------- EVENTS & INTERACTIONS ----------------
  function bindEvents() {
    // Global gentle click sound on all UI buttons (except step dots & W key which have their own variant)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.classList.contains('step-node') || btn.id === 'btn-key-w') return;
      playClickSound('default');
    });

    // View mode buttons
    document.querySelectorAll('#view-mode-group .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => setViewMode(btn.dataset.view));
    });

    // Layer mode buttons
    document.querySelectorAll('#layer-mode-group .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => setLayerMode(btn.dataset.layer));
    });

    // Level mode buttons
    document.querySelectorAll('#level-mode-group .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => setLevel(btn.dataset.level));
    });

    // Toggles
    const btnGpu = document.getElementById('btn-toggle-gpu');
    btnGpu.addEventListener('click', () => {
      state.showGpu = !state.showGpu;
      btnGpu.classList.toggle('active', state.showGpu);
      elBoardPlane.classList.toggle('hide-gpu', !state.showGpu);
      if (scene3d) scene3d.setShowGpu(state.showGpu);
    });

    const btnLabels = document.getElementById('btn-toggle-labels');
    btnLabels.addEventListener('click', () => {
      state.showLabels = !state.showLabels;
      btnLabels.classList.toggle('active', state.showLabels);
      elBoardPlane.classList.toggle('hide-labels', !state.showLabels);
      if (scene3d) scene3d.setShowLabels(state.showLabels);
    });

    if (elVoiceBtn) {
      elVoiceBtn.addEventListener('click', () => {
        state.voiceEnabled = !state.voiceEnabled;
        elVoiceBtn.classList.toggle('active', state.voiceEnabled);
        elVoiceBtn.textContent = state.voiceEnabled ? '🎙️ Hlas' : '🔇 Hlas';
        if (!state.voiceEnabled) {
          stopVoice();
        } else if (state.playing) {
          playVoiceForCurrentStep();
        }
      });
    }

    const btnSound = document.getElementById('btn-toggle-sound');
    if (btnSound) {
      btnSound.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        btnSound.classList.toggle('active', state.soundEnabled);
        btnSound.textContent = state.soundEnabled ? '🔊 Klik' : '🔇 Klik';
      });
    }

    const btnManual = document.getElementById('btn-manual-step');
    btnManual.addEventListener('click', () => {
      state.manualStep = !state.manualStep;
      btnManual.classList.toggle('active', state.manualStep);
      document.querySelector('.playback-bar').classList.toggle('manual-step-active', state.manualStep);
    });

    // Rear I/O modal
    const modal = document.getElementById('rear-io-modal');
    document.getElementById('btn-rear-io').addEventListener('click', () => modal.classList.remove('hidden'));
    document.getElementById('btn-close-rear-io').addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });

    // Playback controls
    elPlayBtn.addEventListener('click', () => {
      const sc = getScenario();
      if (!state.playing && state.stepIdx === sc.steps.length - 1 && state.stepProgress >= 0.99) {
        selectScenario(state.scenarioIdx, true);
        return;
      }
      state.playing = !state.playing;
      if (state.playing) {
        elCallout.classList.remove('hidden');
        elHotkeyHint.innerHTML = `<kbd>${sc.hotkey}</kbd> ${sc.title} · <span style="color:#94a3b8">Mezerník = pauza, ←/→ = kroky</span>`;
        if (voiceActiveForStep && voiceCurrentSrc && !voiceEndedForStep) {
          voiceAudio.playbackRate = 1.0;
          voiceAudio.play().then(() => {
            if (elVoiceBtn) elVoiceBtn.classList.add('is-speaking');
          }).catch(() => {});
        } else {
          playVoiceForCurrentStep();
        }
      } else {
        voiceAudio.pause();
        if (elVoiceBtn) elVoiceBtn.classList.remove('is-speaking');
      }
      updatePlayBtn();
    });

    document.getElementById('btn-prev').addEventListener('click', () => {
      state.playing = false;
      stopVoice();
      updatePlayBtn();
      enterStep(Math.max(0, state.stepIdx - 1));
      state.stepProgress = 1;
    });

    document.getElementById('btn-stop').addEventListener('click', () => {
      stopVoice();
      miniMonitor.reset(true);
      selectScenario(0, false);
      inspectComponent('CPU');
      modal.classList.add('hidden');
      if (state.viewMode === '3d' && scene3d) {
        scene3d.setCameraPreset('reset');
      } else {
        fitBoardToViewport();
      }
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      const sc = getScenario();
      if (state.stepIdx < sc.steps.length - 1) {
        state.playing = true;
        enterStep(state.stepIdx + 1);
        updatePlayBtn();
      } else {
        selectScenario(state.scenarioIdx, true);
      }
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      selectScenario(state.scenarioIdx, true);
    });

    document.querySelectorAll('.spd-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.speed = parseFloat(btn.dataset.speed);
        // Never change voiceAudio.playbackRate — voice always stays at natural 1.0x speed
        document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    // Interactive [W] keycap on Keyboard peripheral
    elKeyW.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerKeyW();
    });

    // Interactive USB Flash/HDD peripheral click -> launch Scenario 8
    const elUsbDrive = document.getElementById('periph-usbdrive');
    if (elUsbDrive) {
      elUsbDrive.addEventListener('click', (e) => {
        e.stopPropagation();
        const usbIdx = SCENARIOS.findIndex(s => s.id === 'usb_to_nvme');
        if (usbIdx !== -1) selectScenario(usbIdx, true);
      });
    }

    // Interactive Printer peripheral click -> launch Scenario 9
    const elPrinter = document.getElementById('periph-printer');
    if (elPrinter) {
      elPrinter.addEventListener('click', (e) => {
        e.stopPropagation();
        const prIdx = SCENARIOS.findIndex(s => s.id === 'usb_print');
        if (prIdx !== -1) selectScenario(prIdx, true);
      });
    }

    // Camera presets
    document.getElementById('btn-cam-top').addEventListener('click', () => setViewMode('2d'));
    document.getElementById('btn-cam-iso').addEventListener('click', () => setViewMode('3d', 'iso'));
    const btnDetail = document.getElementById('btn-cam-detail');
    if (btnDetail) btnDetail.addEventListener('click', () => setViewMode('3d', 'detail'));
    document.getElementById('btn-cam-io').addEventListener('click', () => setViewMode('3d', 'io'));
    document.getElementById('btn-cam-zoom-in').addEventListener('click', () => {
      if (state.viewMode === '3d' && scene3d) {
        scene3d.zoomBy(1.18);
      } else {
        state.zoom = Math.min(1.5, state.zoom * 1.15);
        applyCamera();
      }
    });
    document.getElementById('btn-cam-zoom-out').addEventListener('click', () => {
      if (state.viewMode === '3d' && scene3d) {
        scene3d.zoomBy(0.85);
      } else {
        state.zoom = Math.max(0.32, state.zoom / 1.15);
        applyCamera();
      }
    });
    document.getElementById('btn-cam-reset').addEventListener('click', () => {
      if (state.viewMode === '3d' && scene3d) {
        scene3d.setCameraPreset('reset');
      } else {
        fitBoardToViewport();
        setViewMode(state.viewMode);
      }
    });

    // Mouse Drag (2D pan/zoom — 3D orbit/pan/zoom is handled directly inside Scene3D)
    let dragging = false;
    let dragMode = 'pan';
    let lastX = 0, lastY = 0;

    elViewport.addEventListener('mousedown', (e) => {
      if (state.viewMode === '3d' && scene3d) return;
      if (e.target.closest('button')) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMode = (state.viewMode === '3d' && e.button === 0 && !e.shiftKey) ? 'orbit' : 'pan';
      elPivot.classList.add('dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (dragMode === 'orbit') {
        state.rotZ = Math.max(-75, Math.min(75, state.rotZ + dx * 0.35));
        state.rotX = Math.max(12, Math.min(74, state.rotX - dy * 0.35));
      } else {
        state.panX += dx;
        state.panY += dy;
      }
      applyCamera();
    });

    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      elPivot.classList.remove('dragging');
      updateCalloutScreenPosition();
    });

    elViewport.addEventListener('contextmenu', (e) => e.preventDefault());

    elViewport.addEventListener('wheel', (e) => {
      if (state.viewMode === '3d' && scene3d) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      state.zoom = Math.max(0.32, Math.min(1.65, state.zoom * factor));
      applyCamera();
    }, { passive: false });

    // Real Keyboard Shortcuts!
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();

      if (k === 'w') {
        e.preventDefault();
        triggerKeyW();
      } else if (k === ' ') {
        e.preventDefault();
        elPlayBtn.click();
      } else if (k === 'arrowright') {
        e.preventDefault();
        document.getElementById('btn-next').click();
      } else if (k === 'arrowleft') {
        e.preventDefault();
        document.getElementById('btn-prev').click();
      } else if (k === 'r') {
        selectScenario(state.scenarioIdx, true);
      } else if (k >= '1' && k <= String(SCENARIOS.length)) {
        selectScenario(parseInt(k, 10) - 1, true);
      } else if (k === 'escape') {
        modal.classList.add('hidden');
      } else {
        const matchIdx = SCENARIOS.findIndex(s => s.hotkey && s.hotkey.toLowerCase() === k);
        if (matchIdx !== -1) {
          e.preventDefault();
          selectScenario(matchIdx, true);
        }
      }
    });

    window.addEventListener('resize', () => {
      fitBoardToViewport();
      if (scene3d) scene3d.resize();
    });
  }

  init();
})();
