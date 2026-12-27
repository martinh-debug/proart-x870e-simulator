/**
 * ASUS ProArt X870E-CREATOR WIFI — 7 výukových scénářů toku signálu
 * Každý krok obsahuje přesnou lomenou trasu (waypoints na 876×1044 PCB + externí periferie),
 * barvu/typ sběrnice, aktivní součástku, telemetrii a popisky pro Základní i Pokročilý režim.
 *
 * Přidání dalšího scénáře (8., 9., ...): stačí přidat nový objekt do pole SCENARIOS.
 */
window.BoardSim = window.BoardSim || {};

window.BoardSim.SCENARIOS = [
  {
    id: 'power_post',
    number: 1,
    hotkey: 'P',
    title: 'Zapnutí PC a start (POST + Q-LED)',
    shortTitle: 'Start PC (POST + Q-LED)',
    icon: '⚡',
    category: 'Napájení a start',
    triggerLabel: 'Zapnout PC (POST)',
    monitorMode: 'post',
    peripherals: ['psu', 'monitor'],
    summary: 'Od stisknutí zapínacího tlačítka přes napájecí kaskádu VRM a BIOS až po postupnou kontrolu Q-LED diod.',
    steps: [
      {
        id: 'p1',
        component: 'F_PANEL',
        bus: 'control',
        callout: 'Stisk tlačítka Power na skříni (F_PANEL → Super I/O)',
        telemetry: { bus: 'PWR_BTN → Super I/O', speed: 'Spínací impuls 3,3V', latency: 'Start sekvence' },
        path: [[832, 1011], [520, 1011], [107, 1011], [107, 771]],
        basic: 'Zmáčkl jsi zapínací tlačítko na skříni. Signál přijde na piny F_PANEL v pravém dolním rohu a putuje k řídicímu čipu Super I/O, který hlídá zapínání počítače (napájený z pohotovostní větve).',
        advanced: 'Krátké spojení pinů PWR_BTN uzemní signál na čipu Nuvoton Super I/O (napájeném z +5VSB). Ten ověří stav ochranných obvodů a pošle požadavek čipsetu i zdroji na přechod ze stavu ACPI S5 do S0.'
      },
      {
        id: 'p2',
        component: 'ATX_PWR',
        peripheral: 'psu',
        bus: 'power',
        callout: 'Sepnutí zdroje (24-pin ATX + 2× 8-pin CPU_12V)',
        telemetry: { bus: 'ATX 24-pin + EPS 12V', speed: '+12V / +5V / +3,3V', latency: '~100–300 ms (PWR_OK)' },
        path: [[107, 771], [560, 771], [560, 324], [845, 324], [945, 324], [945, 34], [257, 34]],
        basic: 'Čip Super I/O dá zdroji povel k zapnutí. Zdroj spustí plný výkon a pošle elektřinu do hlavního 24pinového konektoru ATX a do dvou horních 8pinových konektorů pro procesor.',
        advanced: 'Signál PSON# na 24pinovém ATX konektoru klesne na LOW, zdroj rozběhne hlavní měniče (+12V, +5V, +3.3V) a po stabilizaci napětí vrátí desce signál Power OK (PWR_OK). Silnoproudé +12V proudí do CPU_12V_1 a CPU_12V_2.'
      },
      {
        id: 'p3',
        component: 'VRM',
        bus: 'power',
        callout: 'DIGI+ VRM přemění 12V na přesné napětí pro CPU',
        telemetry: { bus: '16+2+2 fází DIGI+ VRM', speed: '12V → ~1,15V (až 200+ W)', latency: 'Mikrosekundová regulace' },
        path: [[257, 34], [257, 112], [440, 112], [325, 112], [325, 317], [494, 317]],
        basic: 'Napájecí kaskáda VRM (řada cívek a tranzistorů kolem procesoru) bezpečně sníží 12 V na přesných ~1,15 V, které procesor potřebuje k životu. Teprve teď se procesor probudí.',
        advanced: 'Digitální PWM kontrolér DIGI+ VRM rozbíhá 16+2+2 napájecích fází (110A power stages) a po dosažení napětí Vcore/VSoC uvolní signál RESET# pro Socket AM5.'
      },
      {
        id: 'p4',
        component: 'BIOS_CHIP',
        bus: 'control',
        callout: 'Procesor načítá startovací program z UEFI BIOS ROM',
        telemetry: { bus: 'SPI Flash (256 Mb)', speed: 'UEFI AMI BIOS / AGESA', latency: '~0,5–2 s' },
        path: [[179, 678], [218, 678], [218, 716], [276, 716], [355, 716], [355, 468], [494, 468], [494, 317]],
        basic: 'Probuzený procesor ještě nezná Windows — nejdříve si z malého čipu UEFI BIOS přečte základní instrukce, jak otestovat součástky (proces POST).',
        advanced: 'Bezpečnostní procesor AMD PSP (Platform Security Processor) v CPU ověří integritu kódu ze 256Mb SPI Flash paměti a spustí AGESA inicializaci platformy AM5.'
      },
      {
        id: 'p5',
        component: 'Q_LEDS',
        bus: 'control',
        qled: 'cpu',
        callout: 'Q-LED 1/4 [ČERVENÁ]: Kontrola CPU → OK!',
        telemetry: { bus: 'POST Fáze 1: CPU', speed: 'Q-LED CPU = Červená', latency: 'Test jader a cache' },
        path: [[494, 317], [600, 317], [600, 101], [839, 101]],
        basic: 'V pravém horním rohu problikne červená kontrolka CPU. Deska ověřila, že procesor správně komunikuje a má stabilní napájení.',
        advanced: 'Diagnostická dioda Q-LED CPU (red) indikuje probíhající inicializaci procesoru, frekvenčních generátorů (BCLK 100 MHz) a interní sběrnice Infinity Fabric.'
      },
      {
        id: 'p6',
        component: 'RAM',
        bus: 'memory',
        qled: 'dram',
        callout: 'Q-LED 2/4 [ŽLUTÁ]: Trénink a test DDR5 RAM → OK!',
        telemetry: { bus: 'POST Fáze 2: DRAM', speed: 'Q-LED DRAM = Žlutá', latency: 'DDR5 Memory Training' },
        path: [[494, 317], [724, 307], [724, 101], [839, 101]],
        basic: 'Rozsvítí se žlutá kontrolka DRAM. Procesor otestuje všechny osazené paměti DDR5 a doladí jejich přesné časování (tzv. memory training).',
        advanced: 'Q-LED DRAM (yellow): CPU čte SPD/EXPO profily přes sběrnici I3C/SMBus a provádí kalibraci zpoždění a napětí paměťových kanálů DDR5.'
      },
      {
        id: 'p7',
        component: 'PCIE_1',
        peripheral: 'monitor',
        bus: 'video',
        qled: 'vga',
        callout: 'Q-LED 3/4 [BÍLÁ]: Inicializace GPU → Obraz na monitoru!',
        telemetry: { bus: 'POST Fáze 3: VGA', speed: 'Q-LED VGA = Bílá', latency: 'PCIe Link Training' },
        path: [[494, 317], [360, 482], [360, 625], [55, 625], [-90, 625]],
        basic: 'Svítí bílá kontrolka VGA. Deska probudí grafickou kartu v horním PCIe slotu a na monitoru se poprvé objeví logo ASUS ProArt!',
        advanced: 'Q-LED VGA (white): Proběhne PCIe 5.0 x16 Link Training, inicializace Video BIOSu (GOP) grafické karty a aktivace výstupu DisplayPort.'
      },
      {
        id: 'p8',
        component: 'M2_1',
        bus: 'pcie5',
        qled: 'boot',
        callout: 'Q-LED 4/4 [ZELENÁ]: Nalezen NVMe disk → Start Windows!',
        telemetry: { bus: 'POST Fáze 4: BOOT', speed: 'Q-LED BOOT = Zelená', latency: 'Předání řízení OS' },
        path: [[406, 559], [494, 482], [494, 317], [724, 307]],
        basic: 'Zelená kontrolka BOOT potvrdí, že deska našla NVMe SSD disk s operačním systémem. Windows se začnou načítat z disku M.2_1 do paměti RAM a všechny Q-LED zhasnou!',
        advanced: 'Q-LED BOOT (yellow-green): UEFI Boot Manager najde EFI systémový oddíl na NVMe M.2_1, spustí Windows Boot Manager (bootmgfw.efi) a zavede jádro operačního systému do DDR5 RAM.'
      }
    ]
  },

  {
    id: 'key_w_move',
    number: 2,
    hotkey: 'W',
    title: 'Stisk klávesy W → Pohyb ve hře',
    shortTitle: 'Zmáčknutí klávesy W → Monitor',
    icon: '⌨️',
    category: 'Hraní & Odezva',
    triggerLabel: 'Stiskni W (nebo Přehrát)',
    monitorMode: 'game',
    peripherals: ['keyboard', 'monitor'],
    summary: 'Kompletní cesta signálu od stisku klávesy W na USB klávesnici až po posun postavy na monitoru.',
    steps: [
      {
        id: 'w1',
        component: 'USB_REAR',
        peripheral: 'keyboard',
        bus: 'usb',
        callout: 'Klávesnice posílá kód klávesy W přes USB',
        telemetry: { bus: 'USB 3.2 Gen 2 (HID)', speed: '12 Mb/s (HID paket)', latency: '~1 ms (1000 Hz)' },
        path: [[-90, 170], [22, 170], [68, 170]],
        basic: 'Zmáčkl jsi klávesu W. Elektronika v klávesnici pozná sepnutý spínač a pošle digitální zprávu (paket s kódem klávesy W) USB kabelem do zadního konektoru základní desky.',
        advanced: 'Mikrokontrolér klávesnice detekuje sepnutí v matici spínačů (debounce) a připraví 8bajtový USB HID report (scancode 0x1A = W). Hostitelský řadič xHCI si tento paket vyzvedne při dalším USB polling cyklu (při 1000 Hz do 1 ms).'
      },
      {
        id: 'w2',
        component: 'X870E_1',
        bus: 'usb',
        callout: 'USB řadič v čipsetu X870E zpracuje vstup',
        telemetry: { bus: 'Interní USB trasa → xHCI', speed: '10 Gbps port', latency: '< 0,1 ms' },
        path: [[68, 170], [148, 170], [148, 716], [276, 716]],
        basic: 'Signál putuje po měděných cestičkách na desce do čipsetu AMD X870E. Ten funguje jako dopravní uzel pro USB porty, zprávu od klávesnice přečte a připraví ji k předání procesoru.',
        advanced: 'Diferenciální pár USB signálu přichází do xHCI řadiče integrovaného v primárním čipu AMD X870E (Promontory 21 #1). Řadič uloží HID report přes DMA do paměťového bufferu a vygeneruje MSI-X přerušení směrem k CPU.'
      },
      {
        id: 'w3',
        component: 'CPU',
        bus: 'chipset',
        callout: 'Čipset hlásí událost procesoru (AM5)',
        telemetry: { bus: 'PCIe 4.0 x4 Uplink', speed: '7,88 GB/s', latency: '~0,5 µs' },
        path: [[276, 716], [350, 716], [350, 468], [460, 468], [460, 317], [494, 317]],
        basic: 'Čipset pošle informaci vysokorychlostní sběrnicí nahoru do procesoru AMD Ryzen. Procesor okamžitě přeruší méně důležitou práci a předá stisk klávesy W operačnímu systému a běžící hře.',
        advanced: 'Přes přímý čipsetový uplink PCIe 4.0 x4 dorazí přerušení do jádra CPU. Jádro spustí obsluhu přerušení (ISR) USB ovladače, operační systém Windows doručí událost WM_KEYDOWN herní smyčce (game loop).'
      },
      {
        id: 'w4',
        component: 'RAM',
        bus: 'memory',
        callout: 'CPU ↔ DDR5 RAM: přepočet nové pozice hráče',
        telemetry: { bus: 'Dual-Channel DDR5', speed: '~96 GB/s', latency: '~65 ns' },
        path: [[494, 317], [618, 317], [724, 317], [724, 230], [724, 390], [724, 317], [618, 317], [494, 317]],
        basic: 'Procesor si z operační paměti DDR5 načte aktuální souřadnice hráče, mapu a fyziku kolizí, připočte krok dopředu (osa Z) a uloží novou pozici zpět do RAM. Zároveň připraví pokyny pro grafickou kartu.',
        advanced: 'Integrovaný paměťový řadič (IMC) v CPU přistupuje obousměrně přes 128bitovou dvoukanálovou sběrnici DDR5 k datovým strukturám herního enginu. CPU aktualizuje transformační matici kamery a sestaví frontu příkazů vykreslování (DirectX 12 / Vulkan Command Buffer).'
      },
      {
        id: 'w5',
        component: 'PCIE_1',
        bus: 'pcie5',
        callout: 'Přenos příkazů do GPU přes PCIe 5.0 x16',
        telemetry: { bus: 'PCIe 5.0 x16 (CPU → GPU)', speed: '64 GB/s (jednosměrně)', latency: '~1 µs' },
        path: [[494, 317], [494, 482], [360, 482], [360, 625]],
        basic: 'Procesor posílá po nejširší datové dálnici na desce (PCIe 5.0 x16) balík příkazů do grafické karty: „Posuň kameru o krok vpřed a nakresli nový snímek scény!“',
        advanced: '16 přímých linek PCIe 5.0 z procesoru přenáší vykreslovací příkazy (draw calls) a uniform buffery s novou maticí kamery do grafické karty osazené ve slotu PCIEX16(G5)_1.'
      },
      {
        id: 'w6',
        component: 'PCIE_1',
        bus: 'pcie5',
        callout: 'GPU počítá 3D scénu, stíny a nový snímek',
        telemetry: { bus: 'GPU VRAM + Shadery', speed: '> 700 GB/s (interní VRAM)', latency: '~4–8 ms / snímek' },
        path: [[360, 625], [520, 625], [220, 625], [360, 625]],
        basic: 'Data jsou teď uvnitř grafické karty! Tisíce jejích výpočetních jader paralelně přepočítají polohu všech 3D objektů, textury, světla a stíny a složí z nich kompletní nový obrázek (miliony pixelů).',
        advanced: 'Grafická pipeline (Vertex Shader → Rasterizer → Fragment/Pixel Shader + Ray Tracing) zpracuje geometrii scény v lokální paměti GDDR VRAM a vykreslí finální matici pixelů (např. 2560×1440) do zadního snímkového bufferu (Back Buffer).'
      },
      {
        id: 'w7',
        component: 'PCIE_1',
        peripheral: 'monitor',
        bus: 'video',
        callout: 'Obraz letí přes DisplayPort do monitoru → Pohyb!',
        telemetry: { bus: 'DisplayPort 1.4 / 2.1', speed: '32,4–80 Gbps', latency: '~1–4 ms (scanout)' },
        path: [[360, 625], [160, 625], [55, 625], [-90, 625]],
        basic: 'Hotový snímek opouští grafickou kartu přes DisplayPort kabel přímo do monitoru. Monitor rozsvítí pixely podle nových barev a ty vidíš, jak se tvoje postava pohnula dopředu — celé to trvalo zlomek sekundy!',
        advanced: 'Display Engine grafické karty provede swap bufferů (V-Sync / VRR), zakóduje obraz do vysokorychlostních paketů DisplayPort a odešle je na výstupní konektor karty. Řadič panelu (T-CON) v monitoru překreslí pixely — celková odezva „click-to-photon“ činí cca 10–20 ms.'
      }
    ]
  },

  {
    id: 'ssd_save',
    number: 3,
    hotkey: 'S',
    title: 'Uložení dat na NVMe SSD (M.2_1)',
    shortTitle: 'Zápis na NVMe SSD',
    icon: '💾',
    category: 'Úložiště',
    triggerLabel: 'Uložit soubor (S)',
    monitorMode: 'ssd',
    peripherals: ['monitor'],
    summary: 'Jak se velký projekt nebo uložená hra zapíše z paměti RAM na přímý PCIe 5.0 NVMe disk M.2_1.',
    steps: [
      {
        id: 's1',
        component: 'CPU',
        bus: 'memory',
        callout: 'CPU zahajuje uložení souboru z RAM',
        telemetry: { bus: 'CPU ↔ DDR5 RAM', speed: '~96 GB/s', latency: '~65 ns' },
        path: [[724, 307], [600, 307], [494, 317]],
        basic: 'Když dáš „Uložit“, soubory jsou zatím jen v dočasné paměti RAM. Procesor připraví datové bloky a zadá pokyn k trvalému zápisu na rychlý SSD disk.',
        advanced: 'Operační systém (NTFS/VFS) převede zápis souboru na logické bloky (LBA), zapíše NVMe příkaz Write do Submission Queue v paměti DDR5 a zazvoní na registr „Doorbell“ řadiče SSD.'
      },
      {
        id: 's2',
        component: 'M2_1',
        bus: 'pcie5',
        callout: 'Přímá dálnice PCIe 5.0 x4 (CPU → M.2_1)',
        telemetry: { bus: 'PCIe 5.0 x4 (přímé linky)', speed: 'až 14,5 GB/s', latency: '~15 µs' },
        path: [[494, 317], [494, 482], [406, 482], [406, 559]],
        basic: 'Data letí z paměti a procesoru rovnou do slotu M.2_1 pod chladičem M.2 Q-Release. Nemusí obcházet čipset, takže rychlost přenosu je extrémní (přes 10 GB za sekundu!).',
        advanced: 'Slot M.2_1 je na desce ProArt X870E připojen přímo na 4 linky PCIe 5.0 z procesoru Ryzen 9000/7000. Řadič NVMe SSD si pomocí DMA (Direct Memory Access) sám přetahuje data z DDR5 přes CPU I/O Die bez zatížení jader.'
      },
      {
        id: 's3',
        component: 'M2_1',
        bus: 'pcie5',
        callout: 'Řadič SSD ukládá data do NAND paměti',
        telemetry: { bus: 'NVMe 2.0 + SLC Cache', speed: '12 800 MB/s zápis', latency: '~25 µs' },
        path: [[406, 559], [530, 559], [285, 559], [406, 559]],
        basic: 'Řadič uvnitř SSD disku nejdříve uloží data do rychlé vyrovnávací paměti a pak je trvale zapíše do buněk flash paměti (NAND). Masivní chladič odvádí teplo, které při tom vzniká.',
        advanced: 'NVMe řadič vypočítá opravné kódy (LDPC ECC), rozloží bloky rovnoměrně kvůli opotřebení (wear leveling) přes více kanálů do 3D TLC NAND čipů (nejdříve v rychlém pSLC režimu) a potvrdí dokončení v Completion Queue.'
      },
      {
        id: 's4',
        component: 'X870E_1',
        bus: 'chipset',
        callout: 'Čipset přeposílá signál aktivity disku',
        telemetry: { bus: 'PCIe 4.0 x4 → X870E #1 → #2', speed: 'Řídicí signál', latency: '< 1 ms' },
        path: [[406, 559], [350, 559], [350, 716], [276, 716], [679, 717]],
        basic: 'Poznámka k architektuře: kdyby byl SSD ve spodním slotu M.2_3 nebo M.2_4, šla by všechna data přes tyto dva čipy X870E. Teď tudy projde alespoň signál o aktivitě úložiště směrem k přednímu panelu.',
        advanced: 'Čipset AMD X870E (řetězec Prom21 #1 → Prom21 #2) obsluhuje spodní sloty M.2_3, M.2_4, porty SATA6G_1–4 a také generuje signál aktivity úložiště pro LED indikátor na skříni.'
      },
      {
        id: 's5',
        component: 'F_PANEL',
        bus: 'control',
        callout: 'Bliknutí diody aktivity disku (+HDD_LED-) na skříni',
        telemetry: { bus: 'F_PANEL (+HDD_LED-)', speed: 'Stavový signál 3,3V', latency: 'Okamžitá indikace' },
        path: [[679, 717], [832, 717], [832, 1011]],
        basic: 'Signál dorazí do konektoru F_PANEL v pravém dolním rohu desky a rozbliká malou diodu na přední straně skříně. Soubor je bezpečně uložen na disku!',
        advanced: 'Výstup +HDD_LED- na 10-1pinovém konektoru F_PANEL spíná indikační LED na čelním panelu skříně a systém potvrdí aplikaci úspěšný flush souboru na trvalé úložiště.'
      }
    ]
  },

  {
    id: 'lan_10g',
    number: 4,
    hotkey: 'L',
    title: 'Síťová komunikace přes 10Gb LAN',
    shortTitle: '10Gb Ethernet LAN',
    icon: '🌐',
    category: 'Síť a multiplayer',
    triggerLabel: 'Přijmout 10Gb paket',
    monitorMode: 'lan',
    peripherals: ['router', 'monitor'],
    summary: 'Cesta síťových dat z routeru přes ultra-rychlý 10Gb Marvell Ethernet port až do paměti a aplikace.',
    steps: [
      {
        id: 'l1',
        component: 'LAN_PORTS',
        peripheral: 'router',
        bus: 'network',
        callout: 'Pakety přicházejí kabelem do 10GbE LAN portu',
        telemetry: { bus: 'Marvell AQtion 10GBASE-T', speed: '10 Gbps (1,25 GB/s)', latency: '~0,2 ms' },
        path: [[-90, 284], [25, 284], [73, 284]],
        basic: 'Z domácího routeru nebo serveru přitečou síťovým kabelem (RJ-45) data do horního 10Gb portu. Ochrana ASUS LANGuard filtruje rušení a zelená LED na portu začne blikat.',
        advanced: 'Konektor RJ-45 portu LAN2 (Marvell AQtion 10GbE) přijímá signály 10GBASE-T po 4 párech kabelu Cat6a. Přepěťová ochrana LANGuard chrání linku před ESD a čip NIC provede demodulaci PAM-16 a kontrolu CRC ethernetového rámce.'
      },
      {
        id: 'l2',
        component: 'X870E_1',
        bus: 'network',
        callout: 'Síťový řadič předává pakety čipsetu X870E',
        telemetry: { bus: 'PCIe 3.0/4.0 (NIC → X870E)', speed: '10 Gbps plný duplex', latency: '~2 µs' },
        path: [[73, 284], [156, 284], [156, 716], [276, 716]],
        basic: 'Síťová karta převede elektrické impulsy z kabelu na digitální pakety a pošle je po desce do čipsetu AMD X870E.',
        advanced: 'Řadič Marvell AQtion je napojen na PCIe linky primárního čipu AMD X870E. Provádí hardwarové odlehčení kontrolních součtů (TCP/UDP Checksum Offload & RSS) a směřuje datové pakety přes čipset nahoru k CPU.'
      },
      {
        id: 'l3',
        component: 'CPU',
        bus: 'chipset',
        callout: 'Uplink do CPU: rozbalení TCP/IP paketu',
        telemetry: { bus: 'PCIe 4.0 x4 Uplink', speed: '7,88 GB/s', latency: '~1 µs' },
        path: [[276, 716], [355, 716], [355, 465], [494, 465], [494, 317]],
        basic: 'Pakety procházejí hlavní linkou z čipsetu do procesoru. Operační systém ověří, kterému programu data patří (např. hra, prohlížeč nebo stahování videa).',
        advanced: 'Síťový řadič vyvolá přerušení MSI-X. Jádro operačního systému v CPU zpracuje hlavičky IPv4/IPv6 a TCP/UDP v síťovém zásobníku a přiřadí payload příslušnému socketu aplikace.'
      },
      {
        id: 'l4',
        component: 'RAM',
        bus: 'memory',
        callout: 'Uložení přijatých dat do bufferu v DDR5 RAM',
        telemetry: { bus: 'DDR5 Dual-Channel (DMA)', speed: '~96 GB/s', latency: '~65 ns' },
        path: [[494, 317], [630, 317], [724, 307]],
        basic: 'Přijatá data (např. nová poloha spoluhráče v multiplayeru nebo stažený kus videa) se uloží do operační paměti RAM, odkud si je hned vezme aplikace.',
        advanced: 'Přenos dat z síťové karty do kruhového bufferu (RX Ring Buffer) v DDR5 probíhá přes DMA, takže procesor nemusí kopírovat každý bajt ručně. Aplikace vyčte hotová data z uživatelské paměti.'
      },
      {
        id: 'l5',
        component: 'PCIE_1',
        peripheral: 'monitor',
        bus: 'video',
        callout: 'Aktualizace obrazu na monitoru (stav hry / stahování)',
        telemetry: { bus: 'PCIe 5.0 x16 → DisplayPort', speed: '64 GB/s + DP', latency: '~5 ms' },
        path: [[724, 307], [494, 317], [494, 482], [360, 482], [360, 625], [55, 625], [-90, 625]],
        basic: 'Procesor předá aktualizovaný stav grafické kartě a ta na monitoru zobrazí pohyb ostatních hráčů nebo rychlost stahování přes 10Gb síť.',
        advanced: 'Herní/síťová aplikace aktualizuje scénu nebo uživatelské rozhraní, odešle nový render frame přes PCIe 5.0 x16 do GPU a výstup DisplayPort vykreslí aktualizovaná data na monitor.'
      }
    ]
  },

  {
    id: 'audio_out',
    number: 5,
    hotkey: 'A',
    title: 'Přehrávání zvuku do sluchátek',
    shortTitle: 'Audio → Sluchátka',
    icon: '🎧',
    category: 'Zvuk a multimédia',
    triggerLabel: 'Přehrát zvuk',
    monitorMode: 'audio',
    peripherals: ['headphones'],
    summary: 'Jak se digitální zvuk z hry nebo hudby mění v izolovaném čipu Realtek ALC1220P na analogový signál pro sluchátka.',
    steps: [
      {
        id: 'a1',
        component: 'RAM',
        bus: 'memory',
        callout: 'CPU míchá a dekóduje digitální zvuk z RAM',
        telemetry: { bus: 'CPU ↔ DDR5 RAM (PCM)', speed: '32-bit / 192 kHz', latency: '~2–10 ms buffer' },
        path: [[724, 307], [600, 307], [494, 317]],
        basic: 'Procesor načte z paměti RAM digitální zvukové stopy (hudbu, efekty výstřelů, hlas spoluhráčů), smíchá je dohromady a připraví čistý digitální proud čísel (vzorků zvuku).',
        advanced: 'Audio engine operačního systému (WASAPI) v CPU dekóduje komprimovaný zvuk a namixuje více kanálů do nekomprimovaného PCM proudu (až 32-bit/192 kHz) v kruhovém audio bufferu v DDR5.'
      },
      {
        id: 'a2',
        component: 'X870E_1',
        bus: 'chipset',
        callout: 'Digitální audio putuje do čipsetu X870E',
        telemetry: { bus: 'PCIe 4.0 x4 → HD Audio', speed: 'Digitální PCM tok', latency: '< 0,5 ms' },
        path: [[494, 317], [460, 468], [350, 468], [350, 716], [276, 716]],
        basic: 'Digitální zvuková data sjedou z procesoru hlavní sběrnicí do čipsetu AMD X870E, který řídí zvukovou sběrnici na základní desce.',
        advanced: 'Řadič HD Audio (Azalia) v čipsetu X870E si přes izochronní DMA přenosy průběžně načítá PCM rámce z RAM, aby nedošlo k výpadkům zvuku (buffer underrun).'
      },
      {
        id: 'a3',
        component: 'AUDIO_CODEC',
        bus: 'audio',
        callout: 'Realtek ALC1220P (DAC): převod z 0/1 na analogový zvuk',
        telemetry: { bus: 'HD Audio → DAC 120 dB SNR', speed: 'Zlaté audio kondenzátory', latency: 'Izolovaná vrstva PCB' },
        path: [[276, 716], [200, 716], [200, 894], [95, 894]],
        basic: 'Zvukový čip Realtek ALC1220P v levém spodním rohu převede digitální čísla (0 a 1) na plynulou analogovou elektrickou vlnu. Je oddělený speciální čárou na PCB, aby zvuk nešuměl.',
        advanced: 'V odstíněné audio zóně (Audio Shielding) provede převodník DAC v kodeku ALC1220P digitálně-analogovou konverzi (120 dB SNR). Interní sluchátkový zesilovač upraví zisk podle změřené impedance sluchátek a filtrační kondenzátory vyhladí signál.'
      },
      {
        id: 'a4',
        component: 'AUDIO_IO',
        peripheral: 'headphones',
        bus: 'audio',
        callout: 'Analogový signál vede do LINE OUT → Sluchátka!',
        telemetry: { bus: '3,5mm Jack (LINE OUT)', speed: 'Analogový stereo signál', latency: 'Rychlost elektřiny' },
        path: [[95, 894], [62, 894], [62, 458], [-90, 458]],
        basic: 'Zesílená analogová vlna putuje izolovanou trasou po levém okraji desky do pozlaceného 3,5mm konektoru LINE OUT a kabelem rozkmitá měniče ve tvých sluchátkách!',
        advanced: 'Analogové cesty levého a pravého kanálu vedou po oddělených vrstvách PCB podél levého okraje až k zadnímu pozlacenému jacku LINE OUT (s obvodem de-pop proti lupání při zapojení).'
      }
    ]
  },

  {
    id: 'usb4_dpin',
    number: 6,
    hotkey: 'U',
    title: 'ProArt USB4 (40 Gbps) + DisplayPort IN',
    shortTitle: 'USB4 + DP IN (1 kabel)',
    icon: '🔌',
    category: 'Specialita ProArt X870E',
    triggerLabel: 'Spustit USB4 tunel',
    monitorMode: 'usb4',
    peripherals: ['monitor'],
    summary: 'Unikátní funkce této desky (manuál str. 47–48): sloučení obrazu z grafiky (DP IN) a 40Gbps dat do jednoho USB-C kabelu!',
    steps: [
      {
        id: 'u1',
        component: 'PCIE_1',
        bus: 'video',
        callout: 'GPU posílá obraz kabelem zpět do zadního DP IN',
        telemetry: { bus: 'GPU → Externí DP kabel → DP IN', speed: 'DisplayPort 1.4 (32,4 Gbps)', latency: 'Přímý passthrough' },
        path: [[360, 625], [50, 625], [-32, 625], [-32, 58], [65, 58]],
        basic: 'Tato deska má speciální trik pro tvůrce! Krátký DisplayPort kabel z balení spojí výstup tvé výkonné grafické karty se VSTUPEM „DP IN“ nahoře na zadním panelu základní desky.',
        advanced: 'Dedikovaná GPU v PCIEX16(G5)_1 vyvede nativní DisplayPort 1.4 signál do zadního konektoru DP IN (#1 v manuálu str. 30 & 47). Díky tomu může výkon dedikované GPU proudit přes integrovaný USB4 port desky.'
      },
      {
        id: 'u2',
        component: 'ASM4242',
        bus: 'video',
        callout: 'Vstup obrazu do řadiče ASMedia ASM4242',
        telemetry: { bus: 'DP IN → ASMedia ASM4242', speed: 'Podpora až 8K @ 60 Hz', latency: 'Nulová rekomprese' },
        path: [[65, 58], [188, 58], [188, 192]],
        basic: 'Obraz z konektoru DP IN vede krátkou cestou na základní desce přímo do chytrého čipu ASMedia ASM4242 (viditelný vlevo nahoře bez chladičů).',
        advanced: 'Vysokofrekvenční diferenciální linky DisplayPort 1.4 přivádějí nekomprimovaný videosignál přímo na vstupní piny hostitelského řadiče USB4 ASMedia ASM4242.'
      },
      {
        id: 'u3',
        component: 'CPU',
        bus: 'pcie5',
        callout: 'Současně proudí data z CPU do ASM4242 (PCIe 4.0 x4)',
        telemetry: { bus: 'CPU → ASM4242 (PCIe 4.0 x4)', speed: '40 Gbps USB4 data', latency: 'Přímé linky z CPU' },
        path: [[494, 317], [380, 317], [380, 192], [188, 192]],
        basic: 'Ve stejný okamžik tečou z procesoru do stejného čipu ASM4242 i bleskurychlá data (např. pro USB hub v monitoru, čtečku karet nebo externí disk).',
        advanced: 'Procesor AMD Ryzen vyčleňuje 4 přímé linky PCIe 4.0 výhradně pro řadič ASM4242. Ten tak dostává plnou šířku pásma pro USB4 40 Gbps i PCIe tunneling (pro dokovací stanice a externí NVMe boxy).'
      },
      {
        id: 'u4',
        component: 'USB_REAR',
        peripheral: 'monitor',
        bus: 'usb',
        callout: 'USB4 EC1 posílá OBRAZ + DATA jedním USB-C kabelem!',
        telemetry: { bus: 'USB4® Type-C EC1 (40 Gbps)', speed: '8K video + data + 15W PD', latency: 'Single-cable ProArt' },
        path: [[188, 192], [110, 192], [110, 145], [20, 145], [-25, 84], [-90, 84]],
        basic: 'Čip ASM4242 spojí obraz z grafické karty i data z procesoru dohromady a pošle je jediným USB-C kabelem (port EC1) přímo do profesionálního monitoru!',
        advanced: 'ASM4242 multiplexuje DisplayPort 1.4 stream a USB/PCIe pakety do jednoho USB4 spojení (40 Gbps, port EC1) a zároveň nabízí napájení 5V/3A. Na monitoru tak jedním kabelem funguje obraz z RTX karty i vestavěný USB hub.'
      }
    ]
  },

  {
    id: 'wifi7_bt',
    number: 7,
    hotkey: 'F',
    title: 'Bezdrátový přenos Wi-Fi 7 & Bluetooth 5.4',
    shortTitle: 'Wi-Fi 7 / Bluetooth',
    icon: '📡',
    category: 'Bezdrátová síť',
    triggerLabel: 'Přenos Wi-Fi 7',
    monitorMode: 'wifi',
    peripherals: ['wifi_ant'],
    summary: 'Jak signál z ASUS WiFi Q-Antény projde přes modul MT7927 a čipset X870E až do procesoru a RAM.',
    steps: [
      {
        id: 'f1',
        component: 'WIFI7',
        peripheral: 'wifi_ant',
        bus: 'network',
        callout: 'Q-Anténa zachytí 6 GHz signál → modul MT7927',
        telemetry: { bus: 'Wi-Fi 7 (802.11be) 320 MHz', speed: 'až 6,5 Gbps (2×2 MIMO)', latency: 'Multi-Link (MLO)' },
        path: [[-90, 413], [40, 413], [121, 413]],
        basic: 'Externí anténa ASUS WiFi Q-Antenna zachytí rádiové vlny z routeru (nebo Bluetooth signál z bezdrátového ovladače) a přivede je do malého kovového modulu M.2(WIFI) na levé straně desky.',
        advanced: 'Rádiový čip MediaTek MT7927 (pásma 2,4 / 5 / 6 GHz, 320 MHz šířka kanálu, modulace 4K-QAM) demoduluje bezdrátový signál 802.11be a dekóduje šifrované rámce WPA3 (případně BT 5.4 pakety).'
      },
      {
        id: 'f2',
        component: 'X870E_1',
        bus: 'chipset',
        callout: 'Modul MT7927 posílá data do čipsetu X870E',
        telemetry: { bus: 'PCIe (Wi-Fi) / USB 2.0 (BT)', speed: 'Přenos do Prom21 #1', latency: '~10 µs' },
        path: [[121, 413], [210, 413], [210, 716], [276, 716]],
        basic: 'Bezdrátový modul převede rádiový signál na digitální data a pošle je po základní desce do čipsetu AMD X870E.',
        advanced: 'Konektor M.2 (Key E) vede PCIe linku (pro Wi-Fi 7 MAC/PHY) a USB 2.0 linku (pro Bluetooth 5.4 řadič) do primárního čipu AMD X870E (Promontory 21).'
      },
      {
        id: 'f3',
        component: 'CPU',
        bus: 'chipset',
        callout: 'Čipset předává síťová data nahoru do CPU',
        telemetry: { bus: 'PCIe 4.0 x4 Uplink', speed: '7,88 GB/s', latency: '~1 µs' },
        path: [[276, 716], [355, 716], [355, 468], [494, 468], [494, 317]],
        basic: 'Čipset X870E zabalí přijaté pakety a pošle je vysokorychlostní linkou k procesoru, který je zpracuje pro webový prohlížeč, stream nebo online hru.',
        advanced: 'Přes PCIe 4.0 x4 uplink jsou data směrována do CPU I/O Die. Ovladač bezdrátové sítě vyhodnotí prioritu paketů (QoS / CreationFirst) a předá je jádru OS.'
      },
      {
        id: 'f4',
        component: 'RAM',
        bus: 'memory',
        callout: 'Hotová data uložena v DDR5 RAM pro aplikace',
        telemetry: { bus: 'Dual-Channel DDR5', speed: '~96 GB/s', latency: '~65 ns' },
        path: [[494, 317], [625, 317], [724, 307]],
        basic: 'Dekódovaná data (např. načtené video, webová stránka nebo pohyb z bezdrátového ovladače) jsou připravena v paměti RAM pro okamžité použití.',
        advanced: 'Síťový stack OS zapíše přijatý datový proud do vyrovnávací paměti aplikace v DDR5 RAM. V případě Bluetooth HID (bezdrátový ovladač) pak událost pokračuje stejným cyklem do hry a GPU jako v 1. scénáři!'
      }
    ]
  },

  {
    id: 'usb_to_nvme',
    number: 8,
    hotkey: 'C',
    title: 'USB Flash / HDD → Kopírování na NVMe SSD',
    shortTitle: 'Připojení USB Flash/HDD → NVMe',
    icon: '💽',
    category: 'Externí úložiště → SSD',
    triggerLabel: 'Kopírovat z USB (C)',
    monitorMode: 'usb_copy',
    peripherals: ['usbdrive'],
    summary: 'Připojení externího USB flash disku nebo HDD na zadní panel a přenos dat přes čipset, CPU a DDR5 RAM do interního NVMe SSD (M.2_1).',
    steps: [
      {
        id: 'c1',
        component: 'USB_REAR',
        peripheral: 'usbdrive',
        bus: 'usb',
        callout: 'Připojení USB Flash/HDD na zadní panel (detekce + čtení)',
        telemetry: { bus: 'USB 10Gbps / 20Gbps (UASP)', speed: 'až 1 000–2 000 MB/s', latency: 'Plug & Play + 5V napájení' },
        path: [[-90, 220], [22, 220], [68, 220]],
        basic: 'Připojil jsi externí USB flash disk nebo přenosný HDD/SSD do rychlého zadního portu. Deska mu dodá napájení 5 V, operační systém disk automaticky rozpozná a začne z něj číst kopírovaný soubor.',
        advanced: 'Detekce připojení na pinech USB 3.2 Gen 2 / Gen 2×2. Hostitelský řadič xHCI provede enumeraci zařízení (čtení USB deskriptorů), přidělí mu adresu a aktivuje protokol UASP (USB Attached SCSI) pro rychlý paralelní přenos datových bloků.'
      },
      {
        id: 'c2',
        component: 'X870E_1',
        bus: 'usb',
        callout: 'USB řadič v čipsetu X870E přijímá data z externího disku',
        telemetry: { bus: 'Zadní USB → xHCI (Prom21 #1)', speed: '10–20 Gbps', latency: 'Převod USB → PCIe' },
        path: [[68, 220], [148, 220], [148, 716], [276, 716]],
        basic: 'Data z externího USB disku putují po měděných cestičkách na desce do čipsetu AMD X870E. Vestavěný USB řadič rozbalí USB pakety a nachystá je pro předání dál do systému.',
        advanced: 'Vysokorychlostní diferenciální páry (SSTX/SSRX) přivádějí datový tok do integrovaného řadiče xHCI v primárním čipu AMD X870E (Promontory 21 #1), který převádí USB bulk/stream pakety na PCIe transakce (TLP).'
      },
      {
        id: 'c3',
        component: 'CPU',
        bus: 'chipset',
        callout: 'Čipset posílá data nahoru do CPU (PCIe 4.0 x4 uplink)',
        telemetry: { bus: 'PCIe 4.0 x4 Uplink', speed: '7,88 GB/s', latency: '~1 µs' },
        path: [[276, 716], [350, 716], [350, 468], [460, 468], [460, 317], [494, 317]],
        basic: 'Čipset přepošle načtené části souboru hlavní dálnicí k procesoru. Procesor (Windows) zkontroluje souborový systém, ověří volné místo na cílovém NVMe disku a řídí celé kopírování.',
        advanced: 'Data procházejí čipsetovým uplinkem PCIe 4.0 x4 do CPU I/O Die. Ovladač souborového systému (NTFS/exFAT) řídí kopírovací operaci, mapuje logické sektory a plánuje zápis do fronty cílového NVMe disku.'
      },
      {
        id: 'c4',
        component: 'RAM',
        bus: 'memory',
        callout: 'Meziuložení v DDR5 RAM (vyrovnávací buffer)',
        telemetry: { bus: 'Dual-Channel DDR5 (Page Cache)', speed: '~96 GB/s', latency: '~65 ns' },
        path: [[494, 317], [620, 317], [724, 307], [620, 307], [494, 317]],
        basic: 'Data nejdou z USB rovnou na interní SSD — nejdříve se na zlomek sekundy uloží do rychlé vyrovnávací paměti v DDR5 RAM! Díky tomu běží kopírování plynule, i když USB disk čte pomaleji, než SSD zapisuje.',
        advanced: 'Řadič xHCI ukládá načtené bloky pomocí DMA do systémové vyrovnávací paměti (OS Page Cache) v dvoukanálové DDR5 RAM. Odtud si hotové stránky paměti převezme cílový NVMe disk rovněž přes DMA bez zatěžování jader CPU.'
      },
      {
        id: 'c5',
        component: 'M2_1',
        bus: 'pcie5',
        callout: 'Trvalý zápis do interního NVMe SSD (M.2_1 · PCIe 5.0 x4)',
        telemetry: { bus: 'PCIe 5.0 x4 (přímé linky z CPU)', speed: 'až 14,5 GB/s (limitováno USB)', latency: '~20 µs zápis' },
        path: [[494, 317], [494, 482], [406, 482], [406, 559], [530, 559], [285, 559], [406, 559]],
        basic: 'Data letí z RAM přes procesor po přímé dálnici PCIe 5.0 x4 do interního NVMe SSD ve slotu M.2_1. Řadič SSD je zapíše do buněk flash paměti (NAND), kde zůstanou uložena i po vypnutí PC.',
        advanced: 'Řadič NVMe 2.0 v přímém CPU slotu M.2_1 si přes DMA načítá bloky z DDR5 Page Cache, vypočítá korekční kódy LDPC ECC a ukládá data přes více kanálů do 3D TLC NAND (nejdříve do rychlé pSLC cache).'
      },
      {
        id: 'c6',
        component: 'F_PANEL',
        bus: 'control',
        callout: 'Dokončení kopírování + bliknutí HDD LED na skříni',
        telemetry: { bus: 'F_PANEL (+HDD_LED-)', speed: 'Zápis ověřen a uzavřen', latency: 'Soubor trvale uložen' },
        path: [[406, 559], [350, 559], [350, 716], [679, 717], [832, 717], [832, 1011]],
        basic: 'Interní NVMe SSD hlásí, že všechny bloky jsou bezpečně zapsané. Čipset rozbliká kontrolku aktivity disku na předním panelu skříně (F_PANEL) a externí USB disk lze teď bezpečně odebrat!',
        advanced: 'NVMe SSD zapíše potvrzení do Completion Queue, operační systém zapíše aktualizovanou tabulku souborů (MFT flush), uvolní Page Cache v RAM a čipset X870E signalizuje aktivitu úložiště na pinu +HDD_LED-.'
      }
    ]
  },

  {
    id: 'usb_print',
    number: 9,
    hotkey: 'T',
    title: 'Zpracování dat pro tisk → Tiskárna přes USB',
    shortTitle: 'Tisk dokumentu → USB tiskárna',
    icon: '🖨️',
    category: 'Tisk a periferie',
    triggerLabel: 'Vytisknout dokument (T)',
    monitorMode: 'print',
    peripherals: ['printer'],
    summary: 'Načtení uloženého dokumentu z interního NVMe SSD do DDR5 RAM, převod v CPU (ovladač tiskárny) a odeslání tiskové úlohy přes čipset a USB 2.0 na tiskárnu.',
    steps: [
      {
        id: 't1',
        component: 'M2_1',
        bus: 'pcie5',
        callout: 'Načtení uloženého dokumentu z NVMe SSD (M.2_1 → RAM)',
        telemetry: { bus: 'PCIe 5.0 x4 (M.2_1 → CPU → RAM)', speed: 'až 14,5 GB/s', latency: '~20 µs čtení' },
        path: [[406, 559], [406, 482], [494, 482], [494, 317], [620, 317], [724, 307]],
        basic: 'Nejdříve je potřeba otevřít uložený dokument z disku. Rychlý NVMe SSD disk ve slotu M.2_1 přečte soubor z trvalé paměti a pošle ho přímou linkou PCIe 5.0 přes procesor do operační paměti DDR5 RAM.',
        advanced: 'Aplikace požádá operační systém o otevření souboru. Řadič NVMe SSD ve slotu M.2_1 (4 přímé linky PCIe 5.0 z CPU) načte bloky z 3D NAND a pomocí DMA je zapíše přímo do operační paměti DDR5 RAM.'
      },
      {
        id: 't2',
        component: 'RAM',
        bus: 'memory',
        callout: 'Dokument v DDR5 RAM vstupuje do tiskové fronty (Spooler)',
        telemetry: { bus: 'DDR5 RAM (Print Spooler)', speed: '~96 GB/s', latency: 'Tisková fronta OS' },
        path: [[724, 307], [724, 230], [724, 385], [724, 307]],
        basic: 'Klikl jsi na „Tisk“. Načtený text, písma i obrázky dokumentu jsou teď v operační paměti DDR5 RAM. Operační systém je vloží do tiskové fronty, abys mohl hned dál pracovat, zatímco se stránka chystá k tisku.',
        advanced: 'Aplikace předá vykreslovací příkazy tiskovému subsystému Windows (Print Spooler). Dokument je uložen do dočasného bufferu (EMF/XPS) v paměti DDR5 RAM pro následné zpracování ovladačem tiskárny.'
      },
      {
        id: 't3',
        component: 'CPU',
        bus: 'memory',
        callout: 'CPU + ovladač převádějí stránku na tiskové body (RGB → CMYK)',
        telemetry: { bus: 'CPU ↔ DDR5 (Rasterizace RIP)', speed: '600–1200 DPI · CMYK', latency: '~50–200 ms / str.' },
        path: [[724, 307], [610, 307], [494, 317]],
        basic: 'Procesor pomocí ovladače tiskárny přeloží dokument do jazyka, kterému tiskárna rozumí — rozpočítá ho na miliony jemných barevných bodů (CMYK) a zkomprimuje data k odeslání.',
        advanced: 'Jádra procesoru provedou rasterizaci (RIP) dokumentu do tiskového jazyka (PCL, PostScript nebo PDF/raster), převedou barvy z monitorového RGB do tiskového CMYK a připraví datové bloky v RAM.'
      },
      {
        id: 't4',
        component: 'X870E_1',
        bus: 'chipset',
        callout: 'Tisková data putují z CPU do čipsetu AMD X870E',
        telemetry: { bus: 'PCIe 4.0 x4 Uplink → X870E', speed: '7,88 GB/s', latency: '~1 µs' },
        path: [[494, 317], [460, 468], [350, 468], [350, 716], [276, 716]],
        basic: 'Hotová tisková data sjedou z procesoru hlavní sběrnicí dolů do čipsetu AMD X870E, který na základní desce spravuje zadní USB porty.',
        advanced: 'Zpracovaná tisková data přecházejí přes čipsetový uplink PCIe 4.0 x4 do primárního čipu AMD X870E (Promontory 21 #1), kde je přes DMA přebírá vestavěný hostitelský USB řadič xHCI.'
      },
      {
        id: 't5',
        component: 'USB_REAR',
        bus: 'usb',
        callout: 'USB řadič posílá pakety na zadní USB 2.0 port (port 28)',
        telemetry: { bus: 'USB 2.0 High-Speed (Bulk)', speed: '480 Mb/s (s kontrolou CRC)', latency: 'Bezchybný přenos' },
        path: [[276, 716], [156, 716], [156, 354], [73, 354]],
        basic: 'USB řadič v čipsetu zabalí tiskovou stránku do malých USB paketů s kontrolou chyb (aby se cestou neztratil ani jediný bod) a pošle je po desce na zadní USB 2.0 konektor.',
        advanced: 'Řadič xHCI odešle data režimem USB Bulk Transfer (třída USB Printer Class, 480 Mb/s) s kontrolním součtem CRC a potvrzováním každého paketu (ACK) na zadní port USB 2.0 (port 28).'
      },
      {
        id: 't6',
        component: 'USB_REAR',
        peripheral: 'printer',
        bus: 'usb',
        callout: 'Tiskárna přijímá data a tiskne hotovou stránku na papír!',
        telemetry: { bus: 'USB kabel → Tiskárna', speed: 'Tisk + potvrzení stavu', latency: 'Stránka vytištěna' },
        path: [[73, 354], [18, 354], [-90, 344]],
        basic: 'Data dorazí USB kabelem do paměti tiskárny. Tiskárna podá list papíru, přenese na něj toner nebo inkoust podle vypočítaných bodů a vyjede hotová vytištěná stránka!',
        advanced: 'Řadič tiskárny přijme USB pakety do lokální vyrovnávací paměti, řídí krokové motory posuvu papíru a laserovou jednotku či tiskovou hlavu (CMYK). Po dokončení odešle přes USB zpět stavový paket o dokončení úlohy.'
      }
    ]
  }
];
