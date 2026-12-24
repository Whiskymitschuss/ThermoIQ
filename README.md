# Dartline

Offlinefähige X01-Web-App ohne externe Laufzeitabhängigkeiten. Öffne index.html im Browser oder starte im Projektordner `python3 -m http.server 8080`. Bei HTTPS oder localhost lädt der Service Worker die Dateien beim ersten Besuch für spätere Offline-Starts. Bei Änderungen die Cache-Version in sw.js erhöhen.

- Neues Spiel öffnet Spieler, Reihenfolge, Training und Regeln. Legs und Sets sind die jeweils benötigten Siege. Der Anwurf wechselt pro Leg reihum.
- Auf der Scheibe tippen oder per Tastatur einen Multiplikator und eine Zahl wählen. Nach dem Zoom lässt sich die Scheibe verschieben. Über Verlauf einzelne Würfe korrigieren.
- Standard-Bust verwirft die Aufnahme. Bei deaktivierter Rücksetzung bleiben frühere Treffer der Aufnahme bestehen. Master Out erlaubt Double, Triple und Bull. Single Out ist frei. Checkout-Wege listen wertende Treffer in Wurfreihenfolge auf.
- Statistik zählt tatsächlich eingegebene Darts, inklusive Fehlwürfe. First 9 berücksichtigt je Leg die ersten neun Würfe. Checkout-Quote ist ein Näherungswert, da das angezielte Feld unbekannt ist. PDF über den Druckdialog speichern.
- Der aktuelle Spielstand und eine separate manuelle Sicherung liegen lokal im jeweiligen Browser. Neues Spiel → Spielstand laden stellt die Sicherung wieder her. Beim Löschen von Browserdaten gehen beide verloren.
- Einstellungen erlauben einen eigenen lokalen Wurfton. Vibration erfordert Browserunterstützung.

Tests mit Node.js über `node test.cjs`. engine.js enthält Regeln und Auswertung, board.js Geometrie und Zeichnung, app.js die Oberfläche und Speicherung.

Zum präzisen Zielen auf der unvergrößerten Scheibe gedrückt halten, das Fadenkreuz verschieben und loslassen. Außerhalb des äußeren Zahlenrings loslassen oder Esc drücken bricht die Eingabe ab. Bei aktivem Zoom bleibt das Verschieben der Scheibe per Touch möglich.
