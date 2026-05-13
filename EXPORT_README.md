# Database Export Tool

Exportiere alle Gemälde-Daten aus der Firestore-Datenbank im JSON- oder CSV-Format.

## Installation

```bash
npm install
```

## Setup: Firebase Service Account Key

1. Gehe zur [Firebase Console](https://console.firebase.google.com/)
2. Wähle Projekt: **beautyjudgement-f5259**
3. Gehe zu: ⚙️ **Projekteinstellungen** → **Dienstkonto**
4. Klicke: **Neue private Taste generieren**
5. JSON-Datei wird heruntergeladen → speichern als `serviceAccountKey.json`

## Verwendung

### Umgebungsvariable setzen

```bash
# macOS/Linux
export FIREBASE_KEY_PATH=$(pwd)/serviceAccountKey.json

# Windows (PowerShell)
$env:FIREBASE_KEY_PATH = "C:\path\to\serviceAccountKey.json"
```

### Export starten

```bash
# JSON (Standard)
node export-data.js
npm run export:json

# CSV (für Excel/Tabellen)
node export-data.js --format csv
npm run export:csv

# Mit Bildern (Base64)
node export-data.js --include-images

# Nur erste 10 Records
node export-data.js --max-records 10

# Output in spezifische Datei
node export-data.js --output backup.json
```

## Optionen

| Option | Kurz | Beschreibung | Default |
|--------|------|-------------|---------|
| `--format` | `-f` | `json` oder `csv` | `json` |
| `--output` | `-o` | Ausgabedatei | `paintings-YYYY-MM-DD.{json\|csv}` |
| `--include-images` | `-i` | Thumbnails als Base64 einbinden | `false` |
| `--max-records` | `-m` | Nur erste N Records | `null` (alle) |

## Output-Formate

### JSON
```json
[
  {
    "id": "abc123",
    "name": "Gemälde-Name",
    "overall": 7.4,
    "createdAt": "2026-05-13T10:30:00.000Z",
    "criteria": {
      "komposition": { "score": 8, "note": "Ausgewogene Komposition..." },
      "farbgebung": { "score": 7, "note": "Harmonische Palette..." },
      ...
    },
    "thumbnail": "[thumbnail data]"
  }
]
```

### CSV
```csv
ID,Name,Overall Score,Created At,Komposition,Farbgebung,Technik,...
abc123,Gemälde-Name,7.4,2026-05-13T10:30:00.000Z,8,7,9,...
```

## Sicherheit

⚠️ **Wichtig:**
- `serviceAccountKey.json` wird in `.gitignore` ignoriert
- **Niemals** die Private Key in Git committen!
- Behandle die Key-Datei wie ein Passwort

## Fehlerbehandlung

| Fehler | Lösung |
|--------|--------|
| `FIREBASE_KEY_PATH not set` | Exportiere die Umgebungsvariable (siehe oben) |
| `Key file not found` | Prüfe den Dateipfad |
| `Permission denied` | Prüfe Firestore Security Rules |
| `No paintings found` | Datenbank ist noch leer |

## Beispiele

```bash
# Backup vor Änderungen
node export-data.js --format json --output backup-$(date +%s).json

# Archiv mit Bildern
node export-data.js --include-images --output archiv-mit-bildern.json

# Top 5 Gemälde für Report
node export-data.js --format csv --max-records 5 --output top5.csv
```

## Automatisierte Backups (Optional)

```bash
# Täglich um 2 Uhr nachts exportieren
0 2 * * * cd /path/to/BeautyJudgement && FIREBASE_KEY_PATH=$(pwd)/serviceAccountKey.json node export-data.js --output backups/paintings-$(date +\%Y-\%m-\%d).json
```

## Support

Bei Fragen oder Problemen → GitHub Issues erstellen
