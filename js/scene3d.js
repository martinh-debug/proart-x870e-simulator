/**
 * ASUS ProArt X870E-CREATOR WIFI — Skutečný Three.js (WebGL) 3D režim
 * Vyvážený výukový 3D detail (60 FPS), 360° otáčení, animované sundávání chladičů,
 * osazené 3D komponenty, okolní 3D periferie (včetně živého 3D monitoru a vyjíždějícího papíru
 * z tiskárny) a postupně vykreslované svítící 3D trubice signálu.
 */
window.BoardSim = window.BoardSim || {};

window.BoardSim.Scene3D = class Scene3D {
  constructor(container, options = {}) {
    this.container = container;
    this.onSelectComponent = options.onSelectComponent || (() => {});
    this.onSelectPeripheral = options.onSelectPeripheral || (() => {});
    this.miniMonitorCanvas = options.miniMonitorCanvas || null;

    this.COMPONENTS = window.BoardSim.COMPONENTS;
    this.BUS_TYPES = window.BoardSim.BUS_TYPES;
    this.TEX_DATA = window.BoardSim.TEX_DATA || {};

    this.active = false;
    this.layerMode = 'dressed';
    this.showGpu = true;
    this.showLabels = true;
    this.activeCompId = null;
    this.selectedCompId = 'CPU';
    this.activeScenario = null;
    this.stepIdx = 0;
    this.stepProgress = 0;
    this.playing = false;
    this.t = 0;

    // 100 px = 1.0 Three.js unit, PCB centered around (438, 522)
    this.SCALE = 0.01;
    this.CX = 438;
    this.CY = 522;

    // Smooth damped spherical orbit camera
    this.camState = {
      theta: 0.42,       // azimuth around Y (radians)
      phi: 0.78,         // polar angle from top (0.08 = almost top-down, 1.48 = side)
      radius: 14.4,
      tx: -0.45,
      ty: 0.25,
      tz: 0.15
    };
    this.camTarget = { ...this.camState };

    // Animated states
    this.heatsinkLift = 0;       // 0 = mounted, 1 = lifted & transparent
    this.gpuAlpha = 1;
    this.keyWPress = 0;          // 0..1 keycap depression animation
    this.printerSheetProg = 0;   // 0..1 printed page extension
    this.monitorTargetZ = this._z(915);

    // References to animated meshes
    this.gpuFans = [];
    this.heatsinkMats = [];
    this.gpuMaterials = [];
    this.cpuDieMeshes = [];
    this.ramLightBars = [];
    this.qledMeshes = {};
    this.qledLights = {};
    this.peripherals = {};
    this.pickables = [];
    this.compHighlightBoxes = {};

    // Active signal 3D tube state
    this.completedGroup = null;
    this.activeTubeMesh = null;
    this.activeExtraTubes = [];
    this.activeCurve = null;
    this.activeHeadMesh = null;
    this.activePulseRing = null;
    this.hasPulseTarget = false;
    this.signalLight = null;
    this.activeTotalIndices = 0;

    // HTML overlay for crisp 3D labels
    this.labelsLayer = null;
    this.labelEls = {};

    this._initScene();
    this._initTextures();
    this._buildStudioFloor();
    this._buildMotherboard();
    this._buildHeatsinks();
    this._buildComponents();
    this._buildPeripherals();
    this._buildSignalRig();
    this._buildLabelsOverlay();
    this._bindInteractions();
    this.resize();
  }

  _x(px) { return (px - this.CX) * this.SCALE; }
  _z(py) { return (py - this.CY) * this.SCALE; }
  _v(px, py, y = 0) { return new THREE.Vector3(this._x(px), y, this._z(py)); }

  // ---------------- SCENE & RENDERER ----------------
  _initScene() {
    this.scene = new THREE.Scene();

    const w = Math.max(300, this.container.clientWidth || 800);
    const h = Math.max(300, this.container.clientHeight || 600);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.className = 'three-canvas';

    this.container.appendChild(this.renderer.domElement);

    // Balanced studio lighting (ProArt warm key + cool cyan rim)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b101b, 0.95);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4df, 1.05);
    key.position.set(7, 13, 8);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-10, 7, -6);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xc8a45d, 0.35);
    fill.position.set(2, 4, -10);
    this.scene.add(fill);

    // Dynamic light traveling with the active signal head
    this.signalLight = new THREE.PointLight(0x00e5ff, 0, 3.6, 1.6);
    this.signalLight.position.set(0, 1, 0);
    this.scene.add(this.signalLight);

    this.root = new THREE.Group();
    this.scene.add(this.root);
  }

  // ---------------- TEXTURES (100% OFFLINE CORS-FREE) ----------------
  _loadDataTexture(dataUri, isColor = true) {
    const tex = new THREE.Texture();
    if (!dataUri) return tex;
    const img = new Image();
    img.onload = () => {
      tex.image = img;
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      if (isColor) tex.encoding = THREE.sRGBEncoding;
      tex.needsUpdate = true;
    };
    img.src = dataUri;
    return tex;
  }

  _buildSchematicTexture() {
    const c = document.createElement('canvas');
    c.width = 876;
    c.height = 1044;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0c121e';
    ctx.fillRect(0, 0, 876, 1044);

    // Blueprint grid
    ctx.strokeStyle = 'rgba(200, 164, 93, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 876; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1044); ctx.stroke();
    }
    for (let y = 0; y < 1044; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(876, y); ctx.stroke();
    }

    // ATX PCB border
    ctx.strokeStyle = '#c8a45d';
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 21, 816, 1016);

    // Gold audio shielding line
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(52, 505); ctx.lineTo(135, 505); ctx.lineTo(164, 534); ctx.lineTo(164, 1037);
    ctx.stroke();
    ctx.setLineDash([]);

    // Component blueprint boxes
    ctx.font = '700 13px Consolas, monospace';
    ctx.textAlign = 'center';
    Object.values(this.COMPONENTS).forEach(comp => {
      const rects = comp.rects || [{ x: comp.x, y: comp.y, w: comp.w, h: comp.h }];
      rects.forEach((r, idx) => {
        ctx.fillStyle = 'rgba(20, 32, 52, 0.85)';
        ctx.strokeStyle = comp.id === 'CPU' ? '#e7c982' : (comp.id.startsWith('X870E') ? '#f59e0b' : 'rgba(125, 211, 252, 0.65)');
        ctx.lineWidth = 2;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        if (idx === 0) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(comp.shortLabel, r.x + r.w / 2, r.y + r.h / 2 + 5);
        }
      });
    });

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _initTextures() {
    this.textures = {
      dressed: this._loadDataTexture(this.TEX_DATA.dressed, true),
      bare: this._loadDataTexture(this.TEX_DATA.bare, true),
      schematic: this._buildSchematicTexture(),
      rearIO: this._loadDataTexture(this.TEX_DATA.rearIO, true)
    };
    // Crop black top/bottom margins of square rear_io.webp so ports fill the 3D Rear I/O wall cleanly
    this.textures.rearIO.wrapS = THREE.ClampToEdgeWrapping;
    this.textures.rearIO.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.rearIO.repeat.set(0.92, 0.29);
    this.textures.rearIO.offset.set(0.04, 0.355);

    if (this.miniMonitorCanvas) {
      this.monitorScreenTex = new THREE.CanvasTexture(this.miniMonitorCanvas);
      this.monitorScreenTex.encoding = THREE.sRGBEncoding;
    }
  }

  // ---------------- STUDIO FLOOR ----------------
  _buildStudioFloor() {
    const grid = new THREE.GridHelper(28, 28, 0x3b4861, 0x162033);
    grid.position.y = -0.34;
    grid.material.opacity = 0.38;
    grid.material.transparent = true;
    this.root.add(grid);

    // Subtle dark reflective base plate under board
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ color: 0x060910, roughness: 0.9, metalness: 0.1 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.35;
    this.root.add(base);
  }

  // ---------------- MOTHERBOARD PCB ----------------
  _buildMotherboard() {
    const pcbW = 8.16;
    const pcbH = 10.16;
    const pcbThick = 0.14;
    const pcbCx = this._x(460); // (52+868)/2
    const pcbCz = this._z(529); // (21+1037)/2

    // Solid dark PCB slab with metallic copper-gold rim feel
    const pcbSideMat = new THREE.MeshStandardMaterial({ color: 0x151b26, roughness: 0.55, metalness: 0.45 });
    const pcbBotMat = new THREE.MeshStandardMaterial({ color: 0x0d121a, roughness: 0.75, metalness: 0.25 });
    const pcbBody = new THREE.Mesh(
      new THREE.BoxGeometry(pcbW, pcbThick, pcbH),
      [pcbSideMat, pcbSideMat, pcbBotMat, pcbBotMat, pcbSideMat, pcbSideMat]
    );
    pcbBody.position.set(pcbCx, -pcbThick / 2, pcbCz);
    this.root.add(pcbBody);

    // Top high-res textured surface plane (exact 8.76 x 10.44 matching 0..876, 0..1044)
    this.pcbTopMat = new THREE.MeshStandardMaterial({
      map: this.textures.dressed,
      roughness: 0.62,
      metalness: 0.18
    });
    const topPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.76, 10.44), this.pcbTopMat);
    topPlane.rotation.x = -Math.PI / 2;
    topPlane.position.set(0, 0.005, 0);
    this.root.add(topPlane);

    // 9 brass ATX mounting standoffs under PCB
    const standoffGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 12);
    const standoffMat = new THREE.MeshStandardMaterial({ color: 0xc8a45d, metalness: 0.85, roughness: 0.3 });
    const holes = [
      [85, 55], [460, 55], [840, 55],
      [85, 540], [460, 540], [840, 540],
      [85, 1005], [460, 1005], [840, 1005]
    ];
    holes.forEach(([hx, hy]) => {
      const m = new THREE.Mesh(standoffGeo, standoffMat);
      m.position.set(this._x(hx), -0.24, this._z(hy));
      this.root.add(m);
    });
  }

  // ---------------- ANIMATED REMOVABLE HEATSINKS ----------------
  _makeHeatsinkMat(color, metalness = 0.65, roughness = 0.35, baseOpacity = 1.0) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      transparent: true,
      opacity: baseOpacity
    });
    mat.userData.baseOpacity = baseOpacity;
    this.heatsinkMats.push(mat);
    return mat;
  }

  _addBoxTo(parent, x, y, w, h, height3D, yBase, mat, compId = null) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w * this.SCALE, height3D, h * this.SCALE),
      mat
    );
    mesh.position.set(this._x(x + w / 2), yBase + height3D / 2, this._z(y + h / 2));
    if (compId) {
      mesh.userData.compId = compId;
      this.pickables.push(mesh);
    }
    parent.add(mesh);
    return mesh;
  }

  _buildHeatsinks() {
    this.heatsinksGroup = new THREE.Group();
    this.root.add(this.heatsinksGroup);

    const blackAlu = this._makeHeatsinkMat(0x181c24, 0.72, 0.32, 1.0);
    const darkArmor = this._makeHeatsinkMat(0x1f2430, 0.58, 0.40, 1.0);
    const smokedShroud = this._makeHeatsinkMat(0x3a352c, 0.35, 0.18, 0.74);
    const goldAccent = this._makeHeatsinkMat(0xd4af37, 0.88, 0.24, 1.0);

    // 1. ProArt Translucent Smoked Rear I/O Shroud
    this._addBoxTo(this.heatsinksGroup, 14, 8, 120, 480, 1.04, 0.01, smokedShroud);
    this._addBoxTo(this.heatsinksGroup, 128, 14, 10, 468, 1.06, 0.01, goldAccent);

    // 2. Left & Top VRM Heatsinks (Anodized Black + Gold trim)
    this._addBoxTo(this.heatsinksGroup, 138, 86, 178, 366, 0.90, 0.01, blackAlu, 'VRM');
    this._addBoxTo(this.heatsinksGroup, 294, 72, 296, 82, 0.84, 0.01, blackAlu, 'VRM');
    this._addBoxTo(this.heatsinksGroup, 298, 76, 288, 6, 0.86, 0.01, goldAccent);

    // 3. M.2_1 Q-Release Heatsink
    this._addBoxTo(this.heatsinksGroup, 250, 524, 310, 68, 0.30, 0.01, darkArmor, 'M2_1');

    // 4. Central Chipset Armor + Iconic Golden ProArt Square over X870E #2
    this._addBoxTo(this.heatsinksGroup, 200, 658, 370, 106, 0.24, 0.01, darkArmor, 'X870E_1');
    this._addBoxTo(this.heatsinksGroup, 576, 646, 224, 128, 0.28, 0.01, blackAlu, 'X870E_2');
    // Gold perimeter lines on ProArt square heatsink
    this._addBoxTo(this.heatsinksGroup, 578, 648, 220, 5, 0.30, 0.01, goldAccent);
    this._addBoxTo(this.heatsinksGroup, 578, 769, 220, 5, 0.30, 0.01, goldAccent);
    this._addBoxTo(this.heatsinksGroup, 578, 648, 5, 126, 0.30, 0.01, goldAccent);
    this._addBoxTo(this.heatsinksGroup, 793, 648, 5, 126, 0.30, 0.01, goldAccent);

    // 5. Lower M.2_3 / M.2_4 Long Heatsink
    this._addBoxTo(this.heatsinksGroup, 168, 862, 672, 72, 0.22, 0.01, blackAlu, 'M2_3');
    this._addBoxTo(this.heatsinksGroup, 280, 922, 480, 8, 0.24, 0.01, goldAccent);
  }

  // ---------------- UNDER-THE-HOOD 3D COMPONENTS ----------------
  _buildComponents() {
    this.compGroup = new THREE.Group();
    this.root.add(this.compGroup);

    const metalSilver = new THREE.MeshStandardMaterial({ color: 0xb8c4d4, metalness: 0.85, roughness: 0.25 });
    const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x161b24, metalness: 0.15, roughness: 0.65 });
    const siliconDie = new THREE.MeshStandardMaterial({ color: 0x263244, metalness: 0.92, roughness: 0.12 });
    const greenSub = new THREE.MeshStandardMaterial({ color: 0x0e6b4e, metalness: 0.25, roughness: 0.45 });
    const icBlack = new THREE.MeshStandardMaterial({ color: 0x12161e, metalness: 0.3, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.25 });

    // --- 1. Rear I/O Metallic Tower with REAL rear_io.webp mapped onto outer -X wall! ---
    const ioSideMat = new THREE.MeshStandardMaterial({ color: 0x272e3a, metalness: 0.72, roughness: 0.35 });
    const ioFrontMat = new THREE.MeshStandardMaterial({
      map: this.textures.rearIO,
      roughness: 0.4,
      metalness: 0.35
    });
    const ioTower = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.88, 4.66),
      [ioSideMat, ioFrontMat, ioSideMat, ioSideMat, ioSideMat, ioSideMat]
    );
    ioTower.position.set(this._x(68), 0.45, this._z(251));
    this.compGroup.add(ioTower);

    // Invisible click hitboxes for individual Rear I/O zones
    ['DPIN_HDMI', 'USB_REAR', 'LAN_PORTS', 'WIFI7', 'AUDIO_IO'].forEach(id => {
      const c = this.COMPONENTS[id];
      if (!c) return;
      const hb = this._addBoxTo(
        this.compGroup, c.x, c.y, c.w, c.h, 0.94, 0.01,
        new THREE.MeshBasicMaterial({ visible: false }), id
      );
      hb.userData.compId = id;
    });

    // --- 2. DIGI+ VRM 16+2+2 Ferrite Chokes & Solid Capacitors ---
    const chokeMat = new THREE.MeshStandardMaterial({ color: 0x5c6472, metalness: 0.55, roughness: 0.42 });
    const capGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.22, 12);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x262c38, metalness: 0.65, roughness: 0.3 });

    for (let i = 0; i < 10; i++) {
      this._addBoxTo(this.compGroup, 300 + i * 27, 84, 21, 24, 0.20, 0.01, chokeMat, 'VRM');
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(this._x(310 + i * 27), 0.12, this._z(122));
      cap.userData.compId = 'VRM';
      this.pickables.push(cap);
      this.compGroup.add(cap);
    }
    for (let i = 0; i < 9; i++) {
      this._addBoxTo(this.compGroup, 294, 152 + i * 32, 24, 22, 0.20, 0.01, chokeMat, 'VRM');
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(this._x(334), 0.12, this._z(163 + i * 32));
      cap.userData.compId = 'VRM';
      this.pickables.push(cap);
      this.compGroup.add(cap);
    }

    // --- 3. Socket AM5 + AMD Ryzen 9000 CPU (with internal chiplets!) ---
    this._addBoxTo(this.compGroup, 404, 206, 180, 222, 0.10, 0.01, metalSilver, 'CPU');
    this.cpuIhsMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.82,
      roughness: 0.22,
      transparent: true,
      opacity: 0.94
    });
    this.cpuIhsMesh = this._addBoxTo(this.compGroup, 428, 240, 132, 154, 0.18, 0.11, this.cpuIhsMat, 'CPU');

    // Internal CCD1, CCD2, I/O Die (visible through translucent IHS when CPU active or bare PCB!)
    const dieMatCCD = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x0088aa, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.2 });
    const dieMatIOD = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x997400, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.2 });
    this.cpuDieMeshes.push(this._addBoxTo(this.compGroup, 444, 260, 42, 46, 0.08, 0.14, dieMatCCD));
    this.cpuDieMeshes.push(this._addBoxTo(this.compGroup, 502, 260, 42, 46, 0.08, 0.14, dieMatCCD));
    this.cpuDieMeshes.push(this._addBoxTo(this.compGroup, 444, 322, 100, 54, 0.08, 0.14, dieMatIOD));

    // --- 4. 4× Standing DDR5 RAM Sticks ---
    const ramBodyMat = new THREE.MeshStandardMaterial({ color: 0x141923, metalness: 0.65, roughness: 0.35 });
    [668, 698, 732, 762].forEach(rx => {
      // DIMM Slot base
      this._addBoxTo(this.compGroup, rx, 86, 18, 444, 0.18, 0.01, darkPlastic, 'RAM');
      // Vertical ProArt DDR5 stick
      this._addBoxTo(this.compGroup, rx + 3, 94, 12, 428, 0.72, 0.19, ramBodyMat, 'RAM');
      // Top diffuser LED bar (glows emerald when RAM active!)
      const barMat = new THREE.MeshStandardMaterial({
        color: 0xc8a45d,
        emissive: 0x10b981,
        emissiveIntensity: 0.12,
        roughness: 0.25,
        metalness: 0.5
      });
      this.ramLightBars.push(barMat);
      this._addBoxTo(this.compGroup, rx + 4, 96, 10, 424, 0.07, 0.91, barMat, 'RAM');
    });

    // --- 5. PCIe SafeSlots (Gen5 #1, Gen5 #2, Gen4) ---
    this._addBoxTo(this.compGroup, 184, 608, 352, 34, 0.24, 0.01, metalSilver, 'PCIE_1');
    this._addBoxTo(this.compGroup, 184, 816, 352, 32, 0.22, 0.01, metalSilver);
    this._addBoxTo(this.compGroup, 184, 954, 328, 30, 0.20, 0.01, darkPlastic);

    // --- 6. Discrete ProArt GeForce RTX GPU Card (in PCIEX16(G5)_1) ---
    this.gpuGroup = new THREE.Group();
    this.root.add(this.gpuGroup);

    const makeGpuMat = (color, metalness = 0.6, roughness = 0.35, opacity = 0.92) => {
      const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true, opacity });
      m.userData.baseOpacity = opacity;
      this.gpuMaterials.push(m);
      return m;
    };
    const gpuBodyMat = makeGpuMat(0x161b26, 0.68, 0.32, 0.90);
    const gpuGoldMat = makeGpuMat(0xd4af37, 0.88, 0.25, 0.95);
    const gpuBracketMat = makeGpuMat(0x94a3b8, 0.85, 0.25, 0.95);
    const gpuFanMat = makeGpuMat(0x0b0f17, 0.4, 0.5, 0.95);

    // Standing GPU Shroud centered on PCIEX16(G5)_1 (y = 625)
    this._addBoxTo(this.gpuGroup, 72, 594, 520, 62, 1.56, 0.26, gpuBodyMat, 'PCIE_1');
    // Gold ProArt accent strip along top edge of GPU
    this._addBoxTo(this.gpuGroup, 76, 594, 512, 8, 0.08, 1.82, gpuGoldMat, 'PCIE_1');
    // 16-pin 12VHPWR GPU Power Socket on top-right edge of GPU
    this._addBoxTo(this.gpuGroup, 496, 610, 38, 30, 0.16, 1.82, gpuFanMat, 'PCIE_1');
    this._addBoxTo(this.gpuGroup, 500, 614, 30, 22, 0.04, 1.98, gpuGoldMat, 'PCIE_1');
    // Rear metal bracket on left side of GPU
    this._addBoxTo(this.gpuGroup, 62, 590, 12, 70, 1.72, 0.16, gpuBracketMat, 'PCIE_1');

    // 3 Spinning 3D Fans on the front (+Z) side of the GPU shroud
    [168, 332, 496].forEach(fx => {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(this._x(fx), 1.04, this._z(657));

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 24), gpuGoldMat);
      fanGroup.add(ring);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), gpuGoldMat);
      hub.rotation.x = Math.PI / 2;
      fanGroup.add(hub);

      for (let b = 0; b < 7; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.03), gpuFanMat);
        const ang = (b / 7) * Math.PI * 2;
        blade.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, 0);
        blade.rotation.z = ang + 0.35;
        fanGroup.add(blade);
      }

      this.gpuFans.push(fanGroup);
      this.gpuGroup.add(fanGroup);
    });

    // --- 7. M.2_1 NVMe SSD (visible under Q-Release heatsink!) ---
    this._addBoxTo(this.compGroup, 266, 536, 276, 46, 0.07, 0.04, icBlack, 'M2_1');
    this._addBoxTo(this.compGroup, 300, 543, 44, 32, 0.06, 0.11, metalSilver, 'M2_1'); // Gen5 Controller
    this._addBoxTo(this.compGroup, 368, 542, 62, 34, 0.05, 0.11, siliconDie, 'M2_1'); // NAND 1
    this._addBoxTo(this.compGroup, 446, 542, 62, 34, 0.05, 0.11, siliconDie, 'M2_1'); // NAND 2

    // --- 8. Dual AMD X870E Silicon Dies (Prom21 #1 & #2) ---
    [
      { id: 'X870E_1', cx: 276, cy: 716 },
      { id: 'X870E_2', cx: 679, cy: 717 }
    ].forEach(c => {
      this._addBoxTo(this.compGroup, c.cx - 34, c.cy - 34, 68, 68, 0.07, 0.01, greenSub, c.id);
      this._addBoxTo(this.compGroup, c.cx - 16, c.cy - 16, 32, 32, 0.05, 0.08, siliconDie, c.id);
    });

    // --- 9. Specific PCB ICs (calibrated to exact pixel positions!) ---
    // UEFI BIOS ROM (8-pin SOIC at 162..196, 656..700)
    this._addBoxTo(this.compGroup, 165, 660, 28, 36, 0.09, 0.01, icBlack, 'BIOS_CHIP');
    // Super I/O Nuvoton (74..140, 738..804)
    this._addBoxTo(this.compGroup, 78, 742, 58, 58, 0.10, 0.01, icBlack, 'SUPER_IO');
    // Realtek ALC1220P (74..116, 872..916) + 4 Gold Audio Capacitors
    this._addBoxTo(this.compGroup, 76, 874, 38, 40, 0.09, 0.01, icBlack, 'AUDIO_CODEC');
    [[82, 948], [108, 948], [82, 982], [108, 982]].forEach(([ax, ay]) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 14), goldMat);
      cap.position.set(this._x(ax), 0.13, this._z(ay));
      cap.userData.compId = 'AUDIO_CODEC';
      this.pickables.push(cap);
      this.compGroup.add(cap);
    });
    // ASMedia ASM4242 USB4 Controller
    this._addBoxTo(this.compGroup, 168, 170, 40, 44, 0.09, 0.01, icBlack, 'ASM4242');
    // M.2_3 / M.2_4 hit area
    this._addBoxTo(this.compGroup, 172, 870, 280, 54, 0.06, 0.01, icBlack, 'M2_3');

    // --- 10. Power Connectors, CMOS CR2032 Battery, F_PANEL & Live 3D Q-LEDs ---
    this._addBoxTo(this.compGroup, 822, 232, 46, 184, 0.42, 0.01, darkPlastic, 'ATX_PWR');
    this._addBoxTo(this.compGroup, 186, 12, 66, 44, 0.38, 0.01, darkPlastic, 'CPU_12V');
    this._addBoxTo(this.compGroup, 260, 12, 66, 44, 0.38, 0.01, darkPlastic, 'CPU_12V');
    this._addBoxTo(this.compGroup, 800, 990, 62, 40, 0.22, 0.01, darkPlastic, 'F_PANEL');

    // CR2032 Coin Battery
    const batt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 24), metalSilver);
    batt.position.set(this._x(757), 0.08, this._z(983));
    batt.userData.compId = 'BATTERY';
    this.pickables.push(batt);
    this.compGroup.add(batt);

    // 4 Real 3D Q-LEDs (CPU red, DRAM yellow, VGA white, BOOT green)
    const qledDefs = [
      { key: 'cpu',  dx: -15, col: 0xef4444 },
      { key: 'dram', dx: -5,  col: 0xfacc15 },
      { key: 'vga',  dx: 5,   col: 0xffffff },
      { key: 'boot', dx: 15,  col: 0x4ade80 }
    ];
    qledDefs.forEach(q => {
      const m = new THREE.MeshStandardMaterial({
        color: 0x222938,
        emissive: q.col,
        emissiveIntensity: 0,
        roughness: 0.2
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.14), m);
      led.position.set(this._x(839 + q.dx), 0.06, this._z(101));
      led.userData.compId = 'Q_LEDS';
      this.pickables.push(led);
      this.compGroup.add(led);
      this.qledMeshes[q.key] = led;
    });
    this.qledPointLight = new THREE.PointLight(0xef4444, 0, 2.2);
    this.qledPointLight.position.set(this._x(839), 0.35, this._z(101));
    this.compGroup.add(this.qledPointLight);

    // Pre-build subtle highlight wireframes for every component (shown on hover / active / selected)
    Object.values(this.COMPONENTS).forEach(comp => {
      const group = new THREE.Group();
      const rects = comp.rects || [{ x: comp.x, y: comp.y, w: comp.w, h: comp.h }];
      rects.forEach(r => {
        const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w * this.SCALE, 0.35, r.h * this.SCALE));
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0xe7c982, transparent: true, opacity: 0.9 })
        );
        line.position.set(this._x(r.x + r.w / 2), 0.22, this._z(r.y + r.h / 2));
        group.add(line);
      });
      group.visible = false;
      this.root.add(group);
      this.compHighlightBoxes[comp.id] = group;
    });
  }

  // ---------------- SIMPLE 3D EXTERNAL PERIPHERALS ----------------
  _buildPeripherals() {
    this.periphGroup = new THREE.Group();
    this.root.add(this.periphGroup);

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, metalness: 0.45, roughness: 0.45 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x2c364b, metalness: 0.55, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.7, metalness: 0.2 });

    const leftX = this._x(-185);

    const registerPeriph = (id, group, hitMesh, scenarioId = null) => {
      group.userData.periphId = id;
      if (hitMesh && scenarioId) {
        hitMesh.userData.scenarioId = scenarioId;
        this.pickables.push(hitMesh);
      }
      this.peripherals[id] = group;
      this.periphGroup.add(group);
    };

    // 1. 3D Keyboard (with clickable glowing W keycap!)
    const kb = new THREE.Group();
    kb.position.set(leftX - 0.5, 0, this._z(100));
    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.95), chassisMat);
    kbBase.position.y = 0.09;
    kb.add(kbBase);
    // Key rows
    const keyMat = new THREE.MeshStandardMaterial({ color: 0x0f141e, roughness: 0.5 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const isW = (r === 1 && c === 2);
        const km = isW
          ? new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0x00e5ff, emissiveIntensity: 0.45, roughness: 0.25 })
          : keyMat;
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), km);
        k.position.set(-0.68 + c * 0.17, 0.22, -0.28 + r * 0.18);
        if (isW) {
          this.keyWMesh = k;
          k.userData.scenarioId = 'key_w_move';
          this.pickables.push(k);
        }
        kb.add(k);
      }
    }
    registerPeriph('keyboard', kb, kbBase, 'key_w_move');

    // 2. 3D USB Flash Drive / External SSD
    const usb = new THREE.Group();
    usb.position.set(leftX - 0.15, 0, this._z(210));
    const usbBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.38), accentMat);
    usbBody.position.y = 0.14;
    usb.add(usbBody);
    const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 }));
    usbPlug.position.set(0.58, 0.14, 0);
    usb.add(usbPlug);
    const usbLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.9 }));
    usbLed.position.set(-0.26, 0.26, 0);
    usb.add(usbLed);
    registerPeriph('usbdrive', usb, usbBody, 'usb_to_nvme');

    // 3. 3D 10GbE Router
    const router = new THREE.Group();
    router.position.set(leftX - 0.3, 0, this._z(310));
    const rBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.66), chassisMat);
    rBox.position.y = 0.14;
    router.add(rBox);
    [-0.45, 0.45].forEach(ax => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.85, 8), accentMat);
      ant.position.set(ax, 0.65, -0.2);
      ant.rotation.z = ax < 0 ? 0.18 : -0.18;
      router.add(ant);
    });
    const rLed = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 }));
    rLed.position.set(0, 0.16, 0.34);
    router.add(rLed);
    registerPeriph('router', router, rBox, 'lan_10g');

    // 4. 3D USB Printer (with animated emerging paper sheet — wide clearance below for emerging paper!)
    const printer = new THREE.Group();
    printer.position.set(leftX - 0.35, 0, this._z(440));
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.54, 0.84), chassisMat);
    pBody.position.y = 0.27;
    printer.add(pBody);
    const pTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.68), accentMat);
    pTop.position.y = 0.56;
    printer.add(pTop);
    // Input paper stack
    const pIn = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }));
    pIn.position.set(0, 0.68, -0.28);
    pIn.rotation.x = -0.28;
    printer.add(pIn);
    // Animated output paper sheet
    this.printerSheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.025, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    this.printerSheet.position.set(0, 0.16, 0.25);
    this.printerSheet.scale.z = 0.05;
    printer.add(this.printerSheet);
    registerPeriph('printer', printer, pBody, 'usb_print');

    // 5. 3D ASUS Wi-Fi 7 Q-Antenna (generous clearance below printer paper output)
    const wifi = new THREE.Group();
    wifi.position.set(leftX - 0.1, 0, this._z(625));
    const wBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), chassisMat);
    wBase.position.y = 0.06;
    wifi.add(wBase);
    const wFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.36), accentMat);
    wFin.position.set(0, 0.58, 0);
    wFin.rotation.x = -0.18;
    wifi.add(wFin);
    const wTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.96, 0.05), goldMat);
    wTrim.position.set(0, 0.58, 0.16);
    wTrim.rotation.x = -0.18;
    wifi.add(wTrim);
    registerPeriph('wifi_ant', wifi, wFin, 'wifi7_bt');

    // 6. 3D Headphones
    const hp = new THREE.Group();
    hp.position.set(leftX - 0.2, 0, this._z(760));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 24, Math.PI), accentMat);
    band.position.y = 0.44;
    hp.add(band);
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x15222a, emissive: 0x2dd4bf, emissiveIntensity: 0.15, roughness: 0.4 });
    this.hpCupMat = cupMat;
    [-0.42, 0.42].forEach(cx => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 18), cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(cx, 0.34, 0);
      hp.add(cup);
    });
    registerPeriph('headphones', hp, band, 'audio_out');

    // 7. 3D ProArt Monitor with LIVE Mini-Monitor CanvasTexture!
    const mon = new THREE.Group();
    mon.position.set(leftX - 0.7, 0, this._z(915));
    mon.rotation.y = 0.48; // slightly angled toward the viewer
    const mStandBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.72), chassisMat);
    mStandBase.position.y = 0.04;
    mon.add(mStandBase);
    const mNeck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.14), accentMat);
    mNeck.position.set(0, 0.56, -0.18);
    mon.add(mNeck);
    const mBezel = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.38, 0.12), chassisMat);
    mBezel.position.set(0, 1.36, -0.06);
    mon.add(mBezel);
    const mGoldBar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.05, 0.13), goldMat);
    mGoldBar.position.set(0, 0.68, -0.06);
    mon.add(mGoldBar);
    const mScreenMat = new THREE.MeshBasicMaterial({
      map: this.monitorScreenTex || null,
      color: 0xffffff
    });
    const mScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.22), mScreenMat);
    mScreen.position.set(0, 1.37, 0.01);
    mon.add(mScreen);
    registerPeriph('monitor', mon, mBezel);

    // 8. 3D 1000W PSU (Right side) + physical braided cables to ATX_PWR & CPU_12V
    const psu = new THREE.Group();
    psu.position.set(this._x(1020), 0, this._z(324));
    const psuBox = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 1.75), chassisMat);
    psuBox.position.y = 0.525;
    psu.add(psuBox);
    const psuGrille = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 24), goldMat);
    psuGrille.rotation.x = Math.PI / 2;
    psuGrille.position.y = 1.06;
    psu.add(psuGrille);
    registerPeriph('psu', psu, psuBox, 'power_post');

    // Physical braided power cables from 1000W PSU (matched 1:1 to Scenario 1 step p2 power paths!)
    const plugMat = new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.55, metalness: 0.35 });

    // 1) 24-pin ATX Main Power Cable (PSU -> ATX_PWR)
    const atxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this._x(945), 0.42, this._z(324)),
      new THREE.Vector3(this._x(895), 0.58, this._z(324)),
      new THREE.Vector3(this._x(845), 0.44, this._z(324))
    ]);
    this.periphGroup.add(new THREE.Mesh(new THREE.TubeGeometry(atxCurve, 14, 0.082, 8, false), cableMat));

    // 2) 2× 8-pin EPS CPU_12V Power Cables (PSU -> top right -> CPU_12V_1 & CPU_12V_2)
    const eps1Path = new THREE.CurvePath();
    eps1Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(940), 0.44, this._z(292)), new THREE.Vector3(this._x(940), 0.44, this._z(26))));
    eps1Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(940), 0.44, this._z(26)), new THREE.Vector3(this._x(219), 0.44, this._z(26))));
    eps1Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(219), 0.44, this._z(26)), new THREE.Vector3(this._x(219), 0.38, this._z(34))));
    this.periphGroup.add(new THREE.Mesh(new THREE.TubeGeometry(eps1Path, 36, 0.048, 8, false), cableMat));
    this._addBoxTo(this.periphGroup, 198, 22, 42, 24, 0.14, 0.38, plugMat, 'CPU_12V');

    const eps2Path = new THREE.CurvePath();
    eps2Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(954), 0.44, this._z(300)), new THREE.Vector3(this._x(954), 0.44, this._z(42))));
    eps2Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(954), 0.44, this._z(42)), new THREE.Vector3(this._x(293), 0.44, this._z(42))));
    eps2Path.add(new THREE.LineCurve3(new THREE.Vector3(this._x(293), 0.44, this._z(42)), new THREE.Vector3(this._x(293), 0.38, this._z(34))));
    this.periphGroup.add(new THREE.Mesh(new THREE.TubeGeometry(eps2Path, 36, 0.048, 8, false), cableMat));
    this._addBoxTo(this.periphGroup, 272, 22, 42, 24, 0.14, 0.38, plugMat, 'CPU_12V');

    // 3) 16-pin 12VHPWR PCIe GPU Power Cable (PSU -> right edge -> arches into top of ProArt RTX GPU!)
    this.gpuCableGroup = new THREE.Group();
    this.root.add(this.gpuCableGroup);
    const gpuPwrCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this._x(945), 0.44, this._z(385)),
      new THREE.Vector3(this._x(945), 0.58, this._z(625)),
      new THREE.Vector3(this._x(640), 1.94, this._z(625)),
      new THREE.Vector3(this._x(538), 2.06, this._z(625)),
      new THREE.Vector3(this._x(515), 1.94, this._z(625))
    ]);
    this.gpuCableGroup.add(new THREE.Mesh(new THREE.TubeGeometry(gpuPwrCurve, 32, 0.062, 8, false), cableMat));
    this._addBoxTo(this.gpuCableGroup, 502, 614, 26, 22, 0.16, 1.94, plugMat, 'PCIE_1');
  }

  // ---------------- 3D GLOWING SIGNAL TUBES ----------------
  _buildSignalRig() {
    this.completedGroup = new THREE.Group();
    this.root.add(this.completedGroup);

    this.activeGroup = new THREE.Group();
    this.root.add(this.activeGroup);

    // Traveling glowing comet sphere
    this.activeHeadMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.activeHeadMesh.visible = false;
    this.root.add(this.activeHeadMesh);

    // Target component pulse ring on PCB
    this.activePulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.33, 32),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.activePulseRing.rotation.x = -Math.PI / 2;
    this.activePulseRing.visible = false;
    this.root.add(this.activePulseRing);
  }

  // Compute realistic 3D elevation along PCB waypoints so signals rise into RAM, GPU, CPU & Peripherals!
  _heightForPoint(px, py) {
    if (px < 0) {
      if (Math.abs(py - 625) < 40 || Math.abs(py - 84) < 35) return 0.92; // Monitor
      if (Math.abs(py - 344) < 30) return 0.36; // Printer
      return 0.26; // Other left peripherals
    }
    if (px > 880) return 0.52; // PSU & right-edge power cables
    // Top 2x8-pin CPU power rail
    if (py <= 48 && px >= 180) return 0.52;
    // GPU / PCIe 5.0 x16
    if (px >= 170 && px <= 550 && Math.abs(py - 625) < 28) return this.showGpu ? 0.95 : 0.30;
    // DDR5 RAM
    if (px >= 660 && px <= 790 && py >= 80 && py <= 540) return 0.92;
    // CPU Socket AM5
    if (px >= 400 && px <= 590 && py >= 200 && py <= 440) return 0.38;
    // Rear I/O ports
    if (px <= 115 && py <= 485) return 0.45;
    // Default PCB trace hover height
    return 0.22;
  }

  _point3D(px, py, periphId = null) {
    // Route external left-edge endpoints (-90) directly into the exact 3D peripheral center
    if (px <= -60 && periphId && this.peripherals[periphId]) {
      const p = this.peripherals[periphId].position;
      const tz = periphId === 'monitor' ? this.monitorTargetZ : p.z;
      const py3 = periphId === 'monitor' ? 0.92 : (periphId === 'printer' ? 0.36 : 0.26);
      return new THREE.Vector3(p.x + 0.55, py3, tz);
    }
    return this._v(px, py, this._heightForPoint(px, py));
  }

  _buildPolylineCurve(pts, periphId = null) {
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const a = this._point3D(x1, y1, periphId);
      const b = this._point3D(x2, y2, periphId);
      if (a.distanceToSquared(b) > 0.0001) {
        path.add(new THREE.LineCurve3(a, b));
      }
    }
    return path;
  }

  _buildGpuPowerCurve() {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(this._x(945), 0.52, this._z(324)),
      new THREE.Vector3(this._x(945), 0.64, this._z(625)),
      new THREE.Vector3(this._x(640), 2.00, this._z(625)),
      new THREE.Vector3(this._x(538), 2.12, this._z(625)),
      new THREE.Vector3(this._x(515), 1.98, this._z(625))
    ]);
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const c = group.children[0];
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
      group.remove(c);
    }
  }

  setScenarioStep(scenario, stepIdx, playing) {
    this.activeScenario = scenario;
    this.stepIdx = stepIdx;
    this.playing = playing;

    if (!scenario) return;
    const step = scenario.steps[stepIdx];
    const bus = this.BUS_TYPES[step.bus] || this.BUS_TYPES.usb;
    const busHex = new THREE.Color(bus.color);

    this.activeCompId = step.component || null;

    // Move 3D monitor neatly above keyboard for USB4 in Scenario 6, or cleanly below headphones otherwise
    this.monitorTargetZ = scenario.id === 'usb4_dpin' ? this._z(-35) : this._z(915);

    // 1. Completed steps tubes
    this._clearGroup(this.completedGroup);
    for (let i = 0; i < stepIdx; i++) {
      const prev = scenario.steps[i];
      const pBus = this.BUS_TYPES[prev.bus] || this.BUS_TYPES.usb;
      const curve = this._buildPolylineCurve(prev.path, prev.peripheral || null);
      if (curve.curves.length > 0) {
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, Math.max(16, prev.path.length * 14), 0.048, 8, false),
          new THREE.MeshBasicMaterial({ color: pBus.color, transparent: true, opacity: 0.85 })
        );
        this.completedGroup.add(tube);
      }
      (prev.extraPaths || []).forEach(ep => {
        if (ep.gpuPower && !this.showGpu) return;
        const exCurve = ep.gpuPower ? this._buildGpuPowerCurve() : this._buildPolylineCurve(ep.points, null);
        const exTube = new THREE.Mesh(
          new THREE.TubeGeometry(exCurve, 36, 0.046, 8, false),
          new THREE.MeshBasicMaterial({ color: pBus.color, transparent: true, opacity: 0.85 })
        );
        this.completedGroup.add(exTube);
      });
    }

    // 2. Active step progressive tube
    this._clearGroup(this.activeGroup);
    this.activeCurve = this._buildPolylineCurve(step.path, step.peripheral || null);
    this.activeTubeMesh = null;
    this.activeExtraTubes = [];
    this.activeTotalIndices = 0;

    if (this.activeCurve.curves.length > 0) {
      const segs = Math.max(24, step.path.length * 22);
      const geo = new THREE.TubeGeometry(this.activeCurve, segs, 0.068, 10, false);
      this.activeTotalIndices = geo.index ? geo.index.count : 0;
      geo.setDrawRange(0, 0);

      // Faint guide tube
      const guide = new THREE.Mesh(
        new THREE.TubeGeometry(this.activeCurve, segs, 0.032, 6, false),
        new THREE.MeshBasicMaterial({ color: bus.color, transparent: true, opacity: 0.22 })
      );
      this.activeGroup.add(guide);

      this.activeTubeMesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: bus.color })
      );
      this.activeGroup.add(this.activeTubeMesh);
    }

    // Secondary simultaneous 3D tubes (e.g., PSU -> GPU 12VHPWR power cable in step p2)
    (step.extraPaths || []).forEach(ep => {
      if (ep.gpuPower && !this.showGpu) return;
      const exCurve = ep.gpuPower ? this._buildGpuPowerCurve() : this._buildPolylineCurve(ep.points, null);
      const exGeo = new THREE.TubeGeometry(exCurve, 44, 0.062, 10, false);
      const exCount = exGeo.index ? exGeo.index.count : 0;
      exGeo.setDrawRange(0, 0);

      const exGuide = new THREE.Mesh(
        new THREE.TubeGeometry(exCurve, 44, 0.03, 6, false),
        new THREE.MeshBasicMaterial({ color: bus.color, transparent: true, opacity: 0.22 })
      );
      this.activeGroup.add(exGuide);

      const exMesh = new THREE.Mesh(exGeo, new THREE.MeshBasicMaterial({ color: bus.color }));
      this.activeGroup.add(exMesh);
      this.activeExtraTubes.push({ mesh: exMesh, totalIndices: exCount });
    });

    // 3. Target component pulse ring
    const comp = this.COMPONENTS[step.component];
    this.hasPulseTarget = Boolean(comp);
    if (comp) {
      this.activePulseRing.position.set(this._x(comp.cx), this._heightForPoint(comp.cx, comp.cy) + 0.04, this._z(comp.cy));
      this.activePulseRing.material.color.copy(busHex);
      this.activePulseRing.visible = true;
    } else {
      this.activePulseRing.visible = false;
    }

    // 4. Signal head & dynamic light color
    this.signalLight.color.copy(busHex);

    // 5. Q-LEDs glow (Scenario 1 POST)
    const qMap = { cpu: 0xef4444, dram: 0xfacc15, vga: 0xffffff, boot: 0x4ade80 };
    Object.entries(this.qledMeshes).forEach(([k, mesh]) => {
      mesh.material.emissiveIntensity = (step.qled === k) ? 2.4 : 0;
    });
    if (step.qled && qMap[step.qled]) {
      this.qledPointLight.color.setHex(qMap[step.qled]);
      this.qledPointLight.intensity = 2.5;
    } else {
      this.qledPointLight.intensity = 0;
    }

    // 6. Highlight active & relevant peripherals
    const relSet = new Set(scenario.peripherals || []);
    Object.entries(this.peripherals).forEach(([pid, grp]) => {
      const isAct = step.peripheral === pid;
      const isRel = relSet.has(pid);
      grp.scale.setScalar(isAct ? 1.08 : (isRel ? 1.0 : 0.92));
    });

    this._updateHighlights();
  }

  _updateHighlights() {
    Object.entries(this.compHighlightBoxes).forEach(([id, grp]) => {
      const isAct = id === this.activeCompId;
      const isSel = id === this.selectedCompId;
      grp.visible = isAct || isSel;
      const col = isAct ? 0x00e5ff : 0xe7c982;
      grp.children.forEach(line => line.material.color.setHex(col));
    });
  }

  setSelectedComponent(compId) {
    this.selectedCompId = compId;
    this._updateHighlights();
  }

  setLayerMode(layer) {
    this.layerMode = layer;
    if (this.pcbTopMat && this.textures[layer]) {
      this.pcbTopMat.map = this.textures[layer];
      this.pcbTopMat.needsUpdate = true;
    }
  }

  setShowGpu(show) {
    this.showGpu = show;
    if (this.gpuGroup) this.gpuGroup.visible = show;
    if (this.gpuCableGroup) this.gpuCableGroup.visible = show;
    if (this.activeScenario) {
      this.setScenarioStep(this.activeScenario, this.stepIdx, this.playing);
    }
  }

  setShowLabels(show) {
    this.showLabels = show;
    if (this.labelsLayer) {
      this.labelsLayer.style.display = show ? 'block' : 'none';
    }
  }

  triggerKeyWVisual() {
    this.keyWPress = 1.0;
  }

  setCameraPreset(preset) {
    if (preset === 'iso') {
      Object.assign(this.camTarget, { theta: 0.42, phi: 0.78, radius: 14.4, tx: -0.45, ty: 0.25, tz: 0.15 });
    } else if (preset === 'io') {
      Object.assign(this.camTarget, { theta: -1.32, phi: 1.15, radius: 11.2, tx: -3.2, ty: 0.45, tz: -1.4 });
    } else if (preset === 'detail') {
      Object.assign(this.camTarget, { theta: 0.24, phi: 0.64, radius: 8.6, tx: 0.3, ty: 0.35, tz: -0.2 });
    } else if (preset === 'reset') {
      Object.assign(this.camTarget, { theta: 0.42, phi: 0.78, radius: 14.4, tx: -0.45, ty: 0.25, tz: 0.15 });
    }
  }

  zoomBy(factor) {
    this.camTarget.radius = Math.max(4.8, Math.min(24, this.camTarget.radius / factor));
  }

  setActive(isActive) {
    this.active = isActive;
    this.container.classList.toggle('hidden', !isActive);
    if (isActive) this.resize();
  }

  resize() {
    const w = Math.max(200, this.container.clientWidth || 800);
    const h = Math.max(200, this.container.clientHeight || 600);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // Project any 2D board coordinate into screen pixels inside viewport (for crisp upright callout!)
  projectBoardPoint(px, py, y3D = null) {
    const h3 = y3D !== null ? y3D : (this._heightForPoint(px, py) + 0.45);
    const vec = this._v(px, py, h3);
    vec.project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (vec.x * 0.5 + 0.5) * w,
      y: (-vec.y * 0.5 + 0.5) * h,
      visible: vec.z < 1
    };
  }

  // ---------------- CRISP SCREEN-SPACE 3D LABELS ----------------
  _buildLabelsOverlay() {
    this.labelsLayer = document.createElement('div');
    this.labelsLayer.className = 'three-labels-layer';
    this.container.appendChild(this.labelsLayer);

    // Key educational components shown cleanly as 3D tags
    const keyIds = ['CPU', 'RAM', 'PCIE_1', 'M2_1', 'X870E_1', 'X870E_2', 'VRM', 'BIOS_CHIP', 'SUPER_IO', 'AUDIO_CODEC', 'ATX_PWR', 'Q_LEDS', 'F_PANEL'];
    keyIds.forEach(id => {
      const comp = this.COMPONENTS[id];
      if (!comp) return;
      const el = document.createElement('div');
      el.className = 'three-label';
      el.textContent = comp.shortLabel;
      el.dataset.comp = id;
      this.labelsLayer.appendChild(el);
      this.labelEls[id] = { el, comp };
    });
  }

  // ---------------- ORBIT, ZOOM, PAN & RAYCASTING ----------------
  _bindInteractions() {
    const dom = this.renderer.domElement;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    let dragging = false;
    let moved = false;
    let mode = 'orbit';
    let lx = 0, ly = 0;

    dom.addEventListener('mousedown', (e) => {
      dragging = true;
      moved = false;
      lx = e.clientX;
      ly = e.clientY;
      mode = (e.button === 0 && !e.shiftKey) ? 'orbit' : 'pan';
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      lx = e.clientX;
      ly = e.clientY;

      if (mode === 'orbit') {
        this.camTarget.theta -= dx * 0.0085;
        this.camTarget.phi = Math.max(0.10, Math.min(1.46, this.camTarget.phi - dy * 0.0075));
      } else {
        const panScale = this.camState.radius * 0.0012;
        const cos = Math.cos(this.camState.theta);
        const sin = Math.sin(this.camState.theta);
        this.camTarget.tx += (-dx * cos - dy * sin) * panScale;
        this.camTarget.tz += (dx * sin - dy * cos) * panScale;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!dragging) return;
      dragging = false;
      if (!moved && this.active) {
        const rect = dom.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, this.camera);
        const hits = raycaster.intersectObjects(this.pickables, false);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          if (hitObj.userData.scenarioId) {
            this.onSelectPeripheral(hitObj.userData.scenarioId);
          } else if (hitObj.userData.compId) {
            this.onSelectComponent(hitObj.userData.compId);
          }
        }
      }
    });

    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      this.zoomBy(factor);
    }, { passive: false });

    // Touch orbit (1 finger) & pinch zoom (2 fingers) for tablets
    let touchLastX = 0, touchLastY = 0, touchPinchDist = 0;
    dom.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        touchPinchDist = Math.hypot(dx, dy);
      }
    }, { passive: true });

    dom.addEventListener('touchmove', (e) => {
      if (!this.active) return;
      e.preventDefault();
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchLastX;
        const dy = e.touches[0].clientY - touchLastY;
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
        this.camTarget.theta -= dx * 0.009;
        this.camTarget.phi = Math.max(0.10, Math.min(1.46, this.camTarget.phi - dy * 0.008));
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (touchPinchDist > 0) this.zoomBy(dist / touchPinchDist);
        touchPinchDist = dist;
      }
    }, { passive: false });
  }

  // ---------------- PER-FRAME 60 FPS RENDER LOOP ----------------
  update(dt, simState) {
    if (!this.active) return;
    this.t += dt;
    this.stepProgress = simState.stepProgress;
    this.playing = simState.playing;

    // 1. Smoothly damp spherical orbit camera
    const damp = Math.min(1, dt * 9.5);
    ['theta', 'phi', 'radius', 'tx', 'ty', 'tz'].forEach(k => {
      this.camState[k] += (this.camTarget[k] - this.camState[k]) * damp;
    });
    const { theta, phi, radius, tx, ty, tz } = this.camState;
    this.camera.position.set(
      tx + radius * Math.sin(phi) * Math.sin(theta),
      ty + radius * Math.cos(phi),
      tz + radius * Math.sin(phi) * Math.cos(theta)
    );
    this.camera.lookAt(tx, ty, tz);

    // 2. Smoothly lift & dissolve 3D heatsinks in Bare PCB / Schematic mode!
    const targetLift = (this.layerMode === 'dressed') ? 0 : 1;
    this.heatsinkLift += (targetLift - this.heatsinkLift) * Math.min(1, dt * 6.5);
    this.heatsinksGroup.position.y = this.heatsinkLift * 1.9;
    this.heatsinksGroup.visible = this.heatsinkLift < 0.97;
    this.heatsinkMats.forEach(mat => {
      mat.opacity = mat.userData.baseOpacity * (1 - this.heatsinkLift);
    });

    // 3. Spin GPU fans & gentle X-ray translucency when GPU is active
    const gpuActive = this.activeCompId === 'PCIE_1' && this.playing;
    const fanSpeed = gpuActive ? 14 : 2.5;
    this.gpuFans.forEach(f => { f.rotation.z -= dt * fanSpeed; });
    const targetGpuOp = gpuActive ? 0.56 : 1.0;
    this.gpuAlpha += (targetGpuOp - this.gpuAlpha) * Math.min(1, dt * 6);
    this.gpuMaterials.forEach(m => { m.opacity = m.userData.baseOpacity * this.gpuAlpha; });

    // 4. CPU IHS translucent X-ray showing internal chiplets when CPU active or bare PCB
    const cpuXray = (this.activeCompId === 'CPU' && this.playing) || this.layerMode === 'bare';
    this.cpuIhsMat.opacity += ((cpuXray ? 0.34 : 0.94) - this.cpuIhsMat.opacity) * Math.min(1, dt * 6);

    // 5. RAM light bars glow when RAM active
    const ramGlow = (this.activeCompId === 'RAM' && this.playing) ? 1.8 : 0.14;
    this.ramLightBars.forEach(m => {
      m.emissiveIntensity += (ramGlow - m.emissiveIntensity) * Math.min(1, dt * 8);
    });

    // 6. Headphones acoustic glow in audio scenario
    if (this.hpCupMat) {
      const hpGlow = (this.activeScenario && this.activeScenario.id === 'audio_out' && this.playing)
        ? 0.9 + Math.sin(this.t * 10) * 0.45 : 0.12;
      this.hpCupMat.emissiveIntensity = hpGlow;
    }

    // 7. Interactive [W] keycap physical depression animation
    if (this.keyWMesh) {
      this.keyWPress = Math.max(0, this.keyWPress - dt * 4.5);
      this.keyWMesh.position.y = 0.22 - this.keyWPress * 0.06;
    }

    // 8. 3D Monitor smooth slide (USB4 vs GPU DP) & live CanvasTexture refresh!
    if (this.peripherals.monitor) {
      this.peripherals.monitor.position.z += (this.monitorTargetZ - this.peripherals.monitor.position.z) * Math.min(1, dt * 6);
    }
    if (this.monitorScreenTex) {
      this.monitorScreenTex.needsUpdate = true;
    }

    // 9. 3D Printer emerging paper sheet during Scenario 9!
    if (this.printerSheet) {
      const isPrint = this.activeScenario && this.activeScenario.id === 'usb_print';
      const targetSheet = isPrint && this.stepIdx >= 5
        ? Math.min(1, 0.35 + this.stepProgress * 0.65)
        : (isPrint && this.stepIdx === 4 ? 0.25 : 0.05);
      this.printerSheetProg += (targetSheet - this.printerSheetProg) * Math.min(1, dt * 6);
      this.printerSheet.scale.z = Math.max(0.05, this.printerSheetProg);
      this.printerSheet.position.z = 0.36 + this.printerSheetProg * 0.34;
    }

    // 10. Progressive 3D Signal Tube & Glowing Comet Sphere
    const isIdleZero = !this.playing && this.stepIdx === 0 && this.stepProgress === 0;
    if (this.activeTubeMesh && this.activeCurve && this.activeTotalIndices > 0) {
      const eased = Math.min(1, Math.max(0, this.stepProgress * 1.35));
      const drawCount = Math.floor(this.activeTotalIndices * eased);
      this.activeTubeMesh.geometry.setDrawRange(0, drawCount);
      this.activeExtraTubes.forEach(ex => {
        const exProg = Math.min(1, Math.max(0, (eased - 0.35) / 0.65));
        ex.mesh.geometry.setDrawRange(0, Math.floor(ex.totalIndices * exProg));
      });

      if (!isIdleZero) {
        const pt = this.activeCurve.getPoint(Math.max(0.001, Math.min(0.999, eased)));
        this.activeHeadMesh.position.copy(pt);
        this.activeHeadMesh.visible = true;
        const headScale = 0.85 + Math.sin(this.t * 12) * 0.22;
        this.activeHeadMesh.scale.setScalar(headScale);

        this.signalLight.position.set(pt.x, pt.y + 0.35, pt.z);
        this.signalLight.intensity = 2.4;
      } else {
        this.activeHeadMesh.visible = false;
        this.signalLight.intensity = 0;
      }
    }

    // Pulse ring animation
    this.activePulseRing.visible = this.hasPulseTarget && !isIdleZero;
    if (this.activePulseRing.visible) {
      const p = (this.t * 0.9) % 1;
      this.activePulseRing.scale.setScalar(0.6 + p * 1.5);
      this.activePulseRing.material.opacity = 1 - p;
    }

    // 11. Project crisp 3D labels onto screen space
    if (this.showLabels && this.labelsLayer) {
      Object.entries(this.labelEls).forEach(([id, item]) => {
        const proj = this.projectBoardPoint(item.comp.cx, item.comp.cy, this._heightForPoint(item.comp.cx, item.comp.cy) + 0.42);
        if (proj.visible) {
          item.el.style.display = 'block';
          item.el.style.left = `${proj.x}px`;
          item.el.style.top = `${proj.y}px`;
          item.el.classList.toggle('is-active', id === this.activeCompId);
        } else {
          item.el.style.display = 'none';
        }
      });
    }

    this.renderer.render(this.scene, this.camera);
  }
};
