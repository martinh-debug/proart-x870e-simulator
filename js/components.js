/**
 * ASUS ProArt X870E-CREATOR WIFI — Databáze součástek a sběrnic
 * Souřadnice jsou přesně kalibrovány na 876 × 1044 px plátno zarovnaných fotek PCB.
 */
window.BoardSim = window.BoardSim || {};

window.BoardSim.BOARD_W = 876;
window.BoardSim.BOARD_H = 1044;

window.BoardSim.BUS_TYPES = {
  usb: {
    id: 'usb',
    name: 'USB / HID / USB4',
    color: '#00e5ff',
    glow: 'rgba(0, 229, 255, 0.7)',
    short: 'USB'
  },
  chipset: {
    id: 'chipset',
    name: 'Čipset X870E (PCIe 4.0 x4)',
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.7)',
    short: 'X870E'
  },
  memory: {
    id: 'memory',
    name: 'DDR5 Paměťová sběrnice',
    color: '#10b981',
    glow: 'rgba(16, 185, 129, 0.7)',
    short: 'DDR5'
  },
  pcie5: {
    id: 'pcie5',
    name: 'Přímé PCIe 5.0 z CPU',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.75)',
    short: 'PCIe 5.0'
  },
  video: {
    id: 'video',
    name: 'Obraz (DisplayPort / Video)',
    color: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.75)',
    short: 'Video'
  },
  power: {
    id: 'power',
    name: 'Napájení (+12V / VRM)',
    color: '#f97316',
    glow: 'rgba(249, 115, 22, 0.75)',
    short: 'Napájení'
  },
  network: {
    id: 'network',
    name: 'Síť (10GbE LAN / Wi-Fi 7)',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.75)',
    short: 'Síť'
  },
  audio: {
    id: 'audio',
    name: 'Audio (HD Audio / Analog)',
    color: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.75)',
    short: 'Audio'
  },
  control: {
    id: 'control',
    name: 'Řídicí / Diagnostika (BIOS, Q-LED)',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.75)',
    short: 'Řízení'
  }
};

