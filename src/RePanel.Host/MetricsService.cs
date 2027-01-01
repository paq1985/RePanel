using Microsoft.AspNetCore.SignalR;
using System.Runtime.InteropServices;

public record MetricSnapshot(string Host, string Platform, double? Cpu, double? Memory, double? MemoryUsedGb,
    double? MemoryTotalGb, double? Disk, double? DiskFreeGb, double? DiskTotalGb, long UptimeSeconds, DateTimeOffset At, double? DownloadBps=null, double? UploadBps=null, double? CpuCelsius=null, double? GpuLoad=null) { public uint IdleSeconds => MetricsService.Idle(); }

public sealed class MetricsService(NotificationStore notices, IHubContext<RefreshHub> hub) : BackgroundService
{
    [StructLayout(LayoutKind.Sequential)] struct LastInput { public uint Size, Tick; }
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LastInput data);
    public static uint Idle(){ var data=new LastInput{Size=8};return OperatingSystem.IsWindows() && GetLastInputInfo(ref data) ? unchecked((uint)Environment.TickCount-data.Tick)/1000 : 0; }
    private MetricSnapshot current = new(Environment.MachineName, RuntimeInformation.OSDescription,
        null, null, null, null, null, null, null, Environment.TickCount64 / 1000, DateTimeOffset.UtcNow);
    private (ulong Idle, ulong Total)? previous;
    private readonly Telemetry telemetry = new();
    private bool highCpu, highRam;
    private int highCpuSamples, highRamSamples;
    public MetricSnapshot Current => Volatile.Read(ref current);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
        do
        {
            var next = telemetry.Enrich(Read());
            Volatile.Write(ref current, next);
            await hub.Clients.All.SendAsync("Refresh", stoppingToken);
            // Hysteresis and consecutive samples prevent a flood of alerts.
            highCpuSamples = next.Cpu >= 90 ? highCpuSamples + 1 : 0;
            highRamSamples = next.Memory >= 90 ? highRamSamples + 1 : 0;
            if (next.Cpu < 80) highCpu = false;
            if (next.Memory < 80) highRam = false;
            if (highCpuSamples == 3 && !highCpu)
            {
                highCpu = true;
                notices.Add("RePanel", "High CPU usage", "CPU has remained above 90% for several seconds.");
            }
            if (highRamSamples == 3 && !highRam)
            {
                highRam = true;
                notices.Add("RePanel", "High memory usage", "System memory usage has remained above 90%.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private MetricSnapshot Read()
    {
        double? cpu = null, memory = null, used = null, total = null, disk = null, diskFree = null, diskTotal = null;
        if (OperatingSystem.IsWindows())
        {
            if (GetSystemTimes(out var idle, out var kernel, out var user))
            {
                var value = (Idle: idle.Value, Total: kernel.Value + user.Value);
                if (previous is { } old && value.Total > old.Total && value.Idle >= old.Idle)
                    cpu = Math.Clamp(100d * (1d - (double)(value.Idle - old.Idle) / (value.Total - old.Total)), 0, 100);
                previous = value;
            }
            var status = new MemoryStatus { Length = (uint)Marshal.SizeOf<MemoryStatus>() };
            if (GlobalMemoryStatusEx(ref status) && status.TotalPhysical > 0)
            {
                total = Gb(status.TotalPhysical);
                used = Gb(status.TotalPhysical - status.AvailablePhysical);
                memory = 100d * (1d - (double)status.AvailablePhysical / status.TotalPhysical);
            }
        }
        else if (UnixMetrics.Read() is { } sample)
        {
            if (previous is { } prior && sample.Ticks > prior.Total && sample.Idle >= prior.Idle)
                cpu = Math.Clamp(100d * (1d - (double)(sample.Idle - prior.Idle) / (sample.Ticks - prior.Total)), 0, 100);
            previous = (sample.Idle, sample.Ticks);
            if (sample.Physical > 0 && sample.Available <= sample.Physical)
            {
                total = Gb(sample.Physical);
                used = Gb(sample.Physical - sample.Available);
                memory = 100d * (1d - (double)sample.Available / sample.Physical);
            }
        }
        try
        {
            var root = Path.GetPathRoot(AppContext.BaseDirectory);
            if (root is not null)
            {
                var drive = new DriveInfo(root);
                if (drive.IsReady && drive.TotalSize > 0)
                {
                    diskTotal = Gb((ulong)drive.TotalSize);
                    diskFree = Gb((ulong)drive.TotalFreeSpace);
                    disk = 100d * (1d - (double)drive.TotalFreeSpace / drive.TotalSize);
                }
            }
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        return new MetricSnapshot(Environment.MachineName, RuntimeInformation.OSDescription, Round(cpu), Round(memory), used, total,
            Round(disk), diskFree, diskTotal, Environment.TickCount64 / 1000, DateTimeOffset.UtcNow);
    }
    private static double Gb(ulong bytes) => Math.Round(bytes / 1073741824d, 1);
    private static double? Round(double? v) => v is { } n ? Math.Round(n, 1) : null;
    [StructLayout(LayoutKind.Sequential)] private struct FileTime { public uint Low; public uint High; public readonly ulong Value => ((ulong)High << 32) | Low; }
    [StructLayout(LayoutKind.Sequential)] private struct MemoryStatus
    {
        public uint Length, Load;
        public ulong TotalPhysical, AvailablePhysical, TotalPageFile, AvailablePageFile, TotalVirtual, AvailableVirtual, AvailableExtendedVirtual;
    }
    [DllImport("kernel32.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetSystemTimes(out FileTime idle, out FileTime kernel, out FileTime user);
    [DllImport("kernel32.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GlobalMemoryStatusEx(ref MemoryStatus status);
}
