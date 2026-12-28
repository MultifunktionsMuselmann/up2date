# up2date

Nachrichten- und Börsen-App: Rosenheim und München, Deutschland (deutsche Nachrichten über Deutschland und die Welt), World (die ganze Welt auf Englisch), Kosovo und Albanien, Weltbörsen von DAX und Dow Jones bis Nikkei und Hang Seng.

**App öffnen:** https://multifunktionsmuselmann.github.io/up2date/

Aufs iPhone: Link in Safari öffnen, auf Teilen tippen, dann „Zum Home-Bildschirm“.

## So kommen neue Daten hinein

- **Aktualisieren-Knopf:** holt tagesschau (auch Bayern), Deutsche Welle und Wetter sofort direkt.
- **GitHub im Hintergrund** (`.github/workflows/update.yml`): holt alle übrigen Quellen und die Kurse, die es nicht live gibt. Eingestellt ist alle 15 Minuten, tatsächlich startet GitHub meist nur alle 3 bis 7 Stunden. Die App zeigt den Stand beim Öffnen und beim Druck auf den Knopf.
- **Mit GitHub-Schlüssel** (App, Einstellungen): der Knopf startet auch diesen Abruf sofort, Dauer etwa eine Minute.

Automatik abschalten: in `update.yml` die zwei Zeilen unter `schedule` samt `schedule:` löschen.

Artikel, die der Verlag als Bezahlartikel kennzeichnet, sortiert `scripts/fetch.mjs` aus.

## Kurse

Die Börsenseite ist eine Liste mit Abschnitten (Indizes, Aktien, Rohstoffe, Währungen, Krypto; in `index.html`: `ABT`). Ein Tipp auf eine Zeile öffnet den Verlauf.

**Rückblick:** Über der Liste und in jedem Kurs steht eine Leiste mit dem Datum. Auf der Liste nach links wischen oder „‹“ zeigt den Tag davor, ein Tipp auf das Datum öffnet den Kalender. Dann zeigt die App die Schlusskurse und den Tagesverlauf von damals (`TAG` in `index.html`). `scripts/archiv.mjs` holt dafür die Tageskurse der letzten 2 Jahre und den Verlauf der letzten 12 Monate nach `data/tage.json` und `data/archiv/`.

**Diagramm im Kurs:** Finger auf die Linie legen und schieben (am Computer mit der Maus darüberfahren). Der Punkt fährt mit, oben stehen Kurs und Veränderung von diesem Moment, über dem Punkt das Datum und die Uhrzeit. Gezeichnet wird es in `index.html` (`drawDetail`, `zeig`). Den Verlauf holt `kurven.js` direkt im Browser: von CNBC (Börsen, Währungen, Rohstoffe) und von Bitstamp (Krypto), nur für den offenen Wert und höchstens einmal pro Minute. Deutsche und europäische Verläufe sind dort etwa 15 Minuten verzögert, der Live-Kurs darüber nicht. CNBC ist keine zugesagte Schnittstelle: Antwortet sie nicht, nimmt die App die eigenen Daten (`ersatz`) und schreibt „nicht live“ dazu.

Die Kurse kommen live über die Bausteine von TradingView (Zuordnung in `index.html`, `TVM`). Indizes sind Echtzeitkurse von Brokern wie Capital.com und weichen leicht vom offiziellen Stand ab, US-Aktien sind 15 Minuten verzögert. Was es dort nicht gibt (z. B. TecDAX, KOSPI), kommt vom letzten Abruf bei GitHub und steht mit Uhrzeit unter „Weitere Börsen, nicht live“.

## Blase „Vortag“

Zeigt auf der Börsenseite, wie sich die wichtigsten Aktien am letzten Handelstag vor heute verändert haben (Schlusskurs gegen Schlusskurs davor). Die Aktien stehen in `config.json` unter `wichtig`, die Schlusskurse holt `scripts/fetch.mjs` nach `data/markets.json` (`tage`).

## Briefings

Auf der Startseite steht ab 06:00 Uhr das Morgenbriefing und ab 18:00 Uhr das Abendbriefing. Von 06:00 bis 09:00 und von 18:00 bis 20:00 Uhr wird es laufend aktualisiert, danach bleibt es stehen (Zeitfenster: `BR_Z` in `index.html`; `scripts/brief.mjs` hebt die Meldungen auf, damit es auch später am Tag vollständig ist).

Man liest es im Vollbild und wischt von Meldung zu Meldung: Bild, Überschrift, Zusammenfassung, Quellen. Zuerst kommt das Wichtigste, danach stehen Deutschland und World bunt gemischt (`brListe`). „Vorlesen“ benutzt die Stimme des Geräts, Deutsch auf Deutsch und World auf Englisch. Die App merkt sich je Ausgabe, was schon gelesen ist.

`briefing.js` wählt nach festen Regeln aus: Zahl der Redaktionen, die berichten, Platz auf den Startseiten von tagesschau, Spiegel, FAZ und BBC (`top` in `config.json`), Stichwörter und Alter. Meinung, Ratgeber, Sport und Liveticker zählen weniger. Was im letzten Briefing stand, kommt nur wieder, wenn mindestens vier Redaktionen Neues melden. Regionales, Kosovo & Albanien und Börse kommen im Briefing nicht vor (`erlaubt`).

