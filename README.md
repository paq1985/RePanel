# RePanel

[Passaggio di sviluppo ad Antigravity · stato, build e collaudo](HANDOFF-ANTIGRAVITY.md)
**Windows · Apri RePanel.cmd → Avvisi IA → Attiva / AI alerts → Turn on**


[Guida attività IA, musica e meteo / AI, music and weather guide](GUIDA-IA.txt)

**Windows · Wi-Fi casa / Home Wi-Fi + Bluetooth PAN**

Estrai in una cartella nuova e avvia `AVVIA-WIFI.cmd` con SDK .NET 11. [Guida in italiano](GUIDA-WIFI.txt).

Extract to a fresh folder and run `AVVIA-WIFI.cmd` with .NET 11 SDK. [English setup guide](SETUP-EN.txt).

**Mac Companion preview** · [Guida in italiano, limiti](mac/README.md)

Turn a spare phone or tablet into a second screen for macOS, Linux or Windows. Follow CPU, memory, disk usage and notifications from a browser. Switch between eight themes. The dashboard works offline with optional online weather.

**Studio 1.0.0-rc.2 · experimental**

[Standalone demo / Demo locale](RePanel-Demo.html)

Save the HTML file and open it in a browser. The demo simulates notifications and PC metrics. Tap **+ Avviso** to test a notification. Use **EN** for English. Open **Studio** for the bedside clock, simulated weather, animated companion, stopwatch, timer, per-app alert tones and PC music controls. The Windows host requires a separate build. The Windows package includes a desktop launcher, a self-contained x64 host and the optional notification listener as source.

<img src="docs/Studio.png" width="320" alt="RePanel Studio on a phone, showing the clock, timer, dragon and PC metrics">

### Local mode / Modalità locale

Open the PC's local HTTPS address on the same network or hotspot and enter the 8-digit PIN. The device must trust the PC certificate. Lite (/lite.html) shows metrics and eight alerts with arrow-key navigation. Optional weather uses Open-Meteo through the PC. Choose approximate location or a city. Pairing stays local.

Apri sul dispositivo l’indirizzo HTTPS del PC sulla stessa rete o hotspot e inserisci il PIN di 8 cifre. Serve un certificato attendibile sul dispositivo. Lite (/lite.html) mostra le metriche e gli ultimi otto avvisi e supporta le frecce. Il meteo facoltativo si aggiorna tramite Open-Meteo dal PC usando la posizione approssimata o la città scelta. Nessun servizio esterno per il collegamento. Il sistema operativo e le app aperte possono usare Internet autonomamente.

## macOS and Linux · avvio rapido

