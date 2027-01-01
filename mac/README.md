# RePanel Mac Companion · anteprima 0.1.0

App SwiftUI per la barra dei menu di macOS 14 o successivo. Include un server RePanel basato sulla RC 2 e modificato per ricevere gli avvisi del Companion. Non serve installare la RC 2 separatamente.

## Primo avvio

1. Scegli il pacchetto osx-arm64 per Apple Silicon oppure osx-x64 per Mac Intel. Estrai lo ZIP e apri RePanel Companion.app su un Mac autorizzato. La firma è locale (ad hoc), senza Developer ID o notarizzazione. Se macOS blocca il pacchetto rispetta il blocco e le regole del dispositivo.
2. Ferma eventuali altre istanze di RePanel sulla porta 8765. Clicca l'icona del monitor nella barra dei menu e scegli **Avvia RePanel**. La modalità iniziale è locale e in sola lettura.
3. Premi **Apri pannello**, inserisci il PIN monouso e premi **Prova avviso** nel menu. Tieni aperta la pagina. Il PIN scade dopo cinque minuti.
4. Per il telefono ferma il server, abilita **Rete locale HTTPS** e seleziona un PFX attendibile per l'indirizzo IP privato del Mac. Inserisci la password del certificato. Avvia il server e apri sul telefono l'indirizzo HTTPS mostrato. La modalità LAN include le VPN private. Usa una rete fidata e solo dispositivi autorizzati.
5. Con **Ferma server** chiudi le sessioni. **Esci** chiude anche l'app. Le notifiche restano nella coda del server fino alla rotazione delle ultime 30 o all'arresto. Tutti i dispositivi associati vedono gli avvisi.

## Avvisi

- Batteria e alimentazione sui portatili con batteria interna. Avviso al 20% o meno, riarmo al 25% o al collegamento della corrente. Il Mac mini non ha batteria interna.
- Calendario facoltativo. Autorizza Calendari quando richiesto. Viene controllato l'orario degli eventi nei prossimi dieci minuti. Gli eventi con la stessa ora sono raggruppati. Nessun titolo viene inoltrato. Sono esclusi gli eventi di giornata intera e quelli annullati.
- CPU e RAM dal server RePanel. I dati del Mac restano accessibili senza un account Microsoft.
- Nessuna integrazione cloud. RePanel non legge il Centro notifiche di macOS. Il calendario di sistema può sincronizzarsi autonomamente.

## Build e verifica

Su macOS con Xcode, SDK .NET 11 e Python 3 esegui `bash mac/build.sh` dalla radice di un checkout pulito. La procedura compila l'app, verifica la firma locale e testa una connessione reale al server. Gli esempi di batteria sono simulati. Calendari, rete fisica, Gatekeeper e interfaccia grafica richiedono un collaudo sul dispositivo.
