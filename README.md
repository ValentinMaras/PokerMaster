# PokerMaster

Texas Hold'em lernen und üben, als installierbare Web-App. Läuft offline, ohne Konto, ohne Tracking und ohne Echtgeld.

- **Heute:** kurzes Tagestraining, falsch gelöste Aufgaben kommen nach 1, 3 und 7 Tagen wieder
- **Lernen:** zehn Lektionen und das Quiz „Welche Hand gewinnt?“
- **Starthände:** neun Situationen am Sechsertisch mit Tabelle
- **Odds:** Outs, Pot Odds, Call oder Fold
- **Szenarien:** 34 Situationen auf Flop, Turn und River mit Erklärung und geschätztem Wert jeder Antwort
- **Tisch:** fünf Computergegner mit vier Spielstilen, Tipp und Auswertung der eigenen Entscheidungen

Starthände und Tipps sind Richtwerte und Schätzungen, keine exakte Lösung. Der Stand liegt nur im Browser (localStorage-Schlüssel `poker`, nicht umbenennen).

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | gesamte Oberfläche |
| `engine.js` | Handbewertung, Ranges, Spielablauf, Computergegner, Trainer |
| `kurs.js` | Lektionen |
| `szenen.js` | Szenarien, erzeugt mit `node werkzeuge/szenen.js` aus `werkzeuge/szenen-quelle.js` |
| `sw.js` | Offline-Speicher |

Neue Version: Nummer in `index.html` und `VERSION` in `sw.js` hochzählen.

Tests: `node test/test.js`. Trainer gegen Computergegner messen: `node test/trainer.js 40000`.

Schrift: Barlow Semi Condensed, SIL Open Font License (`fonts/LICENSE.txt`).
