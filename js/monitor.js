/**
 * Živý mini-monitor / osciloskop výstupu pro všech 7 scénářů.
 * Ve scénáři 1 (Klávesa W) vykresluje 3D perspektivní chodbu a postava plynule vykročí vpřed,
 * jakmile signál dorazí přes DisplayPort na monitor!
 */
window.BoardSim = window.BoardSim || {};

window.BoardSim.MiniMonitor = class MiniMonitor {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'game';
    this.stepIndex = 0;
    this.totalSteps = 7;
    this.stepProgress = 0;
    this.playerZ = 0;
    this.targetZ = 0;
    this.lastTriggeredStep = -1;
    this.t = 0;
    this.active = false;
  }

  setState({ mode, stepIndex, totalSteps, stepProgress, active }) {
    this.mode = mode;
    this.totalSteps = totalSteps;
    this.stepProgress = stepProgress;
    this.active = active;

    // Trigger forward movement in game mode when reaching the DisplayPort final step!
    if (mode === 'game' && stepIndex === totalSteps - 1 && this.lastTriggeredStep !== stepIndex) {
      this.targetZ += 1.0;
    }
    this.stepIndex = stepIndex;
    this.lastTriggeredStep = stepIndex;
  }

  nudgeForward() {
    this.targetZ += 1.0;
  }

  reset(full = false) {
    this.lastTriggeredStep = -1;
    if (full) {
      this.playerZ = 0;
      this.targetZ = 0;
      this.stepIndex = 0;
      this.stepProgress = 0;
      this.active = false;
    }
  }

  render(dt) {
    this.t += dt;
    this.playerZ += (this.targetZ - this.playerZ) * Math.min(1, dt * 5.5);

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dark screen base
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);

    if (this.mode === 'game') this._drawGame(ctx, w, h);
    else if (this.mode === 'ssd') this._drawSSD(ctx, w, h);
    else if (this.mode === 'lan') this._drawLAN(ctx, w, h);
    else if (this.mode === 'post') this._drawPOST(ctx, w, h);
    else if (this.mode === 'audio') this._drawAudio(ctx, w, h);
    else if (this.mode === 'usb4') this._drawUSB4(ctx, w, h);
    else if (this.mode === 'wifi') this._drawWiFi(ctx, w, h);
    else if (this.mode === 'usb_copy') this._drawUSBCopy(ctx, w, h);
    else if (this.mode === 'print') this._drawPrint(ctx, w, h);

    // Subtle CRT/monitor scanline sheen
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  }

  _drawGame(ctx, w, h) {
    const cx = w / 2;
    const cy = h * 0.48;
    const reachedMonitor = this.stepIndex >= this.totalSteps - 1;
    const gpuBusy = this.stepIndex === this.totalSteps - 2;

    // Perspective 3D corridor grid scrolling with playerZ
    ctx.strokeStyle = reachedMonitor ? 'rgba(251, 113, 133, 0.65)' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.2;

    // Radial corridor rays
    const corners = [[0, 0], [w, 0], [w, h], [0, h], [w * 0.25, h], [w * 0.75, h], [w * 0.25, 0], [w * 0.75, 0]];
    corners.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
    });

    // Depth frames moving toward camera as playerZ increases
    const count = 6;
    for (let i = 0; i < count; i++) {
      const depth = ((i - (this.playerZ % 1) + count) % count) / count;
      const scale = Math.pow(depth, 1.85);
      const rw = w * scale;
      const rh = h * scale;
      ctx.strokeStyle = reachedMonitor
        ? `rgba(251, 113, 133, ${0.15 + scale * 0.85})`
        : `rgba(0, 229, 255, ${0.12 + scale * 0.6})`;
      ctx.strokeRect(cx - rw / 2, cy - rh / 2, rw, rh);
    }

    // Center crosshair
    ctx.strokeStyle = '#c8a45d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 8);
    ctx.stroke();

    // HUD top bar
    ctx.fillStyle = 'rgba(9, 12, 18, 0.82)';
    ctx.fillRect(0, 0, w, 24);
    ctx.font = '600 10px Consolas, monospace';
    ctx.fillStyle = reachedMonitor ? '#fb7185' : '#94a3b8';
    ctx.fillText(
      reachedMonitor ? '▶ DISPLAYPORT: POHYB VPŘED!' : (gpuBusy ? '⚙ GPU RENDERUJE SNÍMEK...' : 'MONITOR ČEKÁ NA SIGNÁL...'),
      8, 15
    );

    // HUD bottom
    ctx.fillStyle = 'rgba(9, 12, 18, 0.82)';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#00e5ff';
    ctx.fillText(`POZICE Z: ${this.playerZ.toFixed(1)} m`, 8, h - 8);
    ctx.fillStyle = '#10b981';
    ctx.fillText('144 FPS', w - 54, h - 8);
  }

  _drawSSD(ctx, w, h) {
    const pct = Math.min(1, (this.stepIndex + this.stepProgress) / Math.max(1, this.totalSteps));
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#c084fc';
    ctx.fillText('NVMe M.2_1 · PCIe 5.0 x4', 10, 18);

    // NAND blocks grid
    const cols = 12, rows = 4;
    const filled = Math.floor(pct * cols * rows);
    const bw = (w - 28) / cols - 3;
    const bh = 16;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        ctx.fillStyle = idx < filled ? '#c084fc' : 'rgba(192,132,252,0.14)';
        ctx.fillRect(14 + c * (bw + 3), 28 + r * (bh + 4), bw, bh);
      }
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 10px Consolas, monospace';
    const speed = this.stepIndex >= 1 && this.stepIndex <= 2 ? (12.4 + Math.sin(this.t * 10) * 0.4).toFixed(1) : '0.0';
    ctx.fillText(`ZÁPIS: ${speed} GB/s   ULOŽENO: ${Math.round(pct * 100)}%`, 10, h - 10);
  }

  _drawLAN(ctx, w, h) {
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('MARVELL 10GbE LAN · AKTIVNÍ', 10, 18);

    // Animated throughput waveform
    ctx.beginPath();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    const amp = this.stepIndex >= 0 ? 28 : 4;
    for (let x = 10; x < w - 10; x += 4) {
      const y = h * 0.56 + Math.sin(x * 0.08 - this.t * 8) * amp * 0.5 + Math.cos(x * 0.17 - this.t * 12) * amp * 0.35;
      if (x === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 10px Consolas, monospace';
    ctx.fillText(`RX: ${(8.4 + Math.sin(this.t * 4) * 0.9).toFixed(1)} Gbps   PING: 0.2 ms`, 10, h - 10);
  }

  _drawPOST(ctx, w, h) {
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#c8a45d';
    ctx.fillText('ASUS ProArt UEFI BIOS · POST', 10, 18);

    const lines = [
      { min: 2, text: '[OK] DIGI+ VRM +12V → 1.15V', col: '#fb923c' },
      { min: 4, text: '[●] Q-LED CPU (Červená) → OK', col: '#ef4444' },
      { min: 5, text: '[●] Q-LED DRAM (Žlutá)  → OK', col: '#facc15' },
      { min: 6, text: '[●] Q-LED VGA (Bílá)    → OK', col: '#f8fafc' },
      { min: 7, text: '[●] Q-LED BOOT (Zelená) → OS', col: '#4ade80' }
    ];
    ctx.font = '600 10px Consolas, monospace';
    lines.forEach((l, i) => {
      const done = this.stepIndex >= l.min;
      ctx.fillStyle = done ? l.col : 'rgba(148,163,184,0.28)';
      ctx.fillText(done ? l.text : '[ ] Čeká na inicializaci...', 10, 38 + i * 16);
    });
  }

  _drawAudio(ctx, w, h) {
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#2dd4bf';
    ctx.fillText('REALTEK ALC1220P · 32-bit/192kHz', 10, 18);

    const bars = 24;
    const bw = (w - 24) / bars - 2;
    const playing = this.stepIndex >= 2;
    for (let i = 0; i < bars; i++) {
      const val = playing
        ? 0.2 + 0.75 * Math.abs(Math.sin(this.t * 6 + i * 0.45) * Math.cos(this.t * 3 - i * 0.2))
        : 0.1 + 0.15 * Math.abs(Math.sin(this.t * 2 + i));
      const bh = val * (h - 52);
      ctx.fillStyle = i % 2 === 0 ? '#2dd4bf' : '#5eead4';
      ctx.fillRect(12 + i * (bw + 2), h - 24 - bh, bw, bh);
    }

    ctx.fillStyle = '#99f6e4';
    ctx.font = '600 10px Consolas, monospace';
    ctx.fillText(playing ? '▶ ANALOG LINE OUT → SLUCHÁTKA' : '⚙ DIGITÁLNÍ PCM PŘÍPRAVA...', 10, h - 8);
  }

  _drawUSB4(ctx, w, h) {
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('USB4® EC1 · 40 Gbps + DP 1.4', 10, 18);

    // Two lanes merging into one cable
    const midY = h * 0.56;
    ctx.lineWidth = 3;
    // Video lane
    ctx.strokeStyle = '#fb7185';
    ctx.beginPath(); ctx.moveTo(14, midY - 20); ctx.lineTo(w * 0.48, midY - 20); ctx.lineTo(w * 0.62, midY); ctx.stroke();
    // Data lane
    ctx.strokeStyle = '#c084fc';
    ctx.beginPath(); ctx.moveTo(14, midY + 20); ctx.lineTo(w * 0.48, midY + 20); ctx.lineTo(w * 0.62, midY); ctx.stroke();
    // Merged USB4 cable
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w * 0.62, midY); ctx.lineTo(w - 14, midY); ctx.stroke();

    // Moving pulse dot
    const p = (this.t * 0.9) % 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w * 0.62 + p * (w * 0.34), midY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 9.5px Consolas, monospace';
    ctx.fillStyle = '#fda4af'; ctx.fillText('DP IN (8K)', 14, midY - 26);
    ctx.fillStyle = '#d8b4fe'; ctx.fillText('PCIe Data', 14, midY + 34);
    ctx.fillStyle = '#67e8f9'; ctx.fillText('1× USB-C', w - 66, midY - 10);
  }

  _drawWiFi(ctx, w, h) {
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('WI-FI 7 (MT7927) · 6 GHz / 320 MHz', 10, 18);

    // Expanding RF arcs
    const cx = 42, cy = h * 0.6;
    for (let i = 1; i <= 4; i++) {
      const r = ((i * 18 + this.t * 36) % 72) + 8;
      ctx.strokeStyle = `rgba(56, 189, 248, ${1 - r / 85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.7, 0.7);
      ctx.stroke();
    }

    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 10px Consolas, monospace';
    ctx.fillText('MLO: 5+6 GHz', 115, 52);
    ctx.fillText('LINK: 5.8 Gbps', 115, 68);
    ctx.fillText('BT 5.4: READY', 115, 84);
  }

  _drawUSBCopy(ctx, w, h) {
    const pct = Math.min(1, (this.stepIndex + this.stepProgress) / Math.max(1, this.totalSteps));
    ctx.font = '700 10.5px Consolas, monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('KOPÍROVÁNÍ: USB FLASH → NVMe M.2_1', 10, 17);

    // 3 pipeline boxes: USB -> RAM -> NVMe
    const y = 34, bh = 30;
    const boxes = [
      { x: 10, bw: 72, label: 'USB 10G', col: '#00e5ff', act: this.stepIndex <= 1 },
      { x: 112, bw: 72, label: 'DDR5 RAM', col: '#10b981', act: this.stepIndex === 2 || this.stepIndex === 3 },
      { x: 214, bw: 72, label: 'NVMe SSD', col: '#c084fc', act: this.stepIndex >= 4 }
    ];
    boxes.forEach(b => {
      ctx.fillStyle = b.act ? `${b.col}33` : 'rgba(148,163,184,0.08)';
      ctx.strokeStyle = b.act ? b.col : 'rgba(148,163,184,0.35)';
      ctx.lineWidth = b.act ? 2 : 1;
      ctx.fillRect(b.x, y, b.bw, bh);
      ctx.strokeRect(b.x, y, b.bw, bh);
      ctx.fillStyle = b.act ? '#ffffff' : '#94a3b8';
      ctx.font = '700 10px Consolas, monospace';
      ctx.fillText(b.label, b.x + 10, y + 19);
    });

    // Moving packets between boxes
    const p = (this.t * 1.6) % 1;
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(84 + p * 22, y + 12, 6, 6);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(186 + p * 22, y + 12, 6, 6);

    // Progress bar
    const barX = 10, barY = 78, barW = w - 20, barH = 14;
    ctx.fillStyle = 'rgba(148,163,184,0.16)';
    ctx.fillRect(barX, barY, barW, barH);
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#00e5ff');
    grad.addColorStop(0.5, '#10b981');
    grad.addColorStop(1, '#c084fc');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW * pct, barH);

    ctx.font = '600 10px Consolas, monospace';
    ctx.fillStyle = '#e2e8f0';
    const spd = this.stepIndex >= 1 && this.stepIndex <= 4 ? (940 + Math.sin(this.t * 7) * 35).toFixed(0) : '0';
    ctx.fillText(`Projekt_4K.mp4 · ${spd} MB/s · ${Math.round(pct * 100)}%`, 10, h - 10);
  }

  _drawPrint(ctx, w, h) {
    const pct = Math.min(1, (this.stepIndex + this.stepProgress) / Math.max(1, this.totalSteps));
    ctx.font = '700 10.5px Consolas, monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('USB TISKÁRNA · SPOOLER & RIP', 10, 17);

    // Printer body on right side
    const px = 190, py = 26, pw = 92, ph = 32;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = this.stepIndex >= 5 ? '#00e5ff' : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);
    // Paper output slot
    ctx.fillStyle = '#070b12';
    ctx.fillRect(px + 12, py + ph - 6, pw - 24, 4);

    // Emerging printed sheet when stepIndex >= 4
    const sheetProgress = this.stepIndex >= 5 ? Math.min(1, 0.35 + this.stepProgress * 0.65) : (this.stepIndex === 4 ? 0.25 : 0);
    if (sheetProgress > 0) {
      const sh = Math.round(52 * sheetProgress);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 16, py + ph - 4, pw - 32, sh);
      // Printed text lines + CMYK strip
      ctx.fillStyle = '#334155';
      for (let ly = 6; ly < sh - 10; ly += 8) {
        ctx.fillRect(px + 22, py + ph - 4 + ly, pw - 46 - (ly % 12), 2.5);
      }
      if (sh > 28) {
        const cmyk = ['#06b6d4', '#ec4899', '#facc15', '#0f172a'];
        cmyk.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(px + 22 + i * 11, py + ph + sh - 12, 9, 4);
        });
      }
    }

    // Left status telemetry (6 steps: NVMe -> RAM -> CPU -> X870E -> USB -> Print)
    const stages = [
      { min: 0, text: '1. Čtení NVMe M.2_1', col: '#c084fc' },
      { min: 1, text: '2. RAM Spooler', col: '#10b981' },
      { min: 2, text: '3. CPU RIP (CMYK)', col: '#e2e8f0' },
      { min: 3, text: '4. X870E → xHCI', col: '#f59e0b' },
      { min: 4, text: '5. USB 2.0 Bulk', col: '#00e5ff' },
      { min: 5, text: '6. Tisk str. 1/1', col: '#4ade80' }
    ];
    ctx.font = '600 9.5px Consolas, monospace';
    stages.forEach((s, i) => {
      ctx.fillStyle = this.stepIndex >= s.min ? s.col : 'rgba(148,163,184,0.28)';
      ctx.fillText((this.stepIndex >= s.min ? '▶ ' : '  ') + s.text, 10, 34 + i * 13.5);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`STAV: ${Math.round(pct * 100)}%`, 10, h - 6);
  }
};
