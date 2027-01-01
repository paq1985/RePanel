# Windows notifications · RePanel 1.0

[Italiano](https://github.com/paq1985/RePanel/blob/main/NOTIFICHE.md) · [Download v1.0.0](https://github.com/paq1985/RePanel/releases/tag/v1.0.0)

Extract the Windows ZIP into a new folder (or run `RePanel-Setup.exe`). Start `RePanel.exe`, pair your device and keep the dashboard open. Local and system alerts normally appear on the next refresh, within about two seconds. Tap a banner to open the notification list.

Filters, read status and dismissals affect only the current dashboard. Reloading restores up to 30 recent alerts held by the server and resets the page’s unread count. RePanel does not send push notifications to a locked screen. For a local test, see the [PowerShell example](https://github.com/paq1985/RePanel/blob/main/scripts/send-notification.ps1).

## Optional desktop listener

The listener is an experimental developer component distributed as source. It needs Windows 10 version 2004 or later on x64, the .NET 11 SDK, NuGet access and an authorized Developer Mode setup for registering an unsigned local package. The bundled server runtime alone cannot build it. On a managed computer, obtain IT approval first.

1. Run `Install-Notifications.cmd`. Both compilation and registration must succeed. Keep the resulting `ListenerPackage` folder in place.
2. Open **RePanel Notifications** from Start. In the launcher, select **Copia chiave avvisi** (Copy notification key). Paste the long key into the listener. It uses local port 8765. Keep this key private. The pairing PIN serves a different purpose.
3. Select **Attiva avvisi** (Enable alerts) and approve the Windows prompt. This grants access to notifications from all apps. By default, RePanel forwards the app name and a generic alert. Leave the optional title and body preview disabled for private messages, work data or verification codes. Keep the listener window open.
4. Check for the activation alert, then send a new test message. Confirm that Windows itself displays it in Notification Center. Delivery typically takes one to three seconds. The listener does not sign in to Teams or Outlook.
5. Close the listener window to stop forwarding. Restarting the server generates a new notification key. Activate the listener again with that key. To remove the listener, uninstall **RePanel Notifications** from Start.

## Missing alerts and privacy

Old notifications, in-app-only messages, very brief alerts and grouped items with the same identifier and timestamp may be missed. Apps must expose their alerts through Windows.

All paired dashboards see forwarded alerts. Use a trusted network. Remote connections require HTTPS. The listener communicates over HTTP on loopback only. Closing the listener stops new alerts. Existing entries remain in memory until the server restarts or newer alerts replace them.
