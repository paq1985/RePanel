using System.Net.NetworkInformation;

internal sealed class Telemetry
{
    private readonly Dictionary<string,(long Rx,long Tx,long At)> previous = new();

    public MetricSnapshot Enrich(MetricSnapshot sample)
    {
        double? down=null, up=null;
        try
        {
            var active = new HashSet<string>();
            foreach (var nic in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (nic.OperationalStatus != OperationalStatus.Up ||
                    nic.NetworkInterfaceType is NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel) continue;
                var stats = nic.GetIPStatistics();
                long rx=stats.BytesReceived, tx=stats.BytesSent, now=Environment.TickCount64;
                active.Add(nic.Id);
                if (previous.TryGetValue(nic.Id,out var old) && now>old.At && rx>=old.Rx && tx>=old.Tx)
                {
                    down=(down??0)+(rx-old.Rx)*1000d/(now-old.At);
                    up=(up??0)+(tx-old.Tx)*1000d/(now-old.At);
                }
                previous[nic.Id]=(rx,tx,now);
            }
            foreach (var id in previous.Keys.Except(active).ToArray()) previous.Remove(id);
        }
        catch (Exception e) when (e is NetworkInformationException or NotSupportedException or IOException or UnauthorizedAccessException)
        {
            previous.Clear();
            down=up=null;
        }
        double? gpu=null, temp=null;
        if (OperatingSystem.IsLinux())
        {
            try
            {
                foreach (var path in Directory.EnumerateDirectories("/sys/class/hwmon","hwmon*"))
                {
                    if (Read(path,"name") is not ("coretemp" or "k10temp" or "cpu_thermal" or "zenpower")) continue;
                    if (int.TryParse(Read(path,"temp1_input"),out var value) && value is > 0 and < 150000)
                        temp=Math.Max(temp??0,value/1000d);
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) {}
            for (int i=0;i<8;i++)
                if (int.TryParse(Read($"/sys/class/drm/card{i}/device","gpu_busy_percent"),out var value) && value is >=0 and <=100)
                    gpu=Math.Max(gpu??0,value);
        }
        return sample with { DownloadBps=down, UploadBps=up, CpuCelsius=temp, GpuLoad=gpu };
    }

    private static string? Read(string dir,string file)
    {
        try { var path=Path.Combine(dir,file);return File.Exists(path)?File.ReadAllText(path).Trim():null; }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
    }
}
