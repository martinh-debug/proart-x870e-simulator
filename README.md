# ASUS ProArt X870E-CREATOR WIFI — Interaktivní výukový simulátor

Čistě statická webová aplikace (HTML + CSS + JavaScript) bez externích závislostí a bez nutnosti backendového serveru.

## Lokální spuštění
Stačí otevřít soubor `index.html` v libovolném moderním prohlížeči (Chrome, Edge, Firefox, Safari).

## Nasazení na web (3 nejjednodušší způsoby)

### 1. Netlify Drop (nejrychlejší, zdarma, do 30 sekund)
1. Otevři https://app.netlify.com/drop
2. Přetáhni celou složku `proart-x870e-simulator` do okna prohlížeče.
3. Okamžitě získáš veřejnou HTTPS adresu pro žáky nebo prezentaci.

### 2. GitHub Pages (zdarma, trvalé, ideální pro další úpravy)
1. Nahraj obsah složky `proart-x870e-simulator` do nového GitHub repozitáře.
2. V **Settings → Pages** vyber větev `main` a složku `/ (root)`.
3. Aplikace poběží na `https://<tvoje-jmeno>.github.io/<nazev-repo>/`.

### 3. Vlastní webhosting (FTP) nebo vložení do školního webu
1. Zkopíruj celou složku přes FTP na svůj webhosting (např. do podadresáře `/simulator/`).
2. Pokud chceš simulátor vložit přímo do stránky na školním webu (nebo WordPressu), použij:
```html
<iframe
  src="https://tvoje-domena.cz/simulator/"
  width="100%"
  height="820"
  style="border: 1px solid #c8a45d; border-radius: 12px;"
  allowfullscreen>
</iframe>
```

## Jak přidat další scénář (8., 9., ...)
Otevři soubor `js/scenarios.js` a přidej nový objekt do pole `window.BoardSim.SCENARIOS` se seznamem kroků (`steps`), souřadnicemi trasy (`path`), typem sběrnice (`bus`) a texty pro `basic` i `advanced` režim.
