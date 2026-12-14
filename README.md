# EduCode

Preprost Windows program za vizualno programiranje **Arduino Nano** (ATmega328P, stari bootloader), podoben PictoBloxu.

Bloki: **ko se program zažene**, **ponavljaj za vedno**, **ponovi N krat**, **čakaj X sekund**, **digital write (D2–D13)**.
Gumb »Naloži na Arduino« kodo prevede in naloži na ploščo (vgrajen `arduino-cli`, Arduino IDE ni potreben).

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
