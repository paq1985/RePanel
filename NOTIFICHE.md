# Avvisi live 0.7.0-rc.1

Estrai in una cartella nuova. Avvia Start-RePanel.cmd e associa il tablet. Lascia aperta la pagina. Gli avvisi locali e di sistema appaiono entro il successivo aggiornamento (normalmente due secondi). Tocca il banner per aprire la lista e segnare tutto come letto. Il filtro per applicazione, la lettura e la cancellazione valgono solo sul pannello. Ricaricando si ripristinano le ultime 30 notifiche del server. Il conteggio è per pagina e riparte a ogni ricarica. Nessun push a schermo bloccato. Per provare un avviso locale usa la procedura PowerShell del README.

## Notifiche Windows • anteprima per sviluppatori

Il componente è fornito come sorgente sperimentale, da compilare e provare su Windows 10 2004 o successivo x64. Richiede SDK .NET 11, accesso NuGet e modalità sviluppatore già autorizzata per registrare il pacchetto locale non firmato. Il runtime del pannello da solo non basta. Non modificare le restrizioni di un PC aziendale.

1. Esegui Install-Notifications.cmd sul PC. Se la compilazione o la registrazione fallisce il monitor non è disponibile. Conserva la cartella ListenerPackage.
2. Avvia RePanel Notifications dal menu Start. Incolla la chiave lunga Local notification key della console del server (porta predefinita 8765). Non condividerla.
3. Premi Attiva avvisi e autorizza Windows. Il permesso permette di accedere alle notifiche di tutte le app. Il programma considera tutte le app. Invia solo nome e avviso generico salvo attivazione volontaria della casella per titolo e testo. Lascia disattivata la casella per contenuti privati, aziendali o codici di accesso. Il pannello riceve anche un avviso di attivazione. Lascia aperta la finestra.
4. Fatti inviare un messaggio di prova dopo l’attivazione. Deve comparire nel centro notifiche Windows. Le notifiche precedenti, interne alle app, aggregate con lo stesso identificativo e orario, troppo brevi o non esposte da Windows possono non apparire. La latenza tipica prevista è 1–3 secondi. Nessun accesso diretto agli account.
5. Chiudi la finestra per fermare il monitor. Se riavvii il server ripeti l'attivazione con la nuova chiave. Per rimuoverlo disinstalla RePanel Notifications dal menu Start.

Usa solo una LAN fidata. Ogni pannello associato vede gli avvisi. Il traffico esterno richiede HTTPS. Il collegamento interno usa HTTP su loopback. Gli avvisi già inviati restano nella coda in memoria fino al riavvio del server o alla rotazione delle ultime 30 voci.