[Download RC 2](https://github.com/paq1985/RePanel/releases/tag/v1.0.0-rc.2). Choose osx-arm64 for Apple Silicon, osx-x64 for Intel Macs, linux-x64 for Intel or AMD, linux-arm64 for ARM64. Linux packages target glibc systems with the native .NET dependencies, including ICU and OpenSSL. The .NET runtime is bundled. Builds are unsigned and not notarized. Respect OS warnings and device policies.

Estrai il file .tar.gz. Nel Terminale, dalla cartella estratta, avvia ./Start-RePanel.command e apri http://127.0.0.1:8765 sul computer. Inserisci il PIN monouso. Lascia il terminale aperto, usa Ctrl+C per arrestare il servizio. Per il telefono configura prima HTTPS come descritto sotto e riavvia con ./Start-RePanel.command --lan. Non inviare il PIN o la chiave degli avvisi a terzi.

Metrics use /proc on Linux and Mach counters on macOS. Mac RAM usage estimates total minus free and inactive pages. Disk usage is for the root filesystem. High CPU and memory alerts work locally. For custom alerts, run python3 notify.py "Test" "Hello" in another terminal and enter the local notification key at the prompt. Python 3 is only needed for this optional helper. Desktop notification mirroring, remote actions, system idle detection and the GUI launcher are Windows-only. Bluetooth PAN has not been validated on Unix. To build on the target Mac or Linux machine, run sh scripts/build-unix.sh with the .NET 11 SDK.

## Windows quick start

On an authorized computer, extract the portable release and open RePanel.exe. The launcher uses .NET Framework 4.8. The server runtime is bundled. Start locally with Apri sul PC and enter the one-time PIN within five minutes. Sessions expire after 24 hours. Stop the host to revoke all sessions. The default configuration is read-only and loopback only. These binaries are unsigned. Respect OS warnings and workplace policy.

## Prova in italiano

Per provare il pannello sul telefono basta aprire RePanel-Demo.html in un browser con JavaScript. Nessun accesso al PC o alle notifiche reali. Tocca + Avviso, apri il banner e prova i filtri. I dati sono simulati.

Per un PC autorizzato estrai lo ZIP Windows. Avvia RePanel.exe, scegli Solo questo PC, premi Avvia e poi Apri sul PC. Inserisci il PIN monouso. Riduci a icona per lasciare acceso il server. Chiudendo la finestra scadono tutte le associazioni. Se SmartScreen blocca l’avvio su un PC gestito, rivolgiti all’IT. Nessun metodo di avvio sostituisce il permesso aziendale.

## HTTPS and pairing / Collegamento da telefono

External access requires an HTTPS certificate trusted by the phone for the private IP. RePanel automatically checks the current user’s personal certificate store for server certificates with matching IP addresses and locally verifiable trust. A preconfigured REPANEL_PFX and REPANEL_PFX_PASSWORD take precedence. No certificate is installed on either device. Stop if your browser shows a certificate warning.

Il telefono apre il pannello nel browser. RePanel cerca nel deposito personale dell’utente sul PC un certificato server valido per l’IP privato, verificabile localmente. Se già configurati, REPANEL_PFX e REPANEL_PFX_PASSWORD hanno la precedenza. Anche il telefono deve riconoscere il certificato. In caso di avviso interrompi il collegamento. Sul PC aziendale usa solo dispositivi e reti approvati dall’IT.

## Scope

- [Bluetooth PAN](BLUETOOTH.md) and [Windows notification listener](NOTIFICHE.md) are experimental. The listener is optional, requires an authorized development setup and explicit Windows permission. Previews are off by default. All paired clients see the same feed. Only the last 30 entries are kept in memory.
- Keep the dashboard visible. No background push. Dismissing an item only changes the current page.
- Commands are disabled by default. On a personally controlled machine, the server option --controls enables predefined commands for every paired client. No per-user permissions.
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

Open Studio to choose Work, Gaming, Media, Development or Relax. Edit shows drag handles, move buttons and a full-width toggle. Each profile saves the widget order and width in browser storage when available. Swipe horizontally outside cards and controls to change pages. Hold the lock overlay for 1.1 seconds to unlock. The brightness control dims the page only. Wake lock, output selection and audio playback depend on browser support and permissions.

In Notifications swipe a card left to hide it, hold it to pin it, or use the buttons. Priority apps sort first after pinned cards. Do not disturb suppresses new banners and sounds while keeping the feed. A pin cannot extend the server's 30-item history. Read and pinned states reset on reload. Built-in sound preferences persist when browser storage is available. Local audio stays on the client. Embedded cover support is limited to common MP3 ID3 APIC frames. The output picker controls the local player. On Windows, the output button opens Sound settings for manual selection.

## Prova rapida

Apri RePanel-Demo.html e scegli Studio. Tocca Modifica per riordinare i widget con la maniglia o le frecce e cambiare larghezza con ↔. Il calendario è un selettore di data locale. Il timer offre intervalli di lavoro e pausa selezionabili. Tocca il drago o genera un avviso. I temi animati sono visibili nella testata Notifiche. Tocca l’acquario per spostare i pesci. Il telecomando musicale invia i tasti multimediali al PC. I suoni personalizzati degli avvisi restano locali.

Le azioni Windows sono opzionali e sperimentali. Con --controls tutti i dispositivi associati possono inviare comandi multimediali, aprire impostazioni audio, Teams e Outlook tramite protocolli fissi, Calcolatrice ed Esplora file. L’apertura dipende dalle app registrate e non apre il singolo messaggio. Il tempo di inattività misura l’ultimo input della sessione Windows. Nessuna registrazione dei tasti. Il pet reagisce alla CPU alta e agli avvisi, e dorme dopo tre minuti senza input. Nella demo i valori del PC sono simulati. Prima di usare dati reali verifica in locale gli avvisi, il collegamento HTTPS e i permessi di Windows.

## Wireless preview · Anteprima wireless

Open the local PC page over loopback before pairing. In LAN or Bluetooth PAN mode the pairing page shows one offline QR per eligible HTTPS address. Scan the matching address and enter the one-time PIN separately. The certificate requirements above still apply.

On a trusted personal PC, opt in with `--controls` for multimedia keys. macOS uses Music and system volume through osascript. Linux looks for playerctl and pactl in /usr/bin. Automation permissions, compatible players and an active desktop session may be required. On Windows only, adding `--desktop-actions` also grants **every paired client** access to list visible applications and request window closure, locking, sleep or shutdown. Confirmation is in the client UI. A custom client can skip that prompt. Keep these options off on shared or managed machines. Save open documents first.

Studio stores appointments locally in browser storage, separately from any PC calendar. A background image lasts for the current page session. Network rates aggregate active interfaces and can include virtual adapters. Temperature and GPU readings currently require compatible Linux hwmon and DRM drivers. Missing values appear as a dash.

On the computer, use Python 3 and `python scripts/task.py Codex "Demo" -- python --version` from the source directory to test task notifications. Enter the local notification key shown by the host. Replace the sample command with the actual local executable and arguments. Supported labels are Codex, Claude and AgenteV6. Only commands launched through this wrapper report status. Use a non-sensitive label. The dashboard derives status from the latest 30 notifications. An interrupted wrapper may leave a stale running state.

### Italiano

Apri la pagina locale sul PC prima di associarlo. In modalità LAN o Bluetooth PAN, scansiona il QR dell’indirizzo HTTPS corretto, poi inserisci il PIN monouso. Il QR viene generato sul PC e non contiene il PIN. Rimane necessario il certificato attendibile.

Sul PC personale, `--controls` abilita i comandi multimediali. macOS usa Musica e il volume di sistema, Linux cerca playerctl e pactl in /usr/bin. Su Windows aggiungere anche `--desktop-actions` permette **a tutti i dispositivi associati** di vedere le app con finestra e richiedere chiusura, blocco, sospensione o spegnimento. Il pannello chiede conferma, ma un client diverso può ometterla. Salva il lavoro e mantieni disattivate queste opzioni sui PC aziendali o condivisi.

In Studio scegli Sviluppo o Relax. L’agenda è salvata nel browser, separata dai calendari del PC. Lo sfondo dura per la sessione della pagina. Il traffico somma le interfacce attive, anche virtuali. Temperatura CPU e carico GPU richiedono driver Linux compatibili. Il trattino indica un dato assente.

Per provare gli avvisi IA usa Python 3 sul PC dalla cartella dei sorgenti. Esegui `python scripts/task.py Codex "Prova" -- python --version` e inserisci la chiave locale mostrata dal server. Sostituisci il comando dopo i due trattini con quello desiderato. Codex, Claude e AgenteV6 sono etichette selezionabili. Solo i lavori avviati con questo script inviano lo stato. Scegli un titolo privo di dati riservati. Lo stato dipende dagli ultimi 30 avvisi e può restare in corso se interrompi lo script.

## App · Applicazioni

Windows — A server fermo, premi **Scegli app…** nel launcher e seleziona i collegamenti del menu Start o i file .exe desiderati. Usa Ctrl per selezionarne diversi. Verifica le destinazioni dei collegamenti e attiva **Avvio app dai dispositivi associati** prima di premere **Avvia**. Sul telefono apri **App**, cerca il programma e toccalo per avviarlo sul PC. Per revocare l’accesso ferma il server, deseleziona la casella e riavvia. Tutti i dispositivi associati possono aprire i programmi scelti. Abilita solo programmi e collegamenti fidati.

Da terminale usa l’opzione separata `--apps`. Il server legge all’avvio fino a 100 percorsi assoluti locali, uno per riga in `RePanel/applications.txt` nella cartella dati dell’utente. Windows usa %LOCALAPPDATA% (file .exe o .lnk), Linux usa $XDG_DATA_HOME o ~/.local/share (eseguibili), macOS usa ~/Library/Application Support (cartelle .app). La demo simula l’avvio.

Windows — Before starting the server, use **Scegli app…** to select trusted Start menu shortcuts or executables. Enable **Avvio app dai dispositivi associati**, start the server, then open **Apps** on the phone. All paired devices can launch approved apps. Stop the server to change permissions. For command-line use, pass `--apps` and place up to 100 absolute paths, one per line, in RePanel/applications.txt under the user’s LocalApplicationData folder. Use Windows .exe or .lnk files, Linux executables or macOS .app bundles. Restart to reload. The demo only simulates launches.


## Guided wireless setup / Collegamento guidato

Windows — Choose Wi-Fi or an already connected Bluetooth PAN before pressing Avvia. RePanel selects an eligible certificate automatically. The phone needs only its camera and browser. Scan the private QR opened by the Windows launcher and tap the link within 90 seconds. Anyone with this QR can pair. Keep it private. A new QR or PIN invalidates the previous one. The manual PIN remains an alternative for five minutes. For multiple addresses, choose another address in the launcher and press Collega dispositivo. Disconnetti tutti revokes every session. Restarting the host also clears sessions.

Windows — Prima di premere Avvia scegli Wi-Fi o una rete Bluetooth PAN già collegata. Il programma seleziona il certificato automaticamente, se disponibile. Sul telefono bastano fotocamera e browser. Inquadra il QR privato aperto dal launcher Windows e apri il link entro 90 secondi. Chiunque abbia il QR può associarsi. Non condividerlo. Un nuovo QR o PIN invalida quello precedente. Il PIN manuale resta disponibile come alternativa per cinque minuti. Se ci sono più reti, cambia indirizzo nel launcher e premi Collega dispositivo. Disconnetti tutti revoca tutte le sessioni. Per una prova senza certificato scegli Solo questo PC.
