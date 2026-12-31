using System.Diagnostics;
using System.Runtime.InteropServices;

public static class PcCommands
{
    public static readonly string[] Available = OperatingSystem.IsWindows()
        ? new[] { "calculator", "explorer", "volumeDown", "volumeUp", "mute", "playPause", "next", "previous", "soundSettings", "teams", "outlook" }
        : Array.Empty<string>();

    public static void Execute(string? action)
    {
        if (!OperatingSystem.IsWindows()) throw new InvalidOperationException("Windows only");
        // No arbitrary arguments, executable paths, shell commands or URLs from the network.
        switch (action)
        {
            case "calculator": Open("calc.exe"); break;
            case "explorer": Open("explorer.exe"); break;
            case "volumeDown": Key(0xAE); break;
            case "volumeUp": Key(0xAF); break;
            case "next": Key(0xB0); break;
            case "previous": Key(0xB1); break;
            case "soundSettings": LaunchUri("ms-settings:sound"); break;
            case "teams": LaunchUri("msteams:"); break;
            case "outlook": LaunchUri("ms-outlook:"); break;
            case "mute": Key(0xAD); break;
            case "playPause": Key(0xB3); break;
            default: throw new InvalidOperationException("Unsupported command");
        }
    }
    private static void LaunchUri(string uri)
    {
        using var process = Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });
    }
    private static void Open(string exe)
    {
        var path = Path.Combine(Environment.SystemDirectory, exe);
        // explorer.exe is in the Windows directory.
        if (exe == "explorer.exe") path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), exe);
        using var process = Process.Start(new ProcessStartInfo(path) { UseShellExecute = true });
    }
    private static void Key(byte code)
    {
        keybd_event(code, 0, 0, UIntPtr.Zero);
        keybd_event(code, 0, 2, UIntPtr.Zero);
    }
    [DllImport("user32.dll")] private static extern void keybd_event(byte bVk, byte bScan, uint flags, UIntPtr extra);
}
