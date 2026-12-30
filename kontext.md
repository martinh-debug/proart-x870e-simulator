# Kontext projektu — Simulátor základní desky ASUS ProArt X870E-CREATOR WIFI

> Tento soubor slouží jako kompletní paměť projektu pro snadné navázání v dalších konverzacích.
> **Poslední aktualizace:** 30. 12. 2026

---

## 1. Cíl a architektura projektu
- **Interaktivní výuková webová aplikace** simulující tok signálů, dat a napájení na základní desce **ASUS ProArt X870E-CREATOR WIFI** (Socket AM5, ATX 30,5 × 24,4 cm, duální čipset AMD X870E – 2× Promontory 21).
- Postaveno na originálním PDF manuálu desky (str. 8–33, 14, 16, 30, 47–48) a reálných fotografiích desky (s chladiči, odkryté PCB bez chladičů, zadní I/O panel, šikmé produktové pohledy).
- **Čistě statická webová aplikace** (HTML5 + CSS3 + vanilla JavaScript + lokální Three.js r149 UMD) — **100% funkční offline** (dvojklikem na `index.html` bez CORS chyb) i online na **GitHub Pages**.

---

## 2. Umístění projektu a online adresy
- **Lokální složka:** `C:\Users\marti\.gemini\antigravity\scratch\proart-x870e-simulator`
- **GitHub účet (připojený přes plugin GitHub):** `martinh-debug`
- **GitHub repozitář (veřejný):** https://github.com/martinh-debug/proart-x870e-simulator
- **Živý web (GitHub Pages):** https://martinh-debug.github.io/proart-x870e-simulator/

---

## 3. Přehled souborů projektu

| Soubor / Složka | Účel |
|---|---|
| `index.html` | Hlavní 3sloupcové rozložení aplikace, horní lišta se zlatými ProArt štítky (`POHLED`, `VRSTVA DESKY`, `VÝKLAD` zarovnaný zcela vpravo), modální okno Zadní I/O, SEO/OG tagy a SVG favicona. |
| `css/styles.css` | Tmavý ProArt vzhled (obsidian + zlatá `#c8a45d`), styly 2D/3D zobrazení, responzivní rozložení (`< 1180 px`, `< 920 px`), animace tras (`dashFlow 1.7s`, `pulseRing 2.6s`). |
| `js/components.js` | Databáze **21 součástek** přesně zkalibrovaných na pixel na `876 × 1044 px` fotky PCB (včetně L-kového rozdělení `DIGI+ VRM` do 2 obdélníků bez překryvu CPU a přesných poloh `M.2_1`, `PCIEX16_1`, `X870E #1/#2`, `UEFI BIOS ROM`, `Super I/O`, `Realtek ALC1220P`, `M.2_3/M.2_4`). |
| `js/scenarios.js` | Modulární definice **9 výukových scénářů** (celkem **49 kroků**: `p1`–`t6`) s lomenými PCB trasami (`path`), vedlejšími větvemi (`extraPaths` pro napájení GPU v `p2`), typy sběrnic, telemetrií, stavy Q-LED a foneticky vyladěnými texty `basic` + `advanced`. |
| `js/schematic.js` | Vektorový generátor technického blueprint schématu desky podle manuálu (str. 14 a 16). |
| `js/monitor.js` | Živý HTML5 Canvas mini-monitor reagující na všech 9 scénářů (3D chodba na `W`, NVMe bloky, 10GbE graf, UEFI BIOS POST, audio ekvalizér, USB4 sloučení, Wi-Fi 7 spektrum, USB→RAM→NVMe kopírování, vyjíždějící vytištěný dokument CMYK). Zrcadlí se živě i na 3D monitoru! |
| `js/lib/three.min.js` | Lokální offline knihovna **Three.js r149 UMD** (~608 KB) pro WebGL 3D režim bez CDN. |
| `js/board-textures.js` | Offline data-URI textury (`dressed`, `bare`, `rearIO`) pro bezchybný WebGL běh i pod `file://`. |
| `js/scene3d.js` | Skutečný **Three.js WebGL 3D režim**: 360° orbit kamera (myš i dotyk, presety `3D Izo`, `Detail`, `I/O bok`), animovaně sundávací 3D chladiče v režimu *Bez chladičů*, 3D součástky (CPU s čiplety, 4× DDR5, ProArt RTX GPU se 3 točícími se ventilátory a 12VHPWR konektorem, VRM cívky/kondenzátory, duální X870E čipy, 4 svítící Q-LED, zadní I/O stěna), 8 okolních 3D periferií s velkými vertikálními rozestupy (živý 3D monitor, klávesnice s klávesou `W`, USB Flash, Router, Tiskárna s vyjíždějícím papírem, Wi-Fi 7 anténa, Sluchátka, 1000W PSU s fyzickými 24-pin, 2×8-pin CPU a 12VHPWR GPU kabely) a 3D svítící trubice signálu. |
| `js/app.js` | Hlavní řídicí engine: přepínání 2D/3D, vrstev, výkladu, postupné vykreslování SVG i 3D tras, tlačítko `⏹ Stop` (reset do výchozího stavu), Web Audio jemný zvuk klikání (`🔊 Klik`), ElevenLabs MP3 přehrávač (`🎙️ Hlas`) se stálou rychlostí `1.0×` a garantovaným čekáním vektorů na domluvení hlasu. |
| `js/audio-manifest.js` | Kompletní manifest všech **98 vygenerovaných MP3** (`49 basic` + `49 advanced`). |
| `assets/audio/basic/` | 49 MP3 nahrávek základního výkladu (hlas `Martin TVY`, ElevenLabs `eleven_v4`). |
| `assets/audio/advanced/` | 49 MP3 nahrávek pokročilého výkladu (hlas `Martin TVY`, ElevenLabs `eleven_v4`). |
| `assets/` | Zarovnané fotografie `board_dressed.png`, `board_bare.png` a `rear_io.webp`. |
| `generate-voice.ps1` | Lokální PowerShell skript pro generování či selektivní přegenerování MP3 (`-OnlyIds`, `-Level`, `-Force`, bez ukládání API klíče). |
| `README.md` & `.gitignore` | Návod k nasazení a ochrana proti nechtěnému uložení tajných souborů. |

