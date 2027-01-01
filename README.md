# RePanel — Your PC. Any device. One dashboard.

*Il tuo PC. Qualsiasi dispositivo. Un'unica dashboard.*

Turn any smartphone, tablet, or mobile browser into a **local real-time monitoring dashboard** for **Windows, macOS, and Linux** — no mobile app, no cloud account, and no external pairing server.

[Try online (EN)](https://paq1985.github.io/RePanel/?lang=en) · [Prova online (IT)](https://paq1985.github.io/RePanel/?lang=it) · [Offline Demo (`RePanel-Demo.html`)](RePanel-Demo.html) · [Italiano](#guida-rapida-in-italiano) · [Development Handoff](HANDOFF-ANTIGRAVITY.md)

<img align="right" width="240" src="docs/Studio.png" alt="RePanel Studio on a phone with CPU and RAM meters, Pomodoro timer, weather and animated dragon">

## Highlights

- **Live system monitoring:** CPU, RAM, disk usage, uptime, and high-load alerts.
- **Notifications & AI activity alerts:** Filterable feed with per-app tones, pinning, Do Not Disturb, and privacy-preserving start/end alerts for **ChatGPT, Claude Web, Gemini, Codex, Claude Code, and Antigravity** (no chat text is ever read or stored). See [GUIDA-IA.txt](GUIDA-IA.txt).
- **Studio & bedside mode:** Digital clock, stopwatch, Pomodoro timer, 8 themes (including Fantasy & Space), optional weather via Open-Meteo, local agenda, and PC music/volume controls.
- **Lite mode (`/lite.html`):** Lightweight layout with arrow-key navigation for older devices and Smart TVs.
- **Local-only security:** Remote access requires **HTTPS** and explicit pairing via a one-time **90-second QR** or **5-minute 8-digit PIN**.

<br clear="right">

---

## Quick Start (English)

### 1. Try without installing (Demo)
Open the [online demo](https://paq1985.github.io/RePanel/?lang=en) or download [`RePanel-Demo.html`](RePanel-Demo.html) and open it in any browser. All metrics and alerts in the demo are simulated.

### 2. Windows (No .NET SDK required)
Download from [**RePanel v1.0.0**](https://github.com/paq1985/RePanel/releases/tag/v1.0.0):
- **Guided Installer (recommended):** [**`RePanel-Setup.exe`**](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-Setup.exe) (per-user install, no administrator rights required, Start Menu shortcut and clean uninstall).
- **Portable ZIP:** [**`RePanel-1.0.0-win-x64.zip`**](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-win-x64.zip) — extract to a folder and open **`RePanel.exe`**.

First connection:
1. Open **RePanel** on your PC, keep **Home Wi-Fi · HTTPS** selected, and click **Start**.
2. On first use, follow the 3-step **Certificate setup** guide to trust `RePanel.crt` on your phone (see [SETUP-EN.txt](SETUP-EN.txt)).
3. Click **Connect device · QR** and scan the QR code within 90 seconds (or enter the 8-digit PIN within 5 minutes).

> **Note:** Builds are unsigned. Respect Windows SmartScreen prompts and workplace IT policies.

### 3. macOS & Linux
Download the `.tar.gz` archive from [**RePanel v1.0.0**](https://github.com/paq1985/RePanel/releases/tag/v1.0.0):
- **macOS:** [Apple Silicon (`osx-arm64`)](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-osx-arm64.tar.gz) · [Intel (`osx-x64`)](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-osx-x64.tar.gz)
- **Linux:** [x64 (`linux-x64`)](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-linux-x64.tar.gz) · [ARM64 (`linux-arm64`)](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-linux-arm64.tar.gz)

Extract and run:

```sh
./Start-RePanel.command
```

Open `http://127.0.0.1:8765` on the computer, or configure an HTTPS certificate and run `./Start-RePanel.command --lan` for mobile access.
On **macOS 14+**, you can also try the separate [Mac Companion preview](mac/README.md) (menu bar app with battery, calendar, and optional Microsoft 365 alerts).

---

## Guida rapida in italiano

### 1. Prova subito senza installare (Demo)
Apri la [demo online](https://paq1985.github.io/RePanel/?lang=it) oppure scarica [`RePanel-Demo.html`](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-Demo.html) e aprilo nel browser. Tocca **+ Avviso** per simulare una notifica e apri **Studio** per orologio, timer, meteo e temi. Tutti i dati nella demo sono simulati.

### 2. Windows (nessun SDK richiesto)
Scarica dalla release [**RePanel v1.0.0**](https://github.com/paq1985/RePanel/releases/tag/v1.0.0):
- **Installer guidato (consigliato):** [**`RePanel-Setup.exe`**](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-Setup.exe) (installazione per utente senza privilegi di amministratore, collegamento nel Menu Start e disinstallazione pulita).
- **Versione portatile (ZIP):** [**`RePanel-1.0.0-win-x64.zip`**](https://github.com/paq1985/RePanel/releases/download/v1.0.0/RePanel-1.0.0-win-x64.zip) — estrai in una cartella e apri **`RePanel.exe`**.

Primo collegamento:
1. Avvia **RePanel** sul PC, lascia selezionato **Wi-Fi casa · HTTPS** e premi **Avvia**.
2. Al primo utilizzo segui la guida in 3 passaggi **Certificato telefono** per autorizzare `RePanel.crt` (vedi [GUIDA-WIFI.txt](GUIDA-WIFI.txt)).
3. Premi **Collega dispositivo · QR** e inquadra il QR entro 90 secondi (oppure inserisci il PIN di 8 cifre entro 5 minuti).

> **Nota:** i binari non sono firmati digitalmente. Rispetta gli avvisi del sistema operativo e le policy aziendali.

### 3. macOS e Linux
Scarica l'archivio `.tar.gz` da [**RePanel v1.0.0**](https://github.com/paq1985/RePanel/releases/tag/v1.0.0) (`osx-arm64`, `osx-x64`, `linux-x64`, `linux-arm64`), estrailo ed esegui nel Terminale:

```sh
./Start-RePanel.command
```

Apri `http://127.0.0.1:8765` sul computer, oppure avvia con `--lan` dopo aver configurato un certificato HTTPS. Su **macOS 14+** è disponibile anche la preview separata [Mac Companion](mac/README.md).
Verifica l'integrità dei file con [`SHA256SUMS.txt`](https://github.com/paq1985/RePanel/releases/download/v1.0.0/SHA256SUMS.txt).

---

## Guides & Features / Guide e funzionalità

| Area | Guide |
| --- | --- |
| Home Wi-Fi & HTTPS certificate | [GUIDA-WIFI.txt](GUIDA-WIFI.txt) · [SETUP-EN.txt](SETUP-EN.txt) |
| AI alerts, Studio, music & weather | [GUIDA-IA.txt](GUIDA-IA.txt) |
| Bluetooth PAN (experimental) | [BLUETOOTH.md](BLUETOOTH.md) |
| Windows desktop notifications (experimental) | [NOTIFICHE.md](NOTIFICHE.md) |
| Mac Companion (macOS 14+) | [mac/README.md](mac/README.md) |

### Security & Privacy Model
- **Loopback HTTP, Remote HTTPS:** Remote access refuses plain HTTP. RePanel checks `REPANEL_PFX` first, then the user's personal certificate store, or generates a disposable 90-day per-IP CA on Windows Home Wi-Fi (the CA signing key is never stored on disk).
- **Sessions:** One-time 8-digit PIN (5 min), one-time QR ticket (90 s), `HttpOnly` + `SameSite=Strict` cookies, 24-hour expiry, instant revocation on stop or **Disconnect all**.
- **Optional controls:** Media/volume controls (`--media`), predefined PC commands (`--controls`), desktop window/power actions (`--desktop-actions`), and approved app launching (`--apps`, up to 100 local paths in `applications.txt`) are explicit opt-ins. Keep them off on shared or managed machines.
- **Optional weather:** When enabled in Studio, the host queries [Open-Meteo](https://open-meteo.com/) using a chosen city or coordinates rounded to 2 decimal places (15-minute in-memory cache). When disabled, no weather requests are made.

---

## Build & Test from Source (Developers)

Requirements: **.NET 11 SDK**, **Python 3.12+**, **Node.js**, and (.NET Framework 4.8 targeting pack + Inno Setup 6 on Windows for the launcher and installer).

```powershell
# Core unit, JS, and bridge checks
dotnet run --project tests/Pairing -c Release
Get-ChildItem tests -Filter *.js | ForEach-Object { node $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
python tests/task_bridge.py

# Regenerate offline demo after client changes
python scripts/demo.py

# Build Windows portable package and installer
.\Build-Windows.cmd
python tests/portable.py
iscc installer\RePanel.iss
```

On macOS or Linux, build a self-contained bundle with:

```sh
sh scripts/build-unix.sh
```

See [`.github/workflows/check.yml`](.github/workflows/check.yml) for the full Playwright, SignalR, and cross-platform CI matrix.

---

## License

MIT — see [LICENSE](LICENSE). Report security issues privately using GitHub Security Advisories and never include PINs, notification keys, certificates, or real notification contents.
