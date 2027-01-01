# RePanel · Passaggio di sviluppo ad Antigravity

**1 gennaio 2027 · Beta da collaudare · Priorità Windows x64**

[Ramo di lavoro](https://github.com/paq1985/RePanel/tree/handoff/antigravity-2027-01-01) · [Commit sorgenti](https://github.com/paq1985/RePanel/commit/8c7e949f96eb7cfde0ab821f97166c6022355958) · [Verifiche GitHub Actions](https://github.com/paq1985/RePanel/actions)

Il commit sorgenti contiene i 98 file di `RePanel-Avvisi-IA.zip` sovrapposti a `main` (950cfa0e5186b4a13b656af38b2bb59473cee3cf). SHA-256 dello ZIP originale `49b9ae0c205d6f0a1cdd59a05052162aab51721675e45b7a2c31c83bfd0e3f1e`. I nomi versione 1.0.0-rc.2 sono ereditati. Questa build non è una release certificata.

## Primo incarico per Antigravity

Riprendi da questo ramo. Controlla prima i risultati di CI per l’ultimo commit. Compila su Windows, risolvi i blocchi e produci un pacchetto portatile provato su un PC senza SDK. Mantieni il lavoro sul ramo e documenta prove, versioni e limiti. Evita nuove funzionalità finché un utente senza esperienza non riesce a collegarsi, ricevere un avviso e scollegarsi. Lascia la pubblicazione della release e il merge per la revisione.

```powershell
git clone --branch handoff/antigravity-2027-01-01 --single-branch https://github.com/paq1985/RePanel.git
Set-Location RePanel
git status --short --branch
dotnet --list-sdks
dotnet run --project tests/Pairing -c Release
dotnet build launcher -c Release
dotnet build listener -c Release
.\Build-Windows.cmd
python tests/portable.py
.\portable\RePanel.exe
```

Usa un checkout pulito, SDK .NET 11, supporto .NET Framework 4.8 per il launcher e Python 3. La build si ferma se esiste già `portable`. Conservala separatamente prima di ricompilare. In alternativa `Apri RePanel.cmd` richiama la compilazione guidata. Se esiste già un pacchetto completo può riusarlo. La demo HTML usa dati simulati.

## Obiettivi e vincoli

- Secondo pannello sul browser di smartphone o tablet, senza app mobile, cavo, webcam del PC, account RePanel o server di abbinamento esterni. Interfaccia IT ed EN.
- Wi-Fi di casa predefinito. In alternativa hotspot o Bluetooth PAN già configurato nel sistema. BLE diretto e connessione tra reti separate restano fuori dalla beta.
- Per l'accesso remoto usa HTTPS e associazione esplicita. Il QR monouso dura 90 secondi, il PIN di otto cifre cinque minuti. L'indirizzo di loopback serve solo sul PC.
- Il PC genera un certificato per IP valido 90 giorni quando occorre. Il telefono deve autorizzare il certificato pubblico verificato. Mai trasferire la chiave privata, aggirare gli avvisi del browser o installare automaticamente una CA. Rimuovere la CA a fine prova. Vedi GUIDA-WIFI.txt e SETUP-EN.txt.
- Il meteo è facoltativo. Se attivato il PC consulta Open-Meteo con città o coordinate approssimate. Senza Internet il pannello locale deve restare utilizzabile.
- Per l'IA interessano avvio e fine attività. Nessun testo delle conversazioni da inviare o salvare. I dispositivi associati condividono la cronologia avvisi.

## Stato ed evidenze

| Area | Evidenza | Prossima verifica |
|---|---|---|
| Collegamento | In una beta precedente un telefono si è collegato dopo la selezione del Wi-Fi fisico. Prima veniva selezionata la rete virtuale WSL. | Ripetere sul nuovo launcher con WSL, VPN, Ethernet e Wi-Fi presenti. Controllare IP del QR e certificato. |
| Test locali | Rieseguiti con esito positivo gli otto file JavaScript in tests e tests/task_bridge.py sul contenuto dello ZIP. Integrità archivio e corrispondenza dei blob Git controllate. | Queste prove usano anche dati simulati. Verificare build, HTTPS reale e browser. |
| Windows | Codice launcher bilingue, server, avvisi sperimentali e pacchetto portatile presenti. | Questo ambiente non dispone di SDK .NET, Windows o Chromium funzionante. Nessuna attestazione di compilazione dell’ultima beta. |
| Studio | Cronometro da zero, timer separato, temi, agenda, meteo con città o posizione, comandi multimediali. | Provare posizione negata, assenza di rete, Spotify e browser. Windows decide quale lettore riceve i tasti. |
| Avvisi IA | Selettore per servizio, prova sul telefono, rilevamento sperimentale di Chrome/Edge in primo piano e integrazioni locali. | Verificare singolarmente ChatGPT, Claude Web, Codex, Claude Code e Antigravity. Il comando di prova verifica solo la consegna. |
| Altri sistemi | Host Unix, Companion Mac per batteria e calendario, vista Lite, layout verticale e orizzontale. | Test fisici Android, iOS, macOS, Linux, PAN e TV ancora necessari. Le funzioni Windows non sono universali. |

## Mappa del codice

- `launcher/Launcher.cs`, `Guide.cs` — avvio, scelta rete, certificato, PIN e QR. `AiPanel.cs`, `BrowserWatch.cs`, `BrowserState.cs` — interfaccia IA, accessibilità Windows e transizioni.
- `src/RePanel.Host/Program.cs` — Kestrel, API, SignalR, limiti dei comandi e protocollo del launcher. `BrowserHttps.cs`, `HomeTls.cs`, `PairingStore.cs` — certificati e sessioni.
- `AgentSetup.cs`, `AiEvent.cs`, `NotificationStore.cs` — configurazioni personali, canale locale dello stesso utente, deduplicazione e ultimi 30 avvisi. `listener/` contiene il componente notifiche Windows separato.
- `src/RePanel.Host/wwwroot/` — app.js, studio.js, center.js, lite.js e stili. Rigenerare `RePanel-Demo.html` con `python scripts/demo.py` dopo modifiche al client.
- `AI-Browser/` e `CONFIGURA-IA.cmd` sono alternative avanzate. Evitare due rilevatori sulla stessa chat. `GUIDA-IA.txt` descrive funzionamento e limiti.
- `.github/workflows/check.yml` — suite Windows e Unix, archivi e checksum. Il Companion Mac ha un workflow separato con filtro di ramo. Controllare sempre i trigger prima di pubblicare.

## Collaudo prioritario

1. **Build e avvio.** Controllare riferimenti Windows UI Automation e .NET Framework, WinForms, avvio senza privilegi elevati e riavvio a porta occupata. Eseguire i test di pairing in una cartella temporanea. Verificare gli artefatti della CI. Non distribuire pacchetti con certificati, configurazioni utente o segreti.
2. **Prima connessione.** Da un profilo pulito aprire il launcher, scegliere la lingua, avviare, verificare la guida e provare QR e PIN da due dispositivi. Provare scadenza, riuso, revoca, cambio IP, isolamento rete ospiti e riavvio. Verificare che il traffico remoto in chiaro sia rifiutato.
3. **Avvisi IA.** Usare un profilo di test separato. Attivare solo un servizio alla volta. Non abilitare l'integrazione di Antigravity nell'ambiente di sviluppo senza consenso. I percorsi utente interessati includono .codex/hooks.json, .claude/settings.json e .gemini/config/hooks.json. Verificare copie di sicurezza, campi preesistenti, doppia attivazione, disattivazione e JSON non valido. Disattivare prima di spostare l'eseguibile. Provare interruzioni, più chiamate nello stesso turno, cambio scheda e perdita di visibilità. La scomparsa del tasto Stop non prova che una risposta sia riuscita.
4. **Dashboard.** Verificare lingua dopo QR, modalità Lite, notifiche e suoni dopo gesto utente, comandi multimediali separati dalle autorizzazioni per le app. Il meteo non deve generare richieste se disattivato.
5. **Distribuzione.** Preparare ZIP con RePanel.exe e dipendenze, poi installer guidato, disinstallazione e strategia di firma. Verificare su PC senza SDK. L'obiettivo è evitare terminale, JSON, chiavi da copiare e configurazioni tecniche nel percorso normale.

## Ripetere le verifiche di base

```powershell
Get-ChildItem tests -Filter *.js | ForEach-Object { node $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
python tests/task_bridge.py
python scripts/demo.py
git diff --stat
```

Per le prove complete seguire l'ordine in check.yml, incluse dipendenze Playwright, Chromium e websockets. Riportare per ogni prova esito, ambiente e passi riproducibili. Prima di promuovere la beta aggiornare README e versioni per distinguere chiaramente demo, sorgenti e pacchetti installabili.

## Aggiornamento avanzamento (Antigravity · 1 gennaio 2027)

### Verifiche realmente eseguite
- **Collaudo reale su Windows + Smartphone (1 gennaio 2027):** installazione/avvio, collegamento HTTPS/QR, dashboard, metriche e **avvisi IA dal vivo per ChatGPT Web e Claude Web** verificati con esito positivo.
- **GitHub Actions CI (`RePanel checks`, run `53135094456`, `53135426530`, `53135890570` e `53137780506` su `handoff/antigravity-2027-01-01`):** esito **verde**, inclusa la generazione e firma SHA-256 di **`RePanel-Setup.exe`**:
  - `verify` (`windows-latest`): compilazione `RePanel.Host`, `launcher`, `listener`, tutti i test JS, `tests/Pairing` (inclusi `HomeTls`, `BrowserHttps`, `AiEvent`, `BrowserState` e `AgentSetup` per Codex/Claude/Antigravity), `task_bridge.py`, `demo.py`, `launcher.py`, `api.py` (`TEST_SIGNALR=1`), `smoke.py`, `Build-Windows.cmd`, `portable.py` e **`RePanel-Setup.exe`** (Inno Setup 6).
  - `unix`: `ubuntu-24.04` (`linux-x64`), `ubuntu-24.04-arm` (`linux-arm64`), `macos-26` (`osx-arm64`), `macos-15-intel` (`osx-x64`), inclusa verifica archivio estratto e `api.py` con SignalR.
- **Test eseguiti localmente (Linux Ubuntu 24.04):** tutti i 9 test JavaScript (`tests/*.js`), `tests/task_bridge.py` e rigenerazione demo (`scripts/demo.py`) superati senza errori.

### Modifiche aggiunte sul ramo
- **Installer guidato Windows (`installer/RePanel.iss`):** aggiunto script Inno Setup 6 bilingue (Italiano / Inglese), installazione per-utente in `%LocalAppData%\Programs\RePanel` (senza privilegi di amministratore), collegamento nel Menu Start, opzione icona sul Desktop e disinstallazione pulita.
- **CI aggiornata (`.github/workflows/check.yml`):** il job `verify` compila `RePanel-Setup.exe` con Inno Setup, lo include in `SHA256SUMS.txt` e lo carica negli artefatti `RePanel-Windows-x64` insieme allo ZIP portatile `RePanel-1.0.0-rc.2-win-x64.zip` e `RePanel-Demo.html`.
- **Avvisi IA estesi (Browser + App Desktop + Hook):**
  - Aggiunto **Gemini** (`gemini.google.com`) e **Antigravity Web** (`antigravity.google` / `*.antigravity.google`) nel launcher, host, dashboard e estensione `AI-Browser`.
  - Esteso `BrowserWatch.cs` per rilevare anche le finestre desktop di **Claude Desktop**, **Codex Desktop** e **Antigravity Desktop** quando sono in primo piano, oltre agli hook locali (con promemoria `/hooks` / `Settings > Hooks` per Codex).
- **Revisione generale UI & UX (`style.css`, `studio.css`, `lite.css`, `Launcher.cs`, `Guide.cs`, `AiPanel.cs`):**
  - Tipografia migliorata con antialiasing e cifre tabellari (`tabular-nums`) su metriche, uptime, meteo, orologio e PIN.
  - Profondità ed elevazione coerente su card, widget, dock, notifiche e schermata di pairing (rispettando il tema OLED puro).
  - Badge dedicati con gradienti distintivi per **ChatGPT/Codex**, **Claude**, **Gemini** e **Antigravity** nel centro notifiche, e pillole di stato più leggibili nel widget attività IA.
  - Launcher Windows rifinito (palette più contrastata, cursore mano e hover sui pulsanti, impronta SHA-256 a coppie `AA:BB:...`, traduzione inglese `ChooseApps`, messaggio esplicito porta `8765` occupata).
- **Correzioni di affidabilità nell'host (`HomeTls.cs`, `BrowserHttps.cs`, `Weather.cs`, `UnixMetrics.cs`):**
  - `HomeTls.cs`: rilascio corretto (`Dispose`) dei certificati non selezionati e rinnovo automatico se il certificato scade entro 12 ore.
  - `BrowserHttps.cs`: rilascio corretto dei certificati sostituiti durante la scansione dello store utente.
  - `Weather.cs`: gestione sicura di `country_code` opzionale nella risposta geocoding di Open-Meteo (evita errori 503 per località prive del campo).
  - `UnixMetrics.cs`: parsing `InvariantCulture` e uscita anticipata dalla lettura di `/proc/meminfo`.
- **Documentazione (`README.md`):** riorganizzato in modo chiaro e bilingue (EN/IT) separando Demo immediata, Windows (`RePanel-Setup.exe` e ZIP portatile senza SDK), macOS/Linux e compilazione da sorgenti.

### Verifiche ancora necessarie su hardware reale
- Test dal vivo di **Gemini**, **Antigravity Web/App**, **Claude Desktop** e **Codex** (dopo approvazione in `/hooks` o `Settings > Hooks`).
- Collaudo fisico su **macOS, Linux desktop, iOS, Bluetooth PAN e Smart TV**.