### Zusammenfassungen

`.github/workflows/texte.yml` läuft nach jedem Abruf. Ein offenes Sprachmodell (Gemma 4, 26B) läuft dabei direkt auf dem GitHub-Rechner, kostenlos und ohne Schlüssel. `scripts/texte.mjs` gibt ihm bis zu sechs Berichte über dasselbe Ereignis und lässt sie in eigenen Worten zusammenfassen. Verworfen wird ein Text, wenn darin eine Zahl steht, die keine Quelle nennt, wenn zwölf Wörter am Stück übernommen sind oder wenn er nicht zur Überschrift passt. Trotzdem kann die KI Fehler machen, deshalb steht das bei jeder Meldung dabei, mit Links zu den Quellen.

Das Ergebnis ist `texte.json` im Zweig `texte`. Eine Meldung braucht etwa eine Minute. Solange eine Zusammenfassung fehlt, zeigt die App, was die Redaktionen selbst schreiben. Anderes Modell: `MODELL` in `texte.yml`. Alles neu schreiben: `FASSUNG` in `scripts/texte.mjs` erhöhen.

## Jede Nachricht nur einmal

`gleich.js` erkennt, ob mehrere Quellen über dieselbe Geschichte berichten, auch wenn die Überschriften verschieden sind (Deutsch, Englisch, Albanisch). Gezeigt wird eine Karte, die anderen öffnet man mit „weitere Quellen“. Jede Geschichte steht nur in einer Rubrik. Kosovo & Albanien erscheint nur in seiner Rubrik, nicht auf der Startseite und nicht im Briefing. Was im Briefing steht, kommt auf der Startseite nicht noch einmal, und das Abendbriefing wiederholt das Morgenbriefing nicht. Ländernamen und gemeinsame Begriffe stehen oben in der Datei.

## Neue Version der App

Der GitHub-Ablauf schreibt die Version in die Seite und in `version.txt`. Die App vergleicht beides beim Öffnen, beim Zurückholen aus dem Hintergrund, alle fünf Minuten und beim blauen Knopf und lädt sich dann selbst neu, außer mitten in einer Übung oder Eingabe.

## Aussehen

Die Regeln für das Design im Stil von iOS 27 stehen am Ende des `<style>`-Blocks in `index.html`. Der Regler „Glas“ in den Einstellungen setzt `--ga`, „Schriftgröße“ setzt `--fs`. Wie viele Meldungen zuerst zu sehen sind, steht in `ZEIGE`.

## Lernbereich (Vokabeln)

Programm: `lernen.js`. Der Lernstoff liegt als Text im Ordner `lernen/` und lässt sich direkt ergänzen:

- `en.txt`, `sq.txt`: ein Wort je Zeile, `Wort | Deutsch | Beispiel mit [Lücke] | Übersetzung | Formen | Erklärung`. Die Erklärung steht in der Sprache, die gelernt wird. Deutsch dient nur der Suche und der ausschaltbaren Hilfe. Eine Zeile mit `#` beginnt ein neues Thema.
- `en-grammatik.txt`, `sq-grammatik.txt`: `>` ist eine Regel, sonst `Satz mit ___ | richtig | falsch | falsch | falsch | Erklärung`. `!` schaltet automatisch erzeugte Aufgaben ein.
- `verben.txt`: albanische Verbtabellen und unregelmäßige englische Verben.
- `en-gross.json`: großer englischer Wortschatz, automatisch erstellt aus [Wiktionary](https://en.wiktionary.org/) (CC BY-SA 3.0, Auszug von Matthias Buchmeier) und [WordNet 3.1](https://wordnet.princeton.edu/) (Princeton University). Diese Datei steht ebenfalls unter CC BY-SA 3.0.

Beide Abteilungen sind einsprachig (Texte in `TX` in `lernen.js`). In einer Runde kommt jeder Fehler zurück, bis er zweimal richtig war, falsche Wörter müssen einmal abgeschrieben werden. Fällige Wiederholungen kommen vor neuen Wörtern.

Der Lernstand wird nur im Browser des jeweiligen Geräts gespeichert (`u2d.lern.en`, `u2d.lern.sq`). Nach Änderungen am Lernstoff `VER` in `lernen.js` und `?v=` in `index.html` erhöhen.

## Quellen oder Kurse ändern

**Seriös:** Es stehen nur öffentlich-rechtliche Sender, Nachrichtenagenturen und große Redaktionen in der Liste, für die Region auch die Lokalportale. `scripts/fetch.mjs` lässt Klatsch, Werbung, Horoskope, Ratgeber, Rätsel, Videos und Meinungsbeiträge weg (`LEICHT`, `LEICHT_URL`). Sport erscheint nur, wenn er auf einer Startseite steht.

In `config.json`: `feeds` (Nachrichten), `markets` (Kurse), `extraSymbols` (Aktien, die angezeigt werden können, Yahoo-Kürzel).

GitHub pausiert die Automatik nach 60 Tagen ohne Änderung im Repository. Dann unter „Actions“ auf „Enable workflow“ klicken.
