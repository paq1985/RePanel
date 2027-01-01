using System.Diagnostics;
using System.Runtime.InteropServices;
using System.ComponentModel;

internal record AppWindow(int Pid,string Started,string Name,long MemoryMb);
internal record DesktopRequest(string? Action,bool Confirmed,int Pid=0,string? Started=null);
internal static class DesktopActions
{
    [DllImport("user32.dll")] private static extern bool LockWorkStation();
    [DllImport("powrprof.dll")] private static extern bool SetSuspendState(
        [MarshalAs(UnmanagedType.U1)] bool hibernate,
        [MarshalAs(UnmanagedType.U1)] bool force,
        [MarshalAs(UnmanagedType.U1)] bool disableWake);
    private static readonly int Session = CurrentSession();
    private static int CurrentSession(){using var self=Process.GetCurrentProcess();return self.SessionId;}
    private static AppWindow? Inspect(Process p)
    {
        if(p.Id==Environment.ProcessId || p.SessionId!=Session || p.MainWindowHandle==IntPtr.Zero) return null;
        string name=p.ProcessName;
        if(name.Equals("explorer",StringComparison.OrdinalIgnoreCase) || name.StartsWith("RePanel",StringComparison.OrdinalIgnoreCase))return null;
        return new(p.Id,p.StartTime.ToUniversalTime().Ticks.ToString(),name,p.WorkingSet64/1048576);
    }
    public static AppWindow[] List()
    {
        List<AppWindow> result=new();
        foreach(var p in Process.GetProcesses())
        {
            using(p)
            {
                try {if(Inspect(p) is {} item)result.Add(item);}
                catch(Exception e) when (e is Win32Exception or InvalidOperationException or NotSupportedException){}
            }
        }
        return result.OrderByDescending(p=>p.MemoryMb).ToArray();
    }
    public static bool Run(DesktopRequest request)
    {
        if(!request.Confirmed)return false;
        switch(request.Action)
        {
            case "lock":return LockWorkStation();
            case "sleep":return SetSuspendState(false,false,false);
            case "shutdown":
                using(var p=Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"shutdown.exe"),"/s /t 0"){UseShellExecute=false}))
                    return p!=null;
            case "close":
                using(var p=Process.GetProcessById(request.Pid))
                    return Inspect(p) is {} info && info.Started==request.Started && p.CloseMainWindow();
            default:return false;
        }
    }
}