---

## 4. Kompletních 9 výukových scénářů (49 kroků)

1. **Start PC (POST + Q-LED)** (`P` / `1`, 8 kroků: `p1`–`p8`) — `F_PANEL` → Super I/O → zdroj (24-pin ATX + 2×8-pin CPU_12V + současně větev 12VHPWR napájení GPU) → `DIGI+ VRM` → `UEFI BIOS ROM` → postupné rozsvěcení Q-LED (CPU červená → DRAM žlutá → VGA bílá → BOOT zelená) → start z `M.2_1`.
2. **Zmáčknutí klávesy W → Monitor** (`W` / `2`, 7 kroků: `w1`–`w7`) — klávesa `W` → USB → X870E #1 → CPU ↔ DDR5 RAM → PCIe 5.0 x16 → GPU → DisplayPort → pohyb postavy vpřed na mini-monitoru i 3D monitoru.
3. **Zápis na NVMe SSD (`M.2_1`)** (`S` / `3`, 5 kroků: `s1`–`s5`) — DDR5 RAM → CPU → přímé PCIe 5.0 x4 → `M.2_1` → aktivita přes X870E na `F_PANEL`.
4. **10Gb Ethernet LAN** (`L` / `4`, 5 kroků: `l1`–`l5`) — Router → Marvell AQtion 10GbE → X870E #1 → CPU → DDR5 RAM → aktualizace obrazu.
5. **Audio → Sluchátka** (`A` / `5`, 4 kroky: `a1`–`a4`) — RAM/CPU → X870E #1 → odstíněná audio zóna `Realtek ALC1220P` (DAC) → zadní 3,5mm `LINE OUT` → sluchátka.
6. **USB4 + DP IN (1 kabel)** (`U` / `6`, 4 kroky: `u1`–`u4`) — GPU → DP kabel do zadního `DP IN` → `ASMedia ASM4242` (+ PCIe 4.0 x4 data z CPU) → 1-kabelový výstup `USB4 EC1` do monitoru (3D monitor plynule přejede k hornímu portu).
7. **Wi-Fi 7 / Bluetooth 5.4** (`F` / `7`, 4 kroky: `f1`–`f4`) — `ASUS WiFi Q-Antenna` → `M.2(WIFI)` (MediaTek MT7927) → X870E #1 → CPU → DDR5 RAM.
8. **Připojení USB Flash/HDD → NVMe** (`C` / `8`, 6 kroků: `c1`–`c6`) — externí USB Flash/HDD (10G/20G, UASP) → X870E #1 → CPU → DDR5 Page Cache → interní `M.2_1` (PCIe 5.0 x4) → `+HDD_LED-` na `F_PANEL`.
9. **Tisk dokumentu → USB tiskárna** (`T` / `9`, 6 kroků: `t1`–`t6`) — načtení z `M.2_1` NVMe SSD → DDR5 RAM (Print Spooler) → CPU (RIP, RGB → CMYK) → X870E #1 (xHCI) → zadní USB 2.0 (port 28, Bulk Transfer) → externí USB tiskárna (s animovaným vysouváním listu papíru ve 3D i na mini-monitoru).

