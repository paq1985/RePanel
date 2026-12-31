# RePanel 0.5.0 • Bluetooth PAN sperimentale

Si usa il protocollo di rete Bluetooth PAN del sistema operativo. Non basta abbinare i dispositivi. Il telefono o tablet deve poter offrire tethering Bluetooth e raggiungere il PC collegato. Alcuni tablet solo Wi-Fi non hanno questa funzione. Il PC può usare la connessione dati del telefono anche per altri programmi, con possibili costi. RePanel comunica su IP locale.

1. Chiudi eventuali altre istanze di RePanel con Ctrl+C. Abbina il dispositivo a Windows tramite Bluetooth verificando il codice su entrambi.
2. Attiva Tethering Bluetooth sul telefono o tablet. Su Samsung cerca questa voce in Impostazioni, Connessioni, Router Wi-Fi e tethering.
3. In Windows 11 apri Impostazioni > Bluetooth e dispositivi > Dispositivi, espandi il telefono e cerca Rete personale (PAN). Seleziona Partecipa, Punto di accesso e Connetti. Su Windows 10 usa l'icona Bluetooth nell'area di notifica, Partecipa a una rete personale, clic destro sul telefono, Connetti tramite > Punto di accesso.
4. Avvia Start-Bluetooth.cmd. L'app ascolta su 127.0.0.1 e sull'IPv4 privato della scheda rilevata dalla descrizione Bluetooth. Se non ne trova esattamente uno si ferma. Non usa automaticamente la rete LAN. Il launcher standard Start-RePanel.cmd invece ascolta sulle interfacce private disponibili.
5. Sullo stesso dispositivo che offre il tethering apri nel browser l'indirizzo https:// indicato accanto a On your tablet, porta compresa. Inserisci il PIN di RePanel. È distinto dal codice Bluetooth. Se è scaduto digita pair nella console. Il nuovo indirizzo può avere preferenze e cookie separati.
6. Verifica gli aggiornamenti del pannello. Per terminare premi Ctrl+C, disconnetti la rete PAN e spegni il tethering. Se cambia l'indirizzo riavvia RePanel.

Se manca PAN verifica driver e supporto tethering. Se il sito non si apre controlla l'indirizzo, il firewall e le regole aziendali. Non disattivare il firewall. La rete può impedire il traffico dal telefono al PC. Il programma non modifica firewall o impostazioni Bluetooth. Serve un certificato HTTPS valido per l’indirizzo PAN come descritto nel README. Usa dispositivi fidati e lascia disattivate le anteprime sensibili.

Guide
https://support.microsoft.com/it-it/windows/hardware/bluetooth/connect-to-a-bluetooth-network-in-windows
https://support.google.com/android/answer/9059108?hl=it
