# Infektio

Leeres Gerüst einer Nachschlage-App für den iPhone-Homescreen. Dieses Repo enthält **keine Inhalte**. Sie kommen aus einer TXT-Datei, die jeder selbst einspielt, und bleiben nur auf dem Gerät.

| Datei | Inhalt |
|---|---|
| `index.html`, `style.css`, `app.js` | Oberfläche, Aussehen, Logik |
| `sw.js`, `manifest.json`, `icon-*.png` | Offline-Betrieb und Homescreen |

`Infektio-Daten.txt` gehört nicht in dieses Repo.

## Veröffentlichen

Dateien ins Hauptverzeichnis legen, dann unter Settings > Pages den Branch `main` und den Ordner `/ (root)` wählen.

## Inhalte einspielen

1. Seite in Safari öffnen, Teilen > Zum Home-Bildschirm.
2. App vom Homescreen öffnen und die TXT wählen oder ihren Text einfügen.
3. Neue Fassung später: Info > Neue TXT einspielen.

Zwei Arten von TXT (jeweils JSON):

- `"typ": "infektio-daten"`: kompletter Datensatz, ersetzt die Kapitel. Vorhandene Ergänzungen bleiben erhalten.
- `"typ": "infektio-ergaenzung"`: nur Leitlinien-Ergänzungen, wird zu den vorhandenen Kapiteln dazugelegt.

Lokal testen: `python3 -m http.server`, dann `http://localhost:8000`.
