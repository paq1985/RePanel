using System.Diagnostics;
using System.ComponentModel;

internal record LaunchRequest(string? Id);
internal record ApplicationEntry(string Id,string Name,bool HasIcon);
internal sealed class ApplicationCatalog
{
    private readonly Dictionary<string,string> paths = new();
    public ApplicationEntry[] Entries { get; }
    private readonly Dictionary<string,byte[]> icons = new();
    public byte[]? Icon(string id) => icons.GetValueOrDefault(id);
    private void ReadIcon(string dir,string id,string path)
    {
        if(!OperatingSystem.IsWindows())return;
        try
        {
            var key=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(path)));
            var file=new FileInfo(Path.Combine(dir,"RePanel","icons",key+".png"));
            if(!file.Exists || file.Length is < 8 or > 65536 || file.LinkTarget!=null)return;
            var bytes=File.ReadAllBytes(file.FullName);
            if(bytes.AsSpan().StartsWith(new byte[]{137,80,78,71,13,10,26,10}))icons[id]=bytes;
        }
        catch(Exception e) when(e is IOException or UnauthorizedAccessException){}
    }
    private long nextLaunch;

    public ApplicationCatalog(bool enabled)
    {
        if(enabled)
        {
            var dir=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var file=Path.Combine(dir,"RePanel","applications.txt");
            try
            {
                if(Path.IsPathFullyQualified(dir) && File.Exists(file))
                    foreach(var line in File.ReadLines(file).Distinct().Take(100))
                    {
                        if(!Path.IsPathFullyQualified(line) || !Allowed(line))continue;
                        var id=Guid.NewGuid().ToString("N");
                        paths.Add(id,line);
                        ReadIcon(dir,id,line);
                    }
            }
            catch(Exception e) when(e is IOException or UnauthorizedAccessException or ArgumentException)
            {
                paths.Clear();icons.Clear();
                Console.Error.WriteLine("Unable to read application list.");
            }
        }
        Entries=paths.Select(p=>new ApplicationEntry(p.Key,OperatingSystem.IsLinux()
            ? Path.GetFileName(p.Value) : Path.GetFileNameWithoutExtension(p.Value),icons.ContainsKey(p.Key))).OrderBy(x=>x.Name).ToArray();
    }
    private static bool Allowed(string path)
    {
        if(OperatingSystem.IsWindows())
            return !path.StartsWith(@"\") && !path.StartsWith("/") &&
                (path.EndsWith(".lnk",StringComparison.OrdinalIgnoreCase)||path.EndsWith(".exe",StringComparison.OrdinalIgnoreCase)) && File.Exists(path);
        if(OperatingSystem.IsMacOS())return path.EndsWith(".app",StringComparison.OrdinalIgnoreCase)&&Directory.Exists(path);
        return OperatingSystem.IsLinux() && File.Exists(path);
    }
    public bool Launch(string? id)
    {
        if(id==null || !paths.TryGetValue(id,out var path))return false;
        lock(paths)
        {
            if(Environment.TickCount64<nextLaunch)return false;
            nextLaunch=Environment.TickCount64+1200;
        }
        try
        {
            if(!Allowed(path))return false;
            var info=OperatingSystem.IsMacOS()
                ? new ProcessStartInfo("/usr/bin/open"){ArgumentList={"-a",path},UseShellExecute=false}
                : new ProcessStartInfo(path){UseShellExecute=OperatingSystem.IsWindows(),WorkingDirectory=Path.GetDirectoryName(path)!};
            using var child=Process.Start(info);
            return child!=null || info.UseShellExecute;
        }
        catch(Exception e) when(e is Win32Exception or InvalidOperationException or IOException or UnauthorizedAccessException or ArgumentException)
        {return false;}
    }
}
