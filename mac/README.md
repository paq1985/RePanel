# RePanel Mac Companion · anteprima 0.1.0

App SwiftUI per la barra dei menu di macOS 14 o successivo. Include un server RePanel basato sulla RC 2 e modificato per ricevere gli avvisi del Companion. Non serve installare la RC 2 separatamente.

## Primo avvio

1. Scegli il pacchetto osx-arm64 per Apple Silicon oppure osx-x64 per Mac Intel. Estrai lo ZIP e apri RePanel Companion.app su un Mac autorizzato. La firma è locale (ad hoc), senza Developer ID o notarizzazione. Se macOS blocca il pacchetto rispetta il blocco e le regole del dispositivo.
2. Ferma eventuali altre istanze di RePanel sulla porta 8765. Clicca l'icona del monitor nella barra dei menu e scegli **Avvia RePanel**. La modalità iniziale è locale e in sola lettura.
3. Premi **Apri pannello**, inserisci il PIN monouso e premi **Prova avviso** nel menu. Tieni aperta la pagina. Il PIN scade dopo cinque minuti.
4. Per il telefono ferma il server, abilita **Rete locale HTTPS** e seleziona un PFX attendibile per l'indirizzo IP privato del Mac. Inserisci la password del certificato. Avvia il server e apri sul telefono l'indirizzo HTTPS mostrato. La modalità LAN include le VPN private. Usa una rete fidata e solo dispositivi autorizzati.
5. Con **Ferma server** chiudi le sessioni e la connessione Microsoft. **Esci** chiude anche l'app. Le notifiche restano nella coda del server fino alla rotazione delle ultime 30 o all'arresto. Tutti i dispositivi associati vedono gli avvisi.

## Avvisi

- Batteria e alimentazione sui portatili con batteria interna. Avviso al 20% o meno, riarmo al 25% o al collegamento della corrente. Il Mac mini non ha batteria interna.
- Calendario facoltativo. Autorizza Calendari quando richiesto. Viene controllato l'orario degli eventi nei prossimi dieci minuti. Gli eventi con la stessa ora sono raggruppati. Nessun titolo viene inoltrato. Sono esclusi gli eventi di giornata intera e quelli annullati.
- CPU e RAM dal server RePanel. I dati del Mac restano accessibili senza un account Microsoft.
- Microsoft 365 facoltativo. Controllo ogni minuto per nuova posta in arrivo e chat Teams. Non legge il Centro notifiche di macOS. Non include canali Teams, chiamate o gli avvisi delle altre app.

## Microsoft 365 per organizzazioni

Serve una registrazione di app client pubblica in Microsoft Entra, approvata dall'organizzazione. Usa un account aziendale o scolastico autorizzato. Non inserire mai un client secret. L'app non crea registrazioni, non richiede privilegi applicativi e non aggira le restrizioni del tenant.

1. In Entra, nella registrazione dell'app, configura la piattaforma **Mobile and desktop applications** con URI di reindirizzamento personalizzato `org.repanel.companion://auth`.
2. Richiedi solo le autorizzazioni delegate delle funzioni da usare. Per Outlook serve `Mail.ReadBasic`. Per Teams servono `Chat.Read` e `User.Read`. L'app richiede anche `offline_access` per rinnovare la sessione finché rimane aperta. L'amministratore potrebbe dover approvare l'accesso.
3. Inserisci l'ID applicazione (client) e, per la registrazione a tenant singolo, l'ID directory (tenant). Entrambi sono UUID pubblici. Seleziona le sorgenti, premi **Accedi con Microsoft** e verifica l'organizzazione e i permessi sulla pagina Microsoft.
4. Aspetta il primo controllo, poi prova con una nuova email o un nuovo messaggio da un altro account. Nessun avviso retroattivo al primo controllo. **Disconnetti Microsoft** interrompe i controlli e scarta i token in memoria. Per revocare il consenso usa le impostazioni del tuo account Microsoft.

Il flusso OAuth usa PKCE. L'app salva gli ID pubblici, non i token o la password PFX. Outlook richiede solo gli orari delle dieci email più recenti. Per Teams Graph restituisce anche l'anteprima dell'ultimo messaggio delle venti chat più recenti. Il Companion esamina orario e mittente in memoria, esclude l'utente corrente e invia solo un avviso generico per sorgente e per intervallo. Una chat aggiornata più volte, un successivo messaggio proprio o un periodo offline possono far perdere avvisi. Sono possibili differenze rispetto alle notifiche native.

## Build e verifica

Su macOS con Xcode, SDK .NET 11 e Python 3 esegui `bash mac/build.sh` dalla radice di un checkout pulito. La procedura compila l'app, verifica la firma locale e testa una connessione reale al server. Gli esempi di batteria e Microsoft Graph sono simulati. Calendari, login Microsoft, rete fisica, Gatekeeper e interfaccia grafica richiedono un collaudo sul dispositivo.

[Microsoft Graph · Chat](https://learn.microsoft.com/graph/api/chat-list?view=graph-rest-1.0) · [Microsoft Graph · Mail](https://learn.microsoft.com/graph/api/user-list-messages?view=graph-rest-1.0)
