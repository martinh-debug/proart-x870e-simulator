/**
 * Generátor technického 2D/3D schématu (Blueprint) přesně podle manuálu str. 14 a 16
 * ASUS ProArt X870E-CREATOR WIFI (876 × 1044 souřadný systém).
 */
window.BoardSim = window.BoardSim || {};

window.BoardSim.renderSchematicSVG = function (svgEl) {
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== null) node.textContent = text;
    return node;
  };

  svgEl.innerHTML = '';

  // Defs: grid pattern
  const defs = el('defs');
  const pat = el('pattern', { id: 'pcbGrid', width: 24, height: 24, patternUnits: 'userSpaceOnUse' });
  pat.appendChild(el('path', { d: 'M 24 0 L 0 0 0 24', fill: 'none', stroke: 'rgba(200,164,93,0.08)', 'stroke-width': 1 }));
  defs.appendChild(pat);
  svgEl.appendChild(defs);

  // Main ATX PCB outline (exact match to aligned bare PCB: x=52..868, y=21..1037)
  svgEl.appendChild(el('rect', {
    x: 52, y: 21, width: 816, height: 1016, rx: 10,
    fill: '#0d131f', stroke: '#c8a45d', 'stroke-width': 2.5
  }));
  svgEl.appendChild(el('rect', {
    x: 52, y: 21, width: 816, height: 1016, rx: 10, fill: 'url(#pcbGrid)'
  }));

  // Subtle decorative background PCB bus lines
  const bgTraces = [
    'M 596 260 L 660 260', 'M 596 285 L 660 285', 'M 596 310 L 660 310', 'M 596 335 L 660 335', 'M 596 360 L 660 360',
    'M 494 442 L 494 504', 'M 465 442 L 465 582', 'M 435 442 L 435 582',
    'M 326 694 L 640 694', 'M 326 704 L 640 704',
    'M 284 652 L 284 624', 'M 155 413 L 242 413 L 242 665',
    'M 156 933 L 210 933 L 210 710 L 242 710',
    'M 128 284 L 180 284 L 180 675 L 242 675'
  ];
  const traceGroup = el('g', { stroke: 'rgba(200,164,93,0.18)', 'stroke-width': 1.5, fill: 'none' });
  bgTraces.forEach(d => traceGroup.appendChild(el('path', { d })));
  svgEl.appendChild(traceGroup);

  // Isolated Audio Shielding line (gold trace on bottom-left)
  svgEl.appendChild(el('path', {
    d: 'M 52 505 L 135 505 L 164 534 L 164 1037',
    fill: 'none', stroke: '#d4af37', 'stroke-width': 2, 'stroke-dasharray': '6 4', opacity: 0.75
  }));

  // Rear I/O blocks
  const rearBlocks = [
    { y: 20, h: 74, label: 'DP IN / HDMI' },
    { y: 104, h: 66, label: 'USB 10G + USB4 EC1' },
    { y: 176, h: 66, label: 'USB 10G + USB4 EC2' },
    { y: 250, h: 66, label: '10G LAN + U20G' },
    { y: 322, h: 64, label: '2.5G LAN + BIOS' },
    { y: 398, h: 28, label: 'M.2 Wi-Fi 7' },
    { y: 434, h: 48, label: 'AUDIO I/O' }
  ];
  rearBlocks.forEach(b => {
    svgEl.appendChild(el('rect', {
      x: 16, y: b.y, width: 112, height: b.h, rx: 4,
      fill: '#151e2e', stroke: '#7dd3fc', 'stroke-width': 1.5
    }));
    svgEl.appendChild(el('text', {
      x: 72, y: b.y + b.h / 2 + 4, 'text-anchor': 'middle',
      fill: '#bae6fd', 'font-size': 10, 'font-family': 'Consolas, monospace', 'font-weight': '600'
    }, b.label));
  });

  // ASMedia ASM4242 chip
  svgEl.appendChild(el('rect', { x: 168, y: 170, width: 42, height: 42, rx: 4, fill: '#172536', stroke: '#00e5ff', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('text', { x: 189, y: 195, 'text-anchor': 'middle', fill: '#67e8f9', 'font-size': 8.5, 'font-family': 'Consolas, monospace' }, 'ASM4242'));

  // CPU_12V_1 & CPU_12V_2
  svgEl.appendChild(el('rect', { x: 186, y: 14, width: 64, height: 38, rx: 3, fill: '#221814', stroke: '#f97316', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('rect', { x: 258, y: 14, width: 64, height: 38, rx: 3, fill: '#221814', stroke: '#f97316', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('text', { x: 254, y: 37, 'text-anchor': 'middle', fill: '#fdba74', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'CPU_12V (2×8-pin)'));

  // VRM Chokes (16+2+2 visual blocks)
  for (let i = 0; i < 10; i++) {
    svgEl.appendChild(el('rect', {
      x: 300 + i * 26, y: 84, width: 20, height: 26, rx: 2,
      fill: '#1e1b18', stroke: 'rgba(249,115,22,0.55)', 'stroke-width': 1.2
    }));
  }
  for (let i = 0; i < 9; i++) {
    svgEl.appendChild(el('rect', {
      x: 300, y: 144 + i * 32, width: 26, height: 22, rx: 2,
      fill: '#1e1b18', stroke: 'rgba(249,115,22,0.55)', 'stroke-width': 1.2
    }));
  }
  svgEl.appendChild(el('text', {
    x: 425, y: 128, 'text-anchor': 'middle', fill: '#fb923c', 'font-size': 10, 'font-family': 'Consolas, monospace'
  }, 'DIGI+ VRM 16+2+2'));

  // SOCKET AM5
  svgEl.appendChild(el('rect', { x: 394, y: 196, width: 200, height: 242, rx: 10, fill: '#121b2c', stroke: '#c8a45d', 'stroke-width': 2.5 }));
  svgEl.appendChild(el('rect', { x: 422, y: 228, width: 144, height: 176, rx: 6, fill: '#18243a', stroke: '#e2c278', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('text', { x: 494, y: 310, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 18, 'font-weight': '700', 'font-family': 'Segoe UI, sans-serif' }, 'SOCKET AM5'));
  svgEl.appendChild(el('text', { x: 494, y: 332, 'text-anchor': 'middle', fill: '#c8a45d', 'font-size': 11, 'font-family': 'Consolas, monospace' }, 'AMD Ryzen™ 9000/7000'));

  // Board branding vertical text
  const brand = el('text', {
    x: 636, y: 318, 'text-anchor': 'middle', fill: 'rgba(200,164,93,0.75)',
    'font-size': 14, 'font-weight': '700', 'letter-spacing': '1.5',
    transform: 'rotate(-90 636 318)', 'font-family': 'Segoe UI, sans-serif'
  }, 'ProArt X870E-CREATOR WIFI');
  svgEl.appendChild(brand);

  // 4× DDR5 DIMM slots
  const dimmNames = ['A1', 'A2', 'B1', 'B2'];
  [668, 698, 732, 762].forEach((x, idx) => {
    svgEl.appendChild(el('rect', {
      x, y: 86, width: 20, height: 444, rx: 3,
      fill: '#10221c', stroke: '#10b981', 'stroke-width': 1.6
    }));
    svgEl.appendChild(el('text', {
      x: x + 10, y: 310, 'text-anchor': 'middle', fill: '#6ee7b7',
      'font-size': 10, 'font-family': 'Consolas, monospace',
      transform: `rotate(-90 ${x + 10} 310)`
    }, `DDR5 DIMM_${dimmNames[idx]}`));
  });

  // 24-pin ATX_PWR
  svgEl.appendChild(el('rect', { x: 822, y: 232, width: 42, height: 184, rx: 3, fill: '#221814', stroke: '#f97316', 'stroke-width': 1.8 }));
  svgEl.appendChild(el('text', {
    x: 843, y: 324, 'text-anchor': 'middle', fill: '#fdba74', 'font-size': 10, 'font-family': 'Consolas, monospace',
    transform: 'rotate(-90 843 324)'
  }, 'ATX_PWR 24-pin'));

  // Q-LEDs
  svgEl.appendChild(el('rect', { x: 816, y: 80, width: 46, height: 42, rx: 4, fill: '#18181b', stroke: '#facc15', 'stroke-width': 1.2 }));
  svgEl.appendChild(el('text', { x: 839, y: 74, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 9, 'font-family': 'Consolas, monospace' }, 'Q-LED'));

  // M.2_1 (CPU PCIe 5.0 x4)
  svgEl.appendChild(el('rect', { x: 256, y: 508, width: 298, height: 54, rx: 4, fill: '#1d152b', stroke: '#c084fc', 'stroke-width': 1.6 }));
  svgEl.appendChild(el('text', { x: 405, y: 539, 'text-anchor': 'middle', fill: '#e9d5ff', 'font-size': 11, 'font-family': 'Consolas, monospace' }, 'M.2_1 (PCIe 5.0 x4 · CPU)'));

  // PCIEX16(G5)_1
  svgEl.appendChild(el('rect', { x: 184, y: 586, width: 350, height: 34, rx: 3, fill: '#211530', stroke: '#c084fc', 'stroke-width': 2.2 }));
  svgEl.appendChild(el('text', { x: 359, y: 607, 'text-anchor': 'middle', fill: '#f3e8ff', 'font-size': 12, 'font-weight': '700', 'font-family': 'Consolas, monospace' }, 'PCIEX16(G5)_1 · GPU (PCIe 5.0 x16)'));

  // Dual AMD X870E Chipset Dies (Promontory 21 #1 & #2)
  [
    { x: 242, y: 654, title: 'AMD X870E #1', sub: 'Prom21 Primary' },
    { x: 642, y: 654, title: 'AMD X870E #2', sub: 'Prom21 Secondary' }
  ].forEach(c => {
    svgEl.appendChild(el('rect', { x: c.x, y: c.y, width: 84, height: 80, rx: 6, fill: '#241b0c', stroke: '#f59e0b', 'stroke-width': 2 }));
    svgEl.appendChild(el('rect', { x: c.x + 22, y: c.y + 20, width: 40, height: 40, rx: 3, fill: '#0f3d2e', stroke: '#34d399', 'stroke-width': 1.2 }));
    svgEl.appendChild(el('text', { x: c.x + 42, y: c.y - 6, 'text-anchor': 'middle', fill: '#fcd34d', 'font-size': 10, 'font-weight': '700', 'font-family': 'Consolas, monospace' }, c.title));
    svgEl.appendChild(el('text', { x: c.x + 42, y: c.y + 94, 'text-anchor': 'middle', fill: '#f59e0b', 'font-size': 9, 'font-family': 'Consolas, monospace' }, c.sub));
  });

  // PCIEX16(G5)_2
  svgEl.appendChild(el('rect', { x: 184, y: 782, width: 350, height: 32, rx: 3, fill: '#171c2b', stroke: '#94a3b8', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('text', { x: 359, y: 802, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 10.5, 'font-family': 'Consolas, monospace' }, 'PCIEX16(G5)_2 (sdílí linky s M.2_2)'));

  // M.2_2, M.2_3, M.2_4
  svgEl.appendChild(el('rect', { x: 564, y: 748, width: 262, height: 48, rx: 4, fill: '#171c2b', stroke: '#94a3b8', 'stroke-width': 1.3 }));
  svgEl.appendChild(el('text', { x: 695, y: 776, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'M.2_2 (PCIe 5.0 x4)'));

  svgEl.appendChild(el('rect', { x: 172, y: 842, width: 280, height: 52, rx: 4, fill: '#1e1b12', stroke: '#f59e0b', 'stroke-width': 1.4 }));
  svgEl.appendChild(el('text', { x: 312, y: 872, 'text-anchor': 'middle', fill: '#fde68a', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'M.2_3 (PCIe 4.0 x4 · X870E)'));

  svgEl.appendChild(el('rect', { x: 496, y: 842, width: 336, height: 52, rx: 4, fill: '#1e1b12', stroke: '#f59e0b', 'stroke-width': 1.4 }));
  svgEl.appendChild(el('text', { x: 664, y: 872, 'text-anchor': 'middle', fill: '#fde68a', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'M.2_4 (PCIe 4.0 x4 · X870E)'));

  // PCIEX16(G4)
  svgEl.appendChild(el('rect', { x: 184, y: 954, width: 328, height: 30, rx: 3, fill: '#171c2b', stroke: '#64748b', 'stroke-width': 1.4 }));
  svgEl.appendChild(el('text', { x: 348, y: 973, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'PCIEX16(G4) (PCIe 4.0 x4 · X870E)'));

  // Super I/O & BIOS
  svgEl.appendChild(el('rect', { x: 82, y: 716, width: 54, height: 58, rx: 4, fill: '#1d222e', stroke: '#facc15', 'stroke-width': 1.4 }));
  svgEl.appendChild(el('text', { x: 109, y: 749, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 9, 'font-family': 'Consolas, monospace' }, 'Super I/O'));

  svgEl.appendChild(el('rect', { x: 146, y: 756, width: 46, height: 34, rx: 3, fill: '#1d222e', stroke: '#facc15', 'stroke-width': 1.3 }));
  svgEl.appendChild(el('text', { x: 169, y: 777, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 9, 'font-family': 'Consolas, monospace' }, 'BIOS'));

  // Audio Codec Realtek ALC1220P
  svgEl.appendChild(el('rect', { x: 74, y: 848, width: 76, height: 170, rx: 5, fill: '#0e2424', stroke: '#2dd4bf', 'stroke-width': 1.6 }));
  svgEl.appendChild(el('text', {
    x: 112, y: 933, 'text-anchor': 'middle', fill: '#99f6e4', 'font-size': 10, 'font-family': 'Consolas, monospace',
    transform: 'rotate(-90 112 933)'
  }, 'Realtek ALC1220P'));

  // CMOS Battery
  svgEl.appendChild(el('circle', { cx: 757, cy: 983, r: 36, fill: '#1f2937', stroke: '#cbd5e1', 'stroke-width': 2 }));
  svgEl.appendChild(el('text', { x: 757, y: 987, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 10, 'font-family': 'Consolas, monospace' }, 'CR2032'));

  // F_PANEL
  svgEl.appendChild(el('rect', { x: 800, y: 992, width: 62, height: 38, rx: 3, fill: '#221e14', stroke: '#facc15', 'stroke-width': 1.5 }));
  svgEl.appendChild(el('text', { x: 831, y: 1015, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 9, 'font-family': 'Consolas, monospace' }, 'F_PANEL'));

  // SATA right & bottom
  svgEl.appendChild(el('rect', { x: 822, y: 676, width: 42, height: 70, rx: 3, fill: '#181f2c', stroke: '#64748b', 'stroke-width': 1.2 }));
  svgEl.appendChild(el('text', { x: 843, y: 714, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 8.5, 'font-family': 'Consolas, monospace', transform: 'rotate(-90 843 714)' }, 'SATA 1-2'));
};