window.BoardSim.COMPONENTS = {
  CPU: {
    id: 'CPU',
    name: 'Procesor (Socket AM5)',
    shortLabel: 'CPU AM5',
    category: 'Výpočetní jádro',
    manualRef: 'Manuál str. 8, 16, 18 (#1)',
    x: 392, y: 192, w: 204, h: 250,
    cx: 494, cy: 317,
    specs: 'AMD Socket AM5 · Ryzen™ 9000 / 8000 / 7000 · přímé linky PCIe 5.0 a DDR5 IMC',
    basic: 'Mozek celého počítače. Zpracovává všechny příkazy z klávesnice, počítá logiku her a programů a řídí ostatní součástky. Do patice AM5 se osazují procesory AMD Ryzen.',
    advanced: 'Patice LGA 1718 (Socket AM5). Procesor obsahuje výpočetní čiplety (CCD s jádry Zen 4/5 a L1/L2/L3 cache) a I/O Die s integrovaným dvoukanálovým řadičem DDR5 (IMC), 28 přímými linkami PCIe 5.0 (16× GPU, 4× M.2_1, 4× USB4 ASM4242, 4× uplink do čipsetu) a integrovanou iGPU.'
  },
  RAM: {
    id: 'RAM',
    name: 'Operační paměť DDR5 (4× DIMM)',
    shortLabel: 'DDR5 RAM',
    category: 'Paměť',
    manualRef: 'Manuál str. 8, 16, 18–19 (#2)',
    x: 660, y: 80, w: 128, h: 454,
    cx: 724, cy: 307,
    specs: '4× 288-pin DDR5 DIMM (A1, A2, B1, B2) · max. 192 GB · až 8000+ MT/s (EXPO) · Dual Channel',
    basic: 'Rychlý pracovní stůl procesoru. Jsou zde uloženy právě běžící programy, otevřená hra, pozice hráče i textury, aby k nim měl procesor okamžitý přístup. Po vypnutí PC se obsah vymaže.',
    advanced: 'Dvoukanálová architektura DDR5 (2 nezávislé 32bitové subkanály na modul + On-Die ECC). Přímo propojená s IMC v procesoru krátkými vyrovnanými vodiči na PCB. Pro 2 moduly ASUS doporučuje osadit sloty DIMM_A2 a DIMM_B2 pro optimální integritu signálu.'
  },
  PCIE_1: {
    id: 'PCIE_1',
    name: 'PCIEX16(G5)_1 + Grafická karta (GPU)',
    shortLabel: 'PCIe 5.0 x16 (GPU)',
    category: 'Grafika a rozšíření',
    manualRef: 'Manuál str. 8, 14, 20 (#3)',
    x: 184, y: 582, w: 352, h: 42,
    cx: 360, cy: 603,
    specs: 'PCIe 5.0 x16 SafeSlot (Q-Release Slim) · přímé linky z CPU · propustnost ~64 GB/s v každém směru',
    basic: 'Hlavní slot pro grafickou kartu (GPU). Grafická karta má tisíce specializovaných jader a vlastní rychlou paměť VRAM – dokáže z dat od CPU vykreslit 3D scénu a poslat hotový obraz přes DisplayPort do monitoru.',
    advanced: '16 přímých linek PCIe Gen5 z CPU (128 GB/s obousměrně). GPU přijímá příkazy vykreslování (draw calls) a aktualizované matice kamery přes DMA z RAM, spouští vertex/pixel shadery v tisících výpočetních jednotek, zapíše snímek do framebufferu ve VRAM a přes Display Engine ho odešle na výstup DisplayPort.'
  },
  M2_1: {
    id: 'M2_1',
    name: 'M.2_1 NVMe SSD (přímý z CPU)',
    shortLabel: 'M.2_1 (PCIe 5.0)',
    category: 'Úložiště',
    manualRef: 'Manuál str. 9, 14, 25 (#6)',
    x: 256, y: 504, w: 300, h: 64,
    cx: 406, cy: 536,
    specs: 'M.2 Socket 3 (Key M) · PCIe 5.0 x4 přímo z CPU · rychlost až ~14 500 MB/s · chladič Q-Release',
    basic: 'Nejrychlejší místo pro uložení operačního systému, her a velkých souborů. Na rozdíl od RAM si data pamatuje i po vypnutí počítače. Protože vede přímo k procesoru, má nejnižší zpoždění.',
    advanced: 'Přímé 4 linky PCIe 5.0 x4 z procesoru Ryzen 9000/7000 bez průchodu přes čipset. Komunikuje protokolem NVMe (paralelní fronty I/O příkazů, DMA přenos přímo mezi řadičem SSD a RAM). Masivní hliníkový pasiv s M.2 Q-Release odvádí teplo z řadiče Gen5 SSD.'
  },
  X870E_1: {
    id: 'X870E_1',
    name: 'Čipset AMD X870E — Čip #1 (Prom21 Primary)',
    shortLabel: 'AMD X870E #1',
    category: 'Čipová sada',
    manualRef: 'Manuál str. 8, 14, 16',
    x: 242, y: 652, w: 84, h: 84,
    cx: 284, cy: 694,
    specs: 'AMD Promontory 21 (primární) · PCIe 4.0 x4 uplink do CPU · obsluhuje USB, síť, audio a PCIe',
    basic: 'Hlavní dopravní křižovatka na základní desce. Shromažďuje signály z USB portů, síťové karty, zvukového čipu a části disků a posílá je vysokorychlostní linkou nahoru k procesoru. V režimu „Bez chladičů“ vidíš přímo jeho zelený křemíkový čip.',
    advanced: 'Architektura X870E využívá dva zřetězené čipy Promontory 21 (daisy-chain). Primární čip komunikuje přímo s CPU přes 4 linky PCIe 4.0 x4 (~8 GB/s v každém směru) a spravuje část zadních USB 10Gbps portů, PCIe linky pro 10Gb/2.5Gb LAN, HD Audio a propojení se sekundárním čipem.'
  },
  X870E_2: {
    id: 'X870E_2',
    name: 'Čipset AMD X870E — Čip #2 (Prom21 Secondary)',
    shortLabel: 'AMD X870E #2',
    category: 'Čipová sada',
    manualRef: 'Manuál str. 8, 14, 16',
    x: 640, y: 652, w: 86, h: 84,
    cx: 683, cy: 694,
    specs: 'AMD Promontory 21 (sekundární) · PCIe 4.0 x4 propojení s Čipem #1 · rozšiřuje SATA, M.2 a USB',
    basic: 'Druhá část čipové sady schovaná pod zlatým čtvercovým chladičem ProArt. Díky dvěma čipům může mít tahle deska obrovské množství USB portů, 4× M.2 sloty a 4× SATA porty najednou.',
    advanced: 'Sekundární čip Promontory 21 je zřetězen za primárním čipem linkou PCIe 4.0 x4. Poskytuje dodatečné linky pro čipsetové sloty M.2_3 / M.2_4, 4× SATA 6Gb/s, přední USB-C 20Gbps (U20G_C6), USB 5Gbps/2.0 headery a rozšiřující konektivitu.'
  },
  USB_REAR: {
    id: 'USB_REAR',
    name: 'Zadní USB porty (10Gbps + USB4 40Gbps)',
    shortLabel: 'Zadní USB / USB4',
    category: 'Zadní I/O konektory',
    manualRef: 'Manuál str. 9, 30 (#2, #3, #9, #10)',
    x: 16, y: 102, w: 104, h: 142,
    cx: 68, cy: 173,
    specs: '6× USB 10Gbps Type-A + 2× USB4® 40Gbps Type-C (EC1, EC2) s obrazovým výstupem DP 1.4',
    basic: 'Sem se připojují klávesnice, myš, flash disky i superrychlé USB-C monitory a externí SSD. Při stisku klávesy W tudy vstupuje elektrický signál z klávesnice přímo na základní desku.',
    advanced: 'Obsahuje tyrkysové USB 3.2 Gen 2 (10 Gbps) porty a dva USB4® (40 Gbps) Type-C porty EC1/EC2 řízené čipem ASMedia ASM4242. Zařízení HID (klávesnice) je dotazováno přes USB polling (typicky 125–1000 Hz, tj. každých 1–8 ms) řadičem xHCI.'
  },
  ASM4242: {
    id: 'ASM4242',
    name: 'Řadič USB4 ASMedia ASM4242',
    shortLabel: 'ASM4242 (USB4)',
    category: 'Řadiče na PCB',
    manualRef: 'Manuál str. 30, 47–48',
    x: 164, y: 166, w: 48, h: 52,
    cx: 188, cy: 192,
    specs: 'ASMedia ASM4242 · PCIe 4.0 x4 přímo z CPU · 2× USB4 40 Gbps + DisplayPort 1.4 tunneling',
    basic: 'Speciální čip na desce, který řídí dva extrémně rychlé USB4 konektory. Dokáže vzít obraz z grafické karty (přes vstup DP IN) a sloučit ho s daty do jediného USB-C kabelu k monitoru.',
    advanced: 'Hostitelský řadič USB4 povinný na platformě AMD X870/X870E. Připojený přímo ke 4 linkám PCIe 4.0 z procesoru. Multiplexuje PCIe/USB data (až 40 Gbps) s videosignálem DisplayPort 1.4 (z portu DP IN na zadním panelu nebo iGPU) přes DisplayPort Alt Mode / USB4 tunneling.'
  },
  DPIN_HDMI: {
    id: 'DPIN_HDMI',
    name: 'DisplayPort IN & HDMI 2.1',
    shortLabel: 'DP IN / HDMI',
    category: 'Zadní I/O konektory',
    manualRef: 'Manuál str. 10, 30, 47–48 (#1, #7)',
    x: 18, y: 18, w: 94, h: 80,
    cx: 65, cy: 58,
    specs: '1× DisplayPort (pouze VSTUP pro USB4 passthrough) · 1× HDMI™ 2.1 (4K@60Hz z iGPU)',
    basic: 'Zajímavost této desky: horní DisplayPort je VSTUP (DP IN), nikoli výstup! Přivedeš do něj krátký kabel z grafické karty a deska pak pošle její obraz skrz USB4 Type-C port do monitoru.',
    advanced: 'DisplayPort IN směruje signál z dedikované grafické karty přímo do vstupu čipu ASMedia ASM4242 pro USB4 EC1 (až 8K@60Hz dle DP 1.4). Spodní HDMI 2.1 je standardní obrazový výstup napojený na integrovanou grafiku procesoru Ryzen.'
  },
  LAN_PORTS: {
    id: 'LAN_PORTS',
    name: '10Gb Marvell + 2.5Gb Intel LAN',
    shortLabel: '10G & 2.5G LAN',
    category: 'Síť',
    manualRef: 'Manuál str. 9, 30–31 (#4, #5)',
    x: 16, y: 248, w: 114, h: 140,
    cx: 73, cy: 318,
    specs: 'Marvell® AQtion 10GbE + Intel® 2.5GbE · ASUS LANGuard · LED indikace rychlosti a aktivity',
    basic: 'Dva kabelové síťové porty pro internet a lokální síť. Horní 10Gb port zvládne přenášet data 10× rychleji než běžná domácí síť — ideální pro práci se serverem (NAS) nebo rychlé stahování bez zpoždění.',
    advanced: 'Duální síťová rozhraní připojená přes PCIe linky čipsetu X870E. Síťový řadič (NIC) dekóduje ethernetové rámce z kroucené dvojlinky, ověří kontrolní součet (CRC) a pomocí DMA zapíše síťové pakety do kruhového bufferu v RAM, poté vyvolá přerušení MSI-X na CPU.'
  },
  WIFI7: {
    id: 'WIFI7',
    name: 'Wi-Fi 7 & Bluetooth 5.4 (MT7927)',
    shortLabel: 'Wi-Fi 7 / BT 5.4',
    category: 'Bezdrátová síť',
    manualRef: 'Manuál str. 9, 49, 62 (#6)',
    x: 78, y: 396, w: 86, h: 34,
    cx: 121, cy: 413,
    specs: 'MediaTek MT7927 (M.2 Key E) · Wi-Fi 7 (802.11be) 2.4/5/6 GHz · 320 MHz · až 6,5 Gbps · BT 5.4',
    basic: 'Bezdrátový modul připojený k externí Q-Anténě. Zajišťuje extrémně rychlou Wi-Fi 7 bez kabelů a současně Bluetooth pro bezdrátová sluchátka, myš nebo herní ovladač.',
    advanced: 'Vertikální M.2 modul s čipem MediaTek MT7927 podporujícím 4K-QAM, šířku kanálu 320 MHz v pásmu 6 GHz a Multi-Link Operation (MLO). Wi-Fi část komunikuje po PCIe lince do čipsetu X870E, zatímco Bluetooth 5.4 využívá interní USB 2.0 rozhraní.'
  },
  AUDIO_IO: {
    id: 'AUDIO_IO',
    name: 'Zadní audio konektory (3× 3,5mm Jack)',
    shortLabel: 'Audio Jacky',
    category: 'Audio',
    manualRef: 'Manuál str. 10, 30–33 (#15)',
    x: 12, y: 432, w: 100, h: 52,
    cx: 62, cy: 458,
    specs: 'Pozlacené konektory LINE IN, LINE OUT, MIC IN · podpora až 7.1 (s předním panelem)',
    basic: 'Výstupní a vstupní audio konektory na zadním panelu. Přes prostřední konektor LINE OUT odchází hotový analogový zvukový signál do sluchátek nebo reproduktorů.',
    advanced: 'Pozlacené 3,5mm TRS konektory s detekcí impedance (Impedance Sense) a přemapováním funkcí (Jack-retasking). Napojené přímo na výstupní stupně kodeku Realtek ALC1220P přes oddělenou analogovou část PCB.'
  },
  AUDIO_CODEC: {
    id: 'AUDIO_CODEC',
    name: 'Zvukový čip Realtek ALC1220P',
    shortLabel: 'Realtek ALC1220P',
    category: 'Audio',
    manualRef: 'Manuál str. 10, 16',
    x: 68, y: 838, w: 88, h: 190,
    cx: 112, cy: 933,
    specs: 'Realtek ALC1220P 7.1 HD Audio · 32-bit/192 kHz · 120 dB SNR · odstíněná zóna + audio kondenzátory',
    basic: 'Převádí digitální nuly a jedničky z počítače na skutečný analogový zvuk pro sluchátka a zesiluje ho. Na desce je viditelně oddělený zlatou čárou, aby zvuk nerušily ostatní elektrické signály.',
    advanced: 'HD Audio kodek s vysoce kvalitním D/A převodníkem (DAC 120 dB SNR) a A/D převodníkem (ADC 113 dB SNR), integrovaným sluchátkovým zesilovačem a obvodem proti lupnutí (de-pop). Oddělená vrstva PCB (Audio Shielding) a zlaté filtrační kondenzátory minimalizují elektromagnetické rušení (EMI).'
  },
  SUPER_IO: {
    id: 'SUPER_IO',
    name: 'Super I/O řadič (Nuvoton NCT6799D)',
    shortLabel: 'Super I/O',
    category: 'Řízení desky',
    manualRef: 'Viditelné vlevo na PCB',
    x: 80, y: 714, w: 58, h: 64,
    cx: 109, cy: 746,
    specs: 'Nuvoton Super I/O · řízení zapínání (ACPI), otáček ventilátorů (Q-Fan) a čidel teploty/napětí',
    basic: 'Tichý správce základní desky. Reaguje na stisknutí tlačítka napájení na skříni, dává povel zdroji k zapnutí, hlídá teploty a plynule reguluje otáčky všech ventilátorů.',
    advanced: 'Nízkoúrovňový mikrokontrolér připojený přes sběrnici eSPI/LPC k čipsetu. Monitoruje napěťové větve (+12V, +5V, +3.3V, Vcore), PWM signály 8 konektorů ventilátorů/pump, termistor T_SENSOR, detekci otevření skříně (CHASSIS) a řídí sekvenci napájení (PSON# / PWR_OK).'
  },
  BIOS_CHIP: {
    id: 'BIOS_CHIP',
    name: 'UEFI BIOS Flash ROM (256 Mb)',
    shortLabel: 'UEFI BIOS ROM',
    category: 'Firmware',
    manualRef: 'Manuál str. 12, 53–55',
    x: 146, y: 754, w: 48, h: 40,
    cx: 170, cy: 774,
    specs: '256 Mb SPI Flash ROM · ASUS UEFI AMI BIOS · BIOS FlashBack™ & CrashFree BIOS 3',
    basic: 'Malá paměť se základním startovacím programem desky. Hned po zapnutí PC naučí procesor, jak probudit paměť RAM, grafiku a disky, a spustí kontrolu POST ještě před startem Windows.',
    advanced: 'Energeticky nezávislá SPI NOR Flash (32 MB). Obsahuje firmware AGESA pro inicializaci paměťového řadiče DDR5 (memory training), konfiguraci linek PCIe/bifurkace a tabulky ACPI. Podporuje přehrání i bez osazeného CPU pomocí funkce BIOS FlashBack™.'
  },
  VRM: {
    id: 'VRM',
    name: 'Napájecí kaskáda DIGI+ VRM',
    shortLabel: 'DIGI+ VRM',
    category: 'Napájení',
    manualRef: 'Manuál str. 11, 16',
    x: 295, y: 78, w: 286, h: 66,
    rects: [
      { x: 295, y: 78, w: 286, h: 66, showTag: true },
      { x: 282, y: 146, w: 72, h: 298, showTag: false }
    ],
    cx: 325, cy: 230,
    specs: '16+2+2 napájecích fází (110A power stages) · kovové cívky a kondenzátory · masivní pasivy',
    basic: 'Mění napětí 12 V ze zdroje na velmi přesné a čisté nízké napětí (kolem 1,1–1,3 V) s vysokým proudem pro procesor. V režimu „Bez chladičů“ jsou krásně vidět řady šedých cívek a černých kondenzátorů.',
    advanced: 'Vícefázový digitálně řízený synchronní snižující měnič (buck converter) 16 (Vcore) + 2 (SoC) + 2 (MISC). Převádí +12V z konektorů CPU_12V na dynamicky řízené napětí podle telemetrie SVI3 z procesoru Ryzen s minimálním zvlněním při vysokých proudových špičkách.'
  },
  CPU_12V: {
    id: 'CPU_12V',
    name: 'Napájení procesoru (2× 8-pin +12V)',
    shortLabel: 'CPU 12V (2×8-pin)',
    category: 'Napájení',
    manualRef: 'Manuál str. 10, 24 (#5)',
    x: 184, y: 10, w: 146, h: 48,
    cx: 257, cy: 34,
    specs: '2× 8-pin ProCool EPS +12V DC · hlavní přívod energie pro VRM a procesor',
    basic: 'Dva horní napájecí konektory ze zdroje, které přivádějí silný proud +12 V přímo do napájecí kaskády VRM pro procesor.',
    advanced: 'Dva 8pinové EPS12V konektory (ProCool s plnými piny pro nižší přechodový odpor). Každý zvládne dodat přes 300 W na +12V větvi. Vedle nich je diagnostická dioda CPU_12V_LED (#19), která se rozsvítí při nezapojeném kabelu.'
  },
  ATX_PWR: {
    id: 'ATX_PWR',
    name: 'Hlavní napájení (24-pin ATX_PWR)',
    shortLabel: '24-pin ATX',
    category: 'Napájení',
    manualRef: 'Manuál str. 10, 24 (#5)',
    x: 818, y: 228, w: 54, h: 192,
    cx: 845, cy: 324,
    specs: '24-pin Main Power (+12V, +5V, +3.3V, +5VSB, PSON#, PWR_OK)',
    basic: 'Hlavní napájecí tepna celé základní desky ze zdroje PC. Dodává elektřinu čipsetu, pamětem, slotům PCIe, USB portům a také pohotovostní napětí (+5VSB), díky kterému lze PC zapnout tlačítkem.',
    advanced: 'Standardní 24pinový ATX konektor přivádějící větve +3.3V, +5V, +12V, -12V a pohotovostní +5V Standby. Obsahuje kritické řídicí signály PSON# (požadavek desky na sepnutí zdroje) a Power OK (potvrzení zdroje, že napětí jsou stabilní).'
  },
  Q_LEDS: {
    id: 'Q_LEDS',
    name: 'Diagnostické diody Q-LED',
    shortLabel: 'Q-LED (POST)',
    category: 'Diagnostika',
    manualRef: 'Manuál str. 11, 16, 29 (#18)',
    x: 816, y: 80, w: 46, h: 42,
    cx: 839, cy: 101,
    specs: '4 stavové LED: CPU (červená) · DRAM (žlutá) · VGA (bílá) · BOOT (zelená)',
    basic: 'Čtyři chytré kontrolky v pravém horním rohu. Při každém startu PC postupně probliknou, jak deska kontroluje procesor, paměť, grafiku a disk. Když nějaká zůstane svítit, hned víš, kde je problém.',
    advanced: 'Hardwarová indikace fází POST (Power-On Self-Test): červená = inicializace CPU, žlutá = DDR5 DRAM training, bílá = inicializace PCIe GPU/VGA, žlutozelená = nalezení zaváděcího zařízení (UEFI Boot).'
  },
  M2_3: {
    id: 'M2_3',
    name: 'M.2_3 & M.2_4 NVMe (čipsetové)',
    shortLabel: 'M.2_3 / M.2_4',
    category: 'Úložiště',
    manualRef: 'Manuál str. 9, 14, 25 (#6)',
    x: 170, y: 838, w: 284, h: 62,
    cx: 312, cy: 869,
    specs: 'M.2_3 & M.2_4 · PCIe 4.0 x4 přes čipset AMD X870E · rychlost až ~7 500 MB/s',
    basic: 'Další rychlé sloty pro SSD disky. Na rozdíl od horního M.2_1 nevedou přímo k procesoru, ale přes čipset AMD X870E — ideální pro knihovnu her, videa a zálohy.',
    advanced: 'Slouží pro sekundární NVMe disky (PCIe 4.0 x4, až 64 Gbps). Data procházejí čipsetem X870E a sdílejí uplink PCIe 4.0 x4 do procesoru s ostatními čipsetovými periferiemi.'
  },
  F_PANEL: {
    id: 'F_PANEL',
    name: 'Přední panel skříně (F_PANEL)',
    shortLabel: 'F_PANEL',
    category: 'Řízení skříně',
    manualRef: 'Manuál str. 16, 28 (#16)',
    x: 798, y: 988, w: 68, h: 46,
    cx: 832, cy: 1011,
    specs: '10-1 pin System Panel · PWR_BTN, RESET, +PWR_LED-, +HDD_LED-',
    basic: 'Sem vedou tenké drátky z přední strany počítačové skříně: zapínací tlačítko, tlačítko Reset, kontrolka zapnutí a blikající dioda aktivity disku.',
    advanced: 'Konektor spínacích kontaktů a LED indikátorů skříně. Stisk PWR_BTN uzemní vstupní pin Super I/O řadiče a vyvolá sekvenci probuzení ze stavu S5 (Soft-Off). +HDD_LED- indikuje aktivitu na rozhraních NVMe/SATA.'
  },
  BATTERY: {
    id: 'BATTERY',
    name: 'CMOS baterie (CR2032 3V)',
    shortLabel: 'CMOS CR2032',
    category: 'Napájení zálohy',
    manualRef: 'Manuál str. 5, 16, 51',
    x: 718, y: 944, w: 78, h: 78,
    cx: 757, cy: 983,
    specs: 'Lithiová knoflíková baterie CR2032 (3V) · záloha RTC hodin a CMOS nastavení',
    basic: 'Udržuje v chodu vnitřní hodiny počítače a uložené nastavení BIOSu i ve chvíli, kdy vytáhneš počítač ze zásuvky.',
    advanced: 'Napájí obvod Real-Time Clock (RTC) a zálohovanou paměť CMOS RAM v čipsetu při odpojeném síťovém napájení. Resetování paměti lze provést tlačítkem Clear CMOS na zadním panelu.'
  }
};
