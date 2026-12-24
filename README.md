# Dartline

[**Dartline für Android herunterladen (.apk)**](https://github.com/Whiskymitschuss/ThermoIQ/raw/refs/heads/main/downloads/Dartline.apk) · [Build und Prüfsumme](android/README.md)

Öffne die heruntergeladene Datei auf deinem Android-Gerät und tippe auf **Installieren**. Falls Android nachfragt, erlaube die Installation für den verwendeten Browser oder Dateimanager. Diese Berechtigung kannst du danach wieder entziehen. Die App funktioniert ab Android 8 mit aktuellem Android System WebView und startet auch offline. Browser und Android-App speichern ihre Spielstände getrennt.

## Browser-Version

![Dartline Startseite](docs/home.png)

[Mobile Spielansicht](docs/match.png)

Offlinefähige X01-Web-App ohne externe Laufzeitabhängigkeiten. Öffne index.html im Browser oder starte im Projektordner `python3 -m http.server 8080`. Bei HTTPS oder localhost lädt der Service Worker die Dateien beim ersten Besuch für spätere Offline-Starts. Bei Änderungen die Cache-Version in sw.js erhöhen.

- Neues Spiel öffnet Spieler, Reihenfolge, Training und Regeln. Legs und Sets sind die jeweils benötigten Siege. Der Anwurf wechselt pro Leg reihum.
- Auf der Scheibe tippen oder per Tastatur einen Multiplikator und eine Zahl wählen. Nach dem Zoom lässt sich die Scheibe verschieben. Über Verlauf einzelne Würfe korrigieren.
- Standard-Bust verwirft die Aufnahme. Bei deaktivierter Rücksetzung bleiben frühere Treffer der Aufnahme bestehen. Master Out erlaubt Double, Triple und Bull. Single Out ist frei. Checkout-Wege listen wertende Treffer in Wurfreihenfolge auf.
- Statistik zählt tatsächlich eingegebene Darts, inklusive Fehlwürfe. First 9 berücksichtigt je Leg die ersten neun Würfe. Checkout-Quote ist ein Näherungswert, da das angezielte Feld unbekannt ist. PDF über den Druckdialog speichern.
- Der aktuelle Spielstand und eine separate manuelle Sicherung liegen lokal im jeweiligen Browser. Neues Spiel → Spielstand laden stellt die Sicherung wieder her. Beim Löschen von Browserdaten gehen beide verloren.
- Einstellungen erlauben einen eigenen lokalen Wurfton. Vibration erfordert Browserunterstützung.

Tests mit Node.js über `node test.cjs`. engine.js enthält Regeln und Auswertung, board.js Geometrie und Zeichnung, app.js die Oberfläche und Speicherung.

Zum präzisen Zielen auf der unvergrößerten Scheibe gedrückt halten, das Fadenkreuz verschieben und loslassen. Außerhalb des äußeren Zahlenrings loslassen oder Esc drücken bricht die Eingabe ab. Bei aktivem Zoom bleibt das Verschieben der Scheibe per Touch möglich.

## Spielerprofile und Vollbild

Auf Home lassen sich Profile anlegen und durch Antippen ändern. Beim Spielstart kannst du Profile über die Namenschips ein- und auswechseln. Neue Namen erstellen beim Start ein Profil. Die Karriere umfasst die erfassten Würfe früherer und aktueller Spiele inklusive Training. Beim Zurücksetzen des aktuellen Spiels entfällt dessen Beitrag. Alte Spielstände ohne eindeutige ID erhalten beim Laden eine eigene ID.

Fotos werden lokal auf 160 × 160 Pixel zugeschnitten. Profile, Spielstände und Statistiken bleiben im Browserspeicher dieses Geräts. Das Vollbildsymbol öffnet auf unterstützten Geräten den Browser-Vollbildmodus, andernfalls wird die Navigation ausgeblendet. Erneut antippen zum Verlassen.

Manrope und Barlow Condensed sind lokal eingebunden. Die OFL-Lizenzen liegen in fonts/.

## Matchende und Quoten

![Sieg mit Feuerwerk](docs/victory.png)

Nach dem letzten Dart erscheinen der Siegername, das Ergebnis und die letzte Aufnahme. **Revanche** startet ein neues Match mit derselben Besetzung und denselben Regeln. **Schließen** führt zur vorherigen Ansicht. Auf dem Spielbildschirm kannst du den letzten Wurf rückgängig machen oder die Siegesansicht über **Ergebnis** erneut öffnen.

Unter **Einstellungen** lässt sich das Feuerwerk abschalten. Die Einstellung „Bewegung reduzieren“ des Geräts hat Vorrang. Unter **Sound** kannst du eigene Audiodateien für Wurf, Bust, 180, Leg/Satz und Matchsieg auswählen, vorhören und entfernen. Die Dateien werden im Browser gespeichert. Erlaubt sind bis zu 1 MB pro Ton, begrenzt durch den verfügbaren Browserspeicher. Ist für ein Ereignis kein Ton hinterlegt, verwendet die App den eigenen Wurfton. Ohne eigene Dateien bleibt das Spiel stumm.

- **Trefferquote** zählt Treffer auf Punktefeldern im Verhältnis zu allen Würfen, auch bei Bust oder vor Double In.
- **Checkout** zählt gewonnene Legs im Verhältnis zu den Würfen, vor denen ein regelkonformes Finish mit einem Dart möglich war.
- **Leg-Siege** beziehen sich auf abgeschlossene Legs des aktuellen Matches.
- **Siegquote** im Profil bezieht sich auf abgeschlossene Mehrspieler-Matches mit gespeichertem Sieger. Training, abgebrochene Spiele und frühere Archivdaten ohne Siegerangabe bleiben außen vor.

Ein Strich bedeutet, dass es bisher keine Gelegenheit für die jeweilige Quote gab.
