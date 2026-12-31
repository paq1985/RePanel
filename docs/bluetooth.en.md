# Bluetooth PAN on Windows · RePanel 1.0 RC 2

[Italiano](https://github.com/paq1985/RePanel/blob/v1.0.0-rc.2/BLUETOOTH.md) · [Download RC 2](https://github.com/paq1985/RePanel/releases/tag/v1.0.0-rc.2)

Bluetooth Personal Area Networking (PAN) lets a phone or tablet reach the RePanel server without joining the same Wi-Fi network. Pairing alone is insufficient. The mobile device must support Bluetooth tethering and allow connections back to the computer. Some Wi-Fi-only tablets lack this feature. Other PC applications may use the phone’s mobile data and incur charges.

## Connect the dashboard

1. Stop other RePanel instances. Pair the devices in Windows Bluetooth settings and compare the pairing code on both screens.
2. Enable **Bluetooth tethering** on the phone. On Samsung, look under **Settings → Connections → Mobile Hotspot and Tethering**.
3. On Windows 11, open **Settings → Bluetooth & devices → Devices**. Expand the phone’s entry and join its Personal Area Network as an access point client. On Windows 10, use the Bluetooth tray menu to join a Personal Area Network, right-click the phone and select **Connect using → Access point**.
4. Configure a trusted HTTPS certificate for the PC’s private PAN address. Its subject alternative names must cover that IP. Set `REPANEL_PFX` to the absolute PFX path and `REPANEL_PFX_PASSWORD` to its password in the server environment. Keep the PFX on the computer and keep the password private.
5. Run `Start-Bluetooth.cmd` from the extracted Windows package. It listens on loopback and the detected private PAN IPv4 address. If it finds zero or multiple matching addresses, it stops. It does not fall back to LAN mode. The normal `Start-RePanel.cmd` listens only on the computer.
6. On the tethering device, open the exact HTTPS URL shown under **On your tablet**, including the port. Enter the RePanel PIN, which is separate from the Bluetooth code. Type `pair` in the server console for a fresh PIN. A different address can have separate browser preferences and cookies.
7. Confirm that metrics update. When finished, press Ctrl+C in the console, disconnect PAN and turn off tethering. If the IP changes, check certificate coverage and restart RePanel.

## Troubleshooting

If PAN is missing, check device support and Bluetooth drivers. If the page will not open, verify the address, certificate, network isolation and workplace rules. Leave the firewall enabled and respect certificate warnings. RePanel does not change firewall or Bluetooth settings. Use trusted devices and keep sensitive notification previews disabled.

[Microsoft Bluetooth PAN help](https://support.microsoft.com/it-it/windows/hardware/bluetooth/connect-to-a-bluetooth-network-in-windows) · [Android tethering help](https://support.google.com/android/answer/9059108?hl=en)
