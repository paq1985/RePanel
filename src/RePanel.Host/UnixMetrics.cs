using System.Globalization;
using System.Runtime.InteropServices;

internal static class UnixMetrics
{
    internal readonly record struct Sample(ulong Idle, ulong Ticks, ulong Available, ulong Physical);

    internal static Sample? Read()
    {
        try
        {
            if (OperatingSystem.IsLinux()) return Linux();
            if (OperatingSystem.IsMacOS()) return Darwin.Read();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or FormatException
            or OverflowException or DllNotFoundException or EntryPointNotFoundException) { }
        return null;
    }

    private static Sample? Linux()
    {
        var line = File.ReadLines("/proc/stat").FirstOrDefault();
        if (line is null || !line.StartsWith("cpu ", StringComparison.Ordinal)) return null;
        // Guest time is already counted in user and nice. Exclude guest fields.
        var ticks = line.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Skip(1).Take(8).Select(v => ulong.Parse(v, CultureInfo.InvariantCulture)).ToArray();
        if (ticks.Length < 5) return null;
        ulong total = 0, available = 0;
        foreach (var row in File.ReadLines("/proc/meminfo"))
        {
            if (row.StartsWith("MemTotal:", StringComparison.Ordinal)) total = Kb(row);
            else if (row.StartsWith("MemAvailable:", StringComparison.Ordinal)) available = Kb(row);
            if (total > 0 && available > 0) break;
        }
        static ulong Kb(string s) => ulong.Parse(s.Split(' ', StringSplitOptions.RemoveEmptyEntries)[1], CultureInfo.InvariantCulture) * 1024;
        return new Sample(ticks[3] + ticks[4], ticks.Aggregate(0UL, (sum, n) => sum + n), available, total);
    }

    private static class Darwin
    {
        const string SystemLib = "/usr/lib/libSystem.B.dylib";
        [DllImport(SystemLib)] static extern uint mach_host_self();
        [DllImport(SystemLib)] static extern int host_statistics(uint host, int flavor, [Out] uint[] data, ref uint count);
        [DllImport(SystemLib)] static extern int sysctlbyname(string name, out ulong value, ref nuint size, IntPtr newValue, nuint length);
        static readonly uint Host = mach_host_self();

        public static Sample? Read()
        {
            // Mach HOST_CPU_LOAD_INFO and HOST_VM_INFO use counters in natural_t units.
            uint cpuCount = 4, vmCount = 32;
            var cpu = new uint[4];
            var vm = new uint[32];
            nuint size = sizeof(ulong);
            if (host_statistics(Host, 3, cpu, ref cpuCount) != 0 || cpuCount < 4 ||
                host_statistics(Host, 2, vm, ref vmCount) != 0 || vmCount < 3 ||
                sysctlbyname("hw.memsize", out var physical, ref size, IntPtr.Zero, 0) != 0) return null;
            // Free and inactive pages approximate reclaimable RAM, not memory pressure.
            var available = ((ulong)vm[0] + vm[2]) * (ulong)Environment.SystemPageSize;
            return new Sample(cpu[2], (ulong)cpu[0] + cpu[1] + cpu[2] + cpu[3], available, physical);
        }
    }
}
