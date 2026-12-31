# RePanel · Real-time system monitoring on any mobile device

Turn any mobile device with a compatible browser into a **real-time monitoring dashboard** for Windows, macOS or Linux. Use a smartphone, tablet or another mobile device to track CPU usage, RAM and disk space, or keep notifications visible while you work. RePanel runs on your computer without a cloud account.

**[Download RePanel 1.0 RC 2](https://github.com/paq1985/RePanel/releases/tag/v1.0.0-rc.2)** · [Try online](https://paq1985.github.io/RePanel/?lang=en) · [Download the HTML demo](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-Demo.html) · [RC 2 source code](https://github.com/paq1985/RePanel/tree/v1.0.0-rc.2) · [Guida in italiano](#guida-in-italiano)

## Guides · Guide

| Feature | English | Italiano |
| --- | --- | --- |
| Mac Companion | [Setup and privacy](docs/mac-companion.en.md) | [Avvio e privacy](https://github.com/paq1985/RePanel/blob/mac-companion-v0.1.0/mac/README.md) |
| Microsoft 365 | [Teams and Outlook on Mac](docs/mac-companion.en.md#microsoft-365-setup) | [Configurazione Microsoft 365](https://github.com/paq1985/RePanel/blob/mac-companion-v0.1.0/mac/README.md#microsoft-365-per-organizzazioni) |
| Bluetooth PAN | [Connect without Wi-Fi](docs/bluetooth.en.md) | [Connessione senza Wi-Fi](https://github.com/paq1985/RePanel/blob/v1.0.0-rc.2/BLUETOOTH.md) |
| Windows notifications | [Desktop listener](docs/windows-notifications.en.md) | [Notifiche Windows](https://github.com/paq1985/RePanel/blob/v1.0.0-rc.2/NOTIFICHE.md) |

<img align="right" width="215" src="https://raw.githubusercontent.com/paq1985/RePanel/v1.0.0-rc.2/docs/Studio.png" alt="RePanel Studio on a phone with CPU and RAM meters, a Pomodoro timer, weather and an animated dragon">

## What can I do with RePanel on my mobile device?

- **Build a desk display.** Watch live system metrics and get alerts when CPU or memory usage stays high.
- **Keep an eye on notifications.** Filter alerts by app, pin important messages and assign different sounds. The optional Windows notification listener can forward supported desktop alerts with permission.
- **Set up a focus timer.** Arrange the clock, Pomodoro timer and music player in Studio. Choose from eight themes, including Fantasy and Space.
- **Use bedside mode.** Dim the display and check the next six hours of weather. Optional forecasts use Open-Meteo.

The dashboard is a dedicated second screen for system information. It does not mirror your desktop or extend your operating system’s display.

<br clear="right">

## Mac Companion · separate preview for macOS 14+

[Download the menu bar app for Apple Silicon or Intel](https://github.com/paq1985/RePanel/releases/tag/mac-companion-v0.1.0) · [English setup guide](docs/mac-companion.en.md) · [Guida in italiano](https://github.com/paq1985/RePanel/blob/mac-companion-v0.1.0/mac/README.md)

The companion includes its own RePanel server. Stop any running instance before opening it. Get calendar reminders, MacBook battery alerts and optional Microsoft 365 alerts for new Outlook mail and Teams chats. The app polls Microsoft Graph once a minute with an approved Entra public client ID and delegated permissions. It forwards generic alerts to all paired dashboards without message text. It does not read the macOS Notification Center. The preview has an ad hoc signature and is not notarized.

## Download and setup

**Release candidate 1.0 RC 2** is the cross-platform preview. The files on `main` still contain the earlier Windows 0.7 RC 1 implementation. For the features above, use the downloads below or [build from the RC 2 tag](https://github.com/paq1985/RePanel/tree/v1.0.0-rc.2#build-and-test).

| Computer | Download | Start after extracting |
| --- | --- | --- |
| Windows | [x64 ZIP](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-1.0.0-rc.2-win-x64.zip) | Open `RePanel.exe` |
| macOS | [Apple Silicon](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-1.0.0-rc.2-osx-arm64.tar.gz) · [Intel](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-1.0.0-rc.2-osx-x64.tar.gz) | Run `./Start-RePanel.command` in Terminal |
| Linux | [x64](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-1.0.0-rc.2-linux-x64.tar.gz) · [ARM64](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-1.0.0-rc.2-linux-arm64.tar.gz) | Run `./Start-RePanel.command` in a terminal |

[SHA-256 checksums](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/SHA256SUMS.txt) · [Build and test results](https://github.com/paq1985/RePanel/actions/runs/52972727385) · [MIT license](LICENSE)

Start locally at `http://127.0.0.1:8765` on the host computer. To connect a mobile device, configure [trusted HTTPS and pairing](https://github.com/paq1985/RePanel/tree/v1.0.0-rc.2#https-and-pairing--collegamento-da-telefono) and enter the one-time PIN in the mobile browser. The preview builds are unsigned. The macOS packages are not notarized. Respect device policies and security warnings.

**Will I see Teams and Outlook alerts?** On Windows, the [experimental listener](docs/windows-notifications.en.md) requires a developer setup and explicit permission. Only alerts exposed by Windows can appear. The standard macOS and Linux builds support system usage alerts and messages submitted through the local API. For Microsoft 365 on Mac, see the [separate Companion preview](https://github.com/paq1985/RePanel/releases/tag/mac-companion-v0.1.0). Keep the dashboard open to see banners.

## Guida in italiano

Puoi monitorare il tuo computer Windows, macOS o Linux da **qualsiasi dispositivo mobile con un browser compatibile**, inclusi smartphone e tablet. Apri la [demo online](https://paq1985.github.io/RePanel/?lang=it) oppure scarica la [demo interattiva](https://github.com/paq1985/RePanel/releases/download/v1.0.0-rc.2/RePanel-Demo.html), aprila nel browser e tocca **+ Avviso** per provare le notifiche simulate. In **Studio** trovi il timer, l’orologio e il meteo facoltativo.

Per vedere i dati reali, avvia sul computer la versione adatta dalla tabella. Per collegare il dispositivo mobile serve un certificato HTTPS attendibile per l’indirizzo del computer. Segui la [guida alla connessione](https://github.com/paq1985/RePanel/tree/v1.0.0-rc.2#https-and-pairing--collegamento-da-telefono). Il PIN è monouso. Per gli avvisi del Centro notifiche di Windows serve il componente sperimentale dedicato.

**Su macOS 14 o successivo** puoi usare [Mac Companion](https://github.com/paq1985/RePanel/releases/tag/mac-companion-v0.1.0) al posto del pacchetto standard. Include il server e si avvia dalla barra dei menu. Calendario e batteria funzionano senza Microsoft. Gli avvisi generici di Outlook e delle chat Teams richiedono un account aziendale o scolastico e la [configurazione di Microsoft Entra](https://github.com/paq1985/RePanel/blob/mac-companion-v0.1.0/mac/README.md).

## Developer notes for main · Windows 0.7 RC 1

<details>
<summary>Setup, security and build instructions for the older Windows branch</summary>

## Quick start

On an authorized computer, extract the portable release and open RePanel.exe. The launcher uses .NET Framework 4.8. The server runtime is bundled. Start locally with Apri sul PC and enter the one-time PIN within five minutes. Sessions expire after 24 hours. Stop the host to revoke all sessions. The default configuration is read-only and loopback only. These binaries are unsigned. Respect OS warnings and workplace policy.

## Prova in italiano

Per provare il pannello sul dispositivo mobile basta aprire RePanel-Demo.html in un browser con JavaScript. Nessun accesso al PC o alle notifiche reali. Tocca + Avviso, apri il banner e prova i filtri. I dati sono simulati.

Per un PC autorizzato estrai lo ZIP Windows. Avvia RePanel.exe e premi Apri sul PC. Inserisci il PIN monouso. Riduci a icona per lasciare acceso il server. Chiudendo la finestra scadono tutte le associazioni. Se SmartScreen blocca l’avvio su un PC gestito, rivolgiti all’IT. Nessun metodo di avvio sostituisce il permesso aziendale.

## HTTPS and pairing / Collegamento da dispositivo mobile

External access requires an existing trusted PFX certificate whose SAN includes the private IP used by the mobile device. Configure REPANEL_PFX with its absolute path and REPANEL_PFX_PASSWORD with its password in the server process environment. Never commit secrets, copy the PFX to the mobile device or bypass certificate warnings. Restart the launcher, stop local mode and select Wi-Fi or Bluetooth PAN. Open the displayed HTTPS address on the phone and pair. LAN mode listens on every active private IPv4 address including VPNs. Only use trusted networks. Local notification delivery uses loopback HTTP on port 8765. No public port forwarding.

Per la rete serve un certificato PFX attendibile per l’IP privato del PC, con percorso in REPANEL_PFX e password in REPANEL_PFX_PASSWORD. In azienda usa solo certificati, dispositivi e connessioni approvati dall’IT. Se il certificato manca il server rifiuta l’avvio in rete. Il PIN non sostituisce il certificato. Ferma il server locale, seleziona la rete e premi Avvia. La modalità LAN include eventuali VPN.

## Scope

- [Bluetooth PAN](BLUETOOTH.md) and [Windows notification listener](NOTIFICHE.md) are experimental. The listener is optional, requires an authorized development setup and explicit Windows permission. Previews are off by default. All paired clients see the same feed. Only the last 30 entries are kept in memory.
- Keep the dashboard visible. No background push. Dismissing an item only changes the current page.
- Commands are disabled by default. On a personally controlled Windows machine only, the server option --controls enables the six predefined commands for every paired client. No per-user permissions.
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

Set TEST_SIGNALR=1 to test the WebSocket handshake. Run tests/no_pan.py only without an active PAN. Build-Windows.cmd creates a console distribution. The GitHub workflow builds the launcher separately. The desktop launcher expects runtime/dotnet.exe in the portable ZIP.

MIT. See LICENSE. Report security issues privately using GitHub security advisories if enabled. Never include a PIN, notification key, certificate or real notification content in a report.

</details>
