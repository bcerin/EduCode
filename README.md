# EduCode

Preprost Windows program za vizualno programiranje **Arduino Nano** (ATmega328P, stari bootloader), podoben PictoBloxu.

Bloki: **ko se program zažene**, **ponavljaj za vedno**, **ponovi N krat**, **če / če-sicer**, **čakaj X sekund**, **nastavi pin kot** (izhod / vhod / vhod s pull-up), **digital write** in **pin je VISOKO/NIZKO** (digital read), pini D2–D13.
Gumb »Naloži na Arduino« kodo prevede in naloži na ploščo (vgrajen `arduino-cli`, Arduino IDE ni potreben).

## Simulator vezja (kot Tinkercad Circuits)
Desno od blokov je virtualno vezje: **Arduino Nano**, **breadboard**, **LED** (5 barv), **upor** (100 Ω – 10 kΩ), **tipka**, **stikalo**, **baterija 9 V / 3 V** in **žice**.
- Komponente povleci iz palete na površino; vtaknejo se v luknje breadboarda (ali jih povežeš z žicami mimo njega).
- Žico potegneš z miško od ene luknje/nožice do druge. `R` zasuka, `Delete` izbriše izbrani element, kolesce miške približa.
- »▶ Zaženi simulacijo« izvede blokovni program: LED utripa, na Nanu zasveti »L« (D13). Klikneš lahko stikalo in tipko; blok »pin Dn je …« bere njuno stanje. Tipka med D2 in GND z »vhod s pull-up uporom« da NIZKO, ko je pritisnjena.
- LED brez upora pregori (nad 40 mA), pini nad 40 mA so označeni kot preobremenjeni.
- Vezje se shrani skupaj s projektom (`.educode`).

## Namestitveni program (Windows)
Vsak push zažene GitHub Actions (`.github/workflows/build-windows.yml`), ki zgradi `EduCode Setup.exe`
(arduino-cli + jedro arduino:avr + gonilnik CH340 so vključeni). Prenesi ga pod *Actions → Artifacts*.

## Razvoj na Windows
```
npm install
npm run prepare-tools   # prenese arduino-cli in jedro v mapo tools/
npm start
npm run dist            # zgradi namestitveni program v dist/
```
`npm test` preveri generator kode.

## Videz blokov in licence
Bloki uporabljajo Blockly (Apache-2.0) z izrisovalnikom `zelos` in barvami kategorij, podobnimi Scratchu 3.
Iz projekta Scratch ni prekopirane kode. Ime »Scratch«, logotip in maskota so blagovne znamke Scratch Foundation,
zato jih v programu ne uporabljamo in ne trdimo, da je program povezan s Scratchem.