---

## 5. Klíčová uživatelská nastavení a chování
- **Po načtení / obnovení stránky (F5) ani po kliknutí na `⏹ Stop`** se simulace sama nespouští — zůstává čistě připravená na 1. scénáři (*Start PC*).
- **Ovládání přehrávání a skutečné jednotlivé krokování (30. 12. 2026):**
  - **Vlevo:** `▶ Přehrát / ⏸ Pauza`, `⏮`, **`⏹ Stop`** (zastaví výklad a vrátí vše do výchozího stavu), `⏭`, `↻` a hned za `↻` rychlosti **`0.5× | 1× | 2×`**.
  - **Vpravo:** **`Jednotlivé kroky:`** s barevnými čísly kroků (tlačítko *Krokovat ručně* odstraněno). Kliknutí na konkrétní číslo spustí **pouze tento jediný krok** (`singleStepOnly = true`: animace vektoru + celý hlas) a po dokončení se zastaví bez přechodu na další krok. Kliknutí na `▶ Přehrát` nebo výběr scénáře přehrává celý scénář plynule.
- **Rychlosti animace (zpomaleno na polovinu):** `0.5×` = 9,4 s, `1×` = 4,7 s, `2×` = 2,35 s na krok (`stepDuration = 4.7`).
- **Hlasový výklad (ElevenLabs `eleven_v4`, hlas `Martin TVY` / `Hu7ssBNZP90BWnGlw4bH`):**
  - Všech **98 MP3** (`49 basic` + `49 advanced`) je vygenerováno a uloženo v `assets/audio/`.
  - Hlas **vždy běží stálou rychlostí `1.0×`** (nezávisle na přepínači `0.5× / 1× / 2×`) a animace vektorů **vždy čeká na domluvení hlasu**, než přejde na další krok.
  - Selektivní přegenerování vybraných kroků:
    ```powershell
    powershell -ExecutionPolicy Bypass -File "C:\Users\marti\.gemini\antigravity\scratch\proart-x870e-simulator\generate-voice.ps1" -OnlyIds "p1,w2" -Level basic -Force
    ```
- **Levá lišta scénářů:** odstraněny popisky `Scénář 1..9`, čisté názvy včetně `Zmáčknutí klávesy W → Monitor` a `Připojení USB Flash/HDD → NVMe`.
- **Horní lišta, název listu a pravý panel (29.–30. 12. 2026):**
  - Název záložky prohlížeče (`<title>` i `og:title`): **`Simulátor základní desky`**.
  - Zlaté štítky `POHLED`, `VRSTVA DESKY`, `VÝKLAD` ve stylu `ProArt`; **`Zadní I/O`** přesunuto přímo k **`VRSTVA DESKY`** za `Schéma`.
  - Přepínač **`VÝKLAD` (`Základní` / `Pokročilý`)** přesunut na vršek pravého panelu nad výklad kroků (vycentrován, na úrovni kamerové lišty `2D / 3D Izo / Detail / I/O bok`).
  - Rychlé přepínače zcela vpravo nahoře: **`GPU karta`**, **`Popisky`**, **`Hlas`**, **`Klik`** — bez ikon, jednotné písmo a vycentrované texty.
- **2D periferie (29. 12. 2026):** aktivní/používané 2D periferie zvětšeny o 25 % (`scale(1.25)`) a odsazeny směrem ven od desky se zvětšenými vertikálními rozestupy bez překryvu a s přesným napojením 2D tras (`adaptPathFor2D`). 3D pohled beze změny.

---

## 6. Stav synchronizace s GitHubem
- **Všechny soubory (včetně WebGL 3D, všech 9 scénářů, 98 MP3 nahrávek, `kontext.md` i skriptu `generate-voice.ps1`)** nahrány na větev `main` repozitáře `martinh-debug/proart-x870e-simulator` a publikovány na **GitHub Pages** (`https://martinh-debug.github.io/proart-x870e-simulator/`).
- **Nápady do budoucna:** kvízový / zkoušecí režim pro žáky, možnost sdílení odkazu na konkrétní scénář (`#scenario=usb_print`), případně další scénáře (BIOS FlashBack, Q-Fan chlazení, sdílení PCIe linek `PCIEX16_2` s `M.2_2`).
