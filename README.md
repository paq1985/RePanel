# RePanel

**Mac Companion preview** · [Guida in italiano, configurazione Microsoft 365 e limiti](mac/README.md)

Turn a spare phone or tablet into a second screen for macOS, Linux or Windows. Follow CPU, memory, disk usage and notifications from a browser. Switch between eight themes. The dashboard works offline with optional online weather.

**Studio 1.0.0-rc.2 · experimental**

[Download the standalone demo](https://raw.githubusercontent.com/paq1985/RePanel/release/1.0.0-rc.2/RePanel-Demo.html) · [HTML source](RePanel-Demo.html)

Save the HTML file and open it in a browser. The demo simulates notifications and PC metrics. Tap **+ Avviso** to test a notification. Use **EN** for English. Open **Studio** for the bedside clock, six-hour forecast, animated companion, focus timer, per-app alert tones and local music. The Windows host requires a separate build. The Windows package includes a desktop launcher, a self-contained x64 host and the optional notification listener as source.

<img src="docs/Studio.png" width="320" alt="RePanel Studio on a phone, showing the clock, timer, dragon and PC metrics">

### Weather and privacy

Weather is off by default. Tapping **Attiva meteo** requests the forecast for Salerno. City search sends your query to geocoding-api.open-meteo.com. Forecast requests send city coordinates to api.open-meteo.com. No GPS permission is needed. The browser stores your selection and the last forecast locally. While Studio is visible, it checks for updates every 30 minutes. Use **Disattiva** to remove the saved forecast and stop updates. Network restrictions may prevent weather updates. Weather data by [Open-Meteo](https://open-meteo.com/). Icons by [Lucide](https://lucide.dev/) with license included in studio.css.

## macOS and Linux · avvio rapido

[Download RC 2](https://github.com/paq1985/RePanel/releases/tag/v1.0.0-rc.2). Choose osx-arm64 for Apple Silicon, osx-x64 for Intel Macs, linux-x64 for Intel or AMD, linux-arm64 for ARM64. Linux packages target glibc systems with the native .NET dependencies, including ICU and OpenSSL. The .NET runtime is bundled. Builds are unsigned and not notarized. Respect OS warnings and device policies.

Estrai il file .tar.gz. Nel Terminale, dalla cartella estratta, avvia ./Start-RePanel.command e apri http://127.0.0.1:8765 sul computer. Inserisci il PIN monouso. Lascia il terminale aperto, usa Ctrl+C per arrestare il servizio. Per il telefono configura prima HTTPS come descritto sotto e riavvia con ./Start-RePanel.command --lan. Non inviare il PIN o la chiave degli avvisi a terzi.

Metrics use /proc on Linux and Mach counters on macOS. Mac RAM usage estimates total minus free and inactive pages. Disk usage is for the root filesystem. High CPU and memory alerts work locally. For custom alerts, run python3 notify.py "Test" "Hello" in another terminal and enter the local notification key at the prompt. Python 3 is only needed for this optional helper. Desktop notification mirroring, remote actions, system idle detection and the GUI launcher are Windows-only. Bluetooth PAN has not been validated on Unix. To build on the target Mac or Linux machine, run sh scripts/build-unix.sh with the .NET 11 SDK.

## Windows quick start

On an authorized computer, extract the portable release and open RePanel.exe. The launcher uses .NET Framework 4.8. The server runtime is bundled. Start locally with Apri sul PC and enter the one-time PIN within five minutes. Sessions expire after 24 hours. Stop the host to revoke all sessions. The default configuration is read-only and loopback only. These binaries are unsigned. Respect OS warnings and workplace policy.

## Prova in italiano

Per provare il pannello sul telefono basta aprire RePanel-Demo.html in un browser con JavaScript. Nessun accesso al PC o alle notifiche reali. Tocca + Avviso, apri il banner e prova i filtri. I dati sono simulati.

Per un PC autorizzato estrai lo ZIP Windows. Avvia RePanel.exe e premi Apri sul PC. Inserisci il PIN monouso. Riduci a icona per lasciare acceso il server. Chiudendo la finestra scadono tutte le associazioni. Se SmartScreen blocca l’avvio su un PC gestito, rivolgiti all’IT. Nessun metodo di avvio sostituisce il permesso aziendale.

## HTTPS and pairing / Collegamento da telefono

External access requires an existing trusted PFX certificate whose SAN includes the private IP used by the phone. Configure REPANEL_PFX with its absolute path and REPANEL_PFX_PASSWORD with its password in the server process environment. Never commit secrets, copy the PFX to the phone or bypass certificate warnings. Restart the launcher, stop local mode and select Wi-Fi or Bluetooth PAN. Open the displayed HTTPS address on the phone and pair. LAN mode listens on every active private IPv4 address including VPNs. Only use trusted networks. Local notification delivery uses loopback HTTP on port 8765. No public port forwarding.

Per la rete serve un certificato PFX attendibile per l’IP privato del PC, con percorso in REPANEL_PFX e password in REPANEL_PFX_PASSWORD. In azienda usa solo certificati, dispositivi e connessioni approvati dall’IT. Se il certificato manca il server rifiuta l’avvio in rete. Il PIN non sostituisce il certificato. Ferma il server locale, seleziona la rete e premi Avvia. La modalità LAN include eventuali VPN.

## Scope

- [Bluetooth PAN](BLUETOOTH.md) and [Windows notification listener](NOTIFICHE.md) are experimental. The listener is optional, requires an authorized development setup and explicit Windows permission. Previews are off by default. All paired clients see the same feed. Only the last 30 entries are kept in memory.
- Keep the dashboard visible. No background push. Dismissing an item only changes the current page.
- Commands are disabled by default. On a personally controlled Windows machine only, the server option --controls enables the predefined commands for every paired client. No per-user permissions.
- Windows GUI, native toast delivery, hardware metrics and a physical PAN link still require Windows validation. No enterprise certification or code signing.

## Build and test

Use .NET 11 SDK, Python 3.12 and Node.js. From the repository root run

    dotnet publish src/RePanel.Host -c Release -p:UseAppHost=false -o app
    python scripts/demo.py
    python -m pip install playwright websockets
    python -m playwright install chromium
    python tests/demo.py
    python tests/api.py
    python tests/launcher.py
    python tests/smoke.py

Set TEST_SIGNALR=1 to test the WebSocket handshake. Run tests/no_pan.py only without an active PAN. Run Build-Windows.cmd on Windows in a clean checkout, then python tests/portable.py. The launcher starts app/RePanel.exe. Keep the whole portable directory together.

MIT. See LICENSE. Report security issues privately using GitHub security advisories if enabled. Never include a PIN, notification key, certificate or real notification content in a report.

## Studio • release candidate

Open Studio to choose Work, Gaming or Media. Edit shows drag handles, move buttons and a full-width toggle. Each profile saves the widget order and width in browser storage when available. Swipe horizontally outside cards and controls to change pages. Hold the lock overlay for 1.1 seconds to unlock. The brightness control dims the page only. Wake lock, output selection and audio playback depend on browser support and permissions.

In Notifications swipe a card left to hide it, hold it to pin it, or use the buttons. Priority apps sort first after pinned cards. Do not disturb suppresses new banners and sounds while keeping the feed. A pin cannot extend the server's 30-item history. Read and pinned states reset on reload. Built-in sound preferences persist when browser storage is available. Local audio stays on the client. Embedded cover support is limited to common MP3 ID3 APIC frames. The output picker controls the local player. On Windows, the output button opens Sound settings for manual selection.

## Prova rapida

Apri RePanel-Demo.html e scegli Studio. Tocca Modifica per riordinare i widget con la maniglia o le frecce e cambiare larghezza con ↔. Il calendario è un selettore di data locale. Il timer offre intervalli di lavoro e pausa selezionabili. Tocca il drago o genera un avviso. I temi animati sono visibili nella testata Notifiche. Tocca l’acquario per spostare i pesci. I file audio scelti restano sul dispositivo e vanno riselezionati se ricarichi la pagina.

Le azioni Windows sono opzionali e sperimentali. Con --controls tutti i dispositivi associati possono inviare comandi multimediali, aprire impostazioni audio, Teams e Outlook tramite protocolli fissi, Calcolatrice ed Esplora file. L’apertura dipende dalle app registrate e non apre il singolo messaggio. Il tempo di inattività misura l’ultimo input della sessione Windows. Nessuna registrazione dei tasti. Il pet reagisce alla CPU alta e agli avvisi, e dorme dopo tre minuti senza input. Nella demo i valori del PC sono simulati. Prima di usare dati reali verifica in locale gli avvisi, il collegamento HTTPS e i permessi di Windows.
