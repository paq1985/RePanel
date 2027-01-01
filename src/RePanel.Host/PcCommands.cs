using System.Diagnostics;
using System.Runtime.InteropServices;

public static class PcCommands
{
    private static readonly Dictionary<string,(string File,string[] Args)> Media = MediaCommands();
    private static Dictionary<string,(string File,string[] Args)> MediaCommands()
    {
        var result=new Dictionary<string,(string File,string[] Args)>();
        void Add(string key,string file,params string[] args)
        {
            if(File.Exists(file))result.Add(key,(file,args));
        }
        if(OperatingSystem.IsMacOS())
        {
            const string script="/usr/bin/osascript";
            Add("playPause",script,"-e","tell application \"Music\" to playpause");
            Add("next",script,"-e","tell application \"Music\" to next track");
            Add("previous",script,"-e","tell application \"Music\" to previous track");
            Add("volumeDown",script,"-e","set volume output volume ((output volume of (get volume settings)) - 5)");
            Add("volumeUp",script,"-e","set volume output volume ((output volume of (get volume settings)) + 5)");
            Add("mute",script,"-e","set volume output muted (not (output muted of (get volume settings)))");
        }
        if(OperatingSystem.IsLinux())
        {
            const string player="/usr/bin/playerctl", audio="/usr/bin/pactl";
            Add("playPause",player,"play-pause");
            Add("previous",player,"previous");
            Add("next",player,"next");
            Add("volumeDown",audio,"set-sink-volume","@DEFAULT_SINK@","-5%");
            Add("volumeUp",audio,"set-sink-volume","@DEFAULT_SINK@","+5%");
            Add("mute",audio,"set-sink-mute","@DEFAULT_SINK@","toggle");
        }
        return result;
    }
    private static void ExecuteMedia(string? action)
    {
        if(action is null || !Media.TryGetValue(action,out var command))throw new InvalidOperationException();
        var info=new ProcessStartInfo(command.File){UseShellExecute=false};
        foreach(var arg in command.Args)info.ArgumentList.Add(arg);
        using var child=Process.Start(info)??throw new InvalidOperationException();
        if(!child.WaitForExit(4000))
        {
            child.Kill();
            throw new InvalidOperationException();
        }
        if(child.ExitCode!=0)throw new InvalidOperationException();
    }
    public static readonly string[] Available = OperatingSystem.IsWindows()
        ? new[] { "calculator", "explorer", "volumeDown", "volumeUp", "mute", "playPause", "next", "previous", "soundSettings", "teams", "outlook" }
        : Media.Keys.ToArray();

    public static void Execute(string? action)
    {
        if (!OperatingSystem.IsWindows()) { ExecuteMedia(action);return; }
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
