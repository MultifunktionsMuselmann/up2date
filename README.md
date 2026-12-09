# up2date

Nachrichten- und Börsen-App: Weltmärkte, Börse, Welt, Deutschland, Region Rosenheim/München (mit Verkehr), English und Shqip (Kosovo/Albanien), dazu tägliche Vokabeln mit Wiederholung.

**App öffnen:** https://multifunktionsmuselmann.github.io/up2date/

Aufs iPhone: Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

## So funktioniert es

- `.github/workflows/update.yml` läuft alle 10 Minuten bei GitHub (kostenlos), holt mit `scripts/fetch.mjs` alle Feeds und Kurse und veröffentlicht die Seite neu über GitHub Pages.
- `index.html` ist die App. Sie lädt jede Minute die neuesten Daten nach.
- Einstellungen (Watchlist, Vokabel-Fortschritt) bleiben im jeweiligen Browser gespeichert.

## Quellen oder Kurse ändern

In `config.json`:
- `feeds`: Nachrichtenquellen (`cat` ist der Tab: boerse, welt, de, region, en, sq).
- `markets`: die Kurskacheln.
- `extraSymbols`: Aktien, die du in die Watchlist aufnehmen kannst (Yahoo-Kürzel).

Hinweis: GitHub pausiert zeitgesteuerte Abläufe, wenn im Repository 60 Tage lang nichts passiert. Dann unter „Actions“ einmal auf „Enable workflow“ klicken.
