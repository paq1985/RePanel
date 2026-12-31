# RePanel Mac Companion · Preview 0.1.0

[Italiano](https://github.com/paq1985/RePanel/blob/mac-companion-v0.1.0/mac/README.md) · [Download for Apple Silicon or Intel](https://github.com/paq1985/RePanel/releases/tag/mac-companion-v0.1.0) · [Microsoft 365 setup](#microsoft-365-setup)

This SwiftUI menu bar app runs on macOS 14 or later. It bundles a version of the RePanel RC 2 server that accepts alerts from the Companion. You do not need a separate RePanel installation. The app uses Italian labels. This guide gives their English meanings.

## First launch

1. Download **osx-arm64** for Apple Silicon or **osx-x64** for Intel. Extract the ZIP and open **RePanel Companion.app** on an authorized Mac. The app has an ad hoc signature and lacks Developer ID signing and notarization. If macOS blocks it, follow your device policy.
2. Stop any other RePanel server using port 8765. Click the monitor icon in the menu bar and choose **Avvia RePanel** (Start RePanel). The server starts in local, read-only mode.
3. Choose **Apri pannello** (Open dashboard) and enter the one-time PIN within five minutes. Choose **Nuovo PIN** to replace an expired code. Keep the dashboard open and click **Prova avviso** (Test alert). You should see a Mac alert.
4. To connect a phone, choose **Ferma server** (Stop server), enable **Rete locale HTTPS** and select a trusted PFX certificate whose subject alternative names include your Mac’s private IP address. Enter the certificate password and start the server again. On the phone, open the displayed HTTPS address and pair with a fresh PIN. LAN mode also listens on private VPN interfaces. Use only trusted networks and authorized devices.
5. **Ferma server** ends paired sessions and disconnects Microsoft. **Esci** (Quit) closes the app. All paired dashboards see the same alerts. The server keeps up to 30 entries in memory until they roll off or the server stops.

## Local alerts

- **Batteria e alimentazione** reports power source changes on Mac laptops with internal batteries. The low battery alert fires at 20% or less and resets at 25% or when you connect power. A Mac mini has no internal battery.
- **Calendario** requires full calendar access. RePanel checks for events starting in the next ten minutes and sends a generic reminder without an event title. Events starting together share one reminder. All-day and canceled events are skipped.
- CPU and RAM alerts work without a Microsoft account.

## Microsoft 365 setup

Use an authorized work or school account and a public client app registration approved by your Microsoft Entra organization. Your administrator may need to grant consent. Never enter a client secret.

1. In the app registration, under **Authentication**, configure **Mobile and desktop applications** with the custom redirect URI `org.repanel.companion://auth`.
2. Select delegated Microsoft Graph permissions for the features you need. Outlook uses `Mail.ReadBasic`. Teams uses `Chat.Read` and `User.Read`. The app requests `offline_access` to renew the session while it runs.
3. In the menu bar app, enter the **Application (client) ID** in **ID applicazione Entra**. For a single-tenant registration, also enter the **Directory (tenant) ID** in **ID tenant**. Both IDs are UUIDs.
4. Select Outlook, Teams or both. Choose **Accedi con Microsoft** (Sign in with Microsoft). Check the organization and permissions on the Microsoft sign-in page before consenting.
5. Wait for **Ultimo controllo** (Last check), then send a new email or Teams chat from another account. The first check establishes a baseline. Older messages do not trigger alerts.
6. **Disconnetti Microsoft** (Disconnect Microsoft) stops polling and discards the in-memory tokens. To revoke consent, use your Microsoft account settings.

## Privacy and limitations

The app uses OAuth with PKCE and saves the public IDs. It does not save tokens or the PFX password to disk. Every minute it checks the ten most recent inbox messages for receipt times and the twenty most recently updated Teams chats for new messages. Graph returns a message preview for each chat. The Companion checks sender and time in memory, ignores your own messages and forwards only a generic alert per source per interval.

Several messages may produce one alert. Your own later reply, an offline period or a busy inbox can cause missed alerts. The app does not read macOS Notification Center, Teams channels, calls or other apps’ notifications.

## Build and verification

From a clean checkout of the [Companion source](https://github.com/paq1985/RePanel/tree/mac-companion-v0.1.0), run `bash mac/build.sh` on macOS with Xcode, the .NET 11 SDK and Python 3. The build checks the local signature and tests pairing and alert delivery with a running server. Battery and Microsoft Graph tests use fixtures. Calendar access, Microsoft sign-in, physical networking, Gatekeeper and the graphical interface still need device testing.

[Microsoft Graph chat API](https://learn.microsoft.com/graph/api/chat-list?view=graph-rest-1.0) · [Microsoft Graph mail API](https://learn.microsoft.com/graph/api/user-list-messages?view=graph-rest-1.0)
