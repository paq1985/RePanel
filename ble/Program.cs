using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.GenericAttributeProfile;
using Windows.Security.Cryptography;

// RePanel Direct Bluetooth BLE GATT Server (Windows 10/11)
// Bridges local loopback RePanel.Host metrics, notifications, and media commands over BLE.

var serviceUuid = new Guid("7b5c0001-9e3d-4a2b-8f1c-6a2d4e8f1000");
var metricsUuid = new Guid("7b5c0002-9e3d-4a2b-8f1c-6a2d4e8f1000");
var alertsUuid = new Guid("7b5c0003-9e3d-4a2b-8f1c-6a2d4e8f1000");
var authUuid = new Guid("7b5c0004-9e3d-4a2b-8f1c-6a2d4e8f1000");

int port = 8765;
int portIdx = Array.IndexOf(args, "--port");
if (portIdx >= 0 && portIdx + 1 < args.Length && int.TryParse(args[portIdx + 1], out int parsedPort) && parsedPort is >= 1024 and <= 65535)
    port = parsedPort;

var adapter = await BluetoothAdapter.GetDefaultAsync();
if (adapter is null || !adapter.IsLowEnergySupported || !adapter.IsPeripheralRoleSupported)
{
    Console.WriteLine("REPANEL_BLE_UNSUPPORTED");
    Console.Error.WriteLine("Bluetooth Low Energy peripheral mode is not supported by this adapter.");
    Environment.ExitCode = 5;
    return;
}

var result = await GattServiceProvider.CreateAsync(serviceUuid);
if (result.Error != BluetoothError.Success || result.ServiceProvider is null)
{
    Console.WriteLine("REPANEL_BLE_UNSUPPORTED");
    Console.Error.WriteLine($"Could not create BLE GATT service: {result.Error}");
    Environment.ExitCode = 5;
    return;
}

var provider = result.ServiceProvider;
var metricsCharResult = await provider.Service.CreateCharacteristicAsync(metricsUuid, new GattLocalCharacteristicParameters
{
    CharacteristicProperties = GattCharacteristicProperties.Read | GattCharacteristicProperties.Notify,
    ReadProtectionLevel = GattProtectionLevel.Plain,
    UserDescription = "RePanel Metrics"
});
var alertsCharResult = await provider.Service.CreateCharacteristicAsync(alertsUuid, new GattLocalCharacteristicParameters
{
    CharacteristicProperties = GattCharacteristicProperties.Read | GattCharacteristicProperties.Notify,
    ReadProtectionLevel = GattProtectionLevel.Plain,
    UserDescription = "RePanel Alerts"
});
var authCharResult = await provider.Service.CreateCharacteristicAsync(authUuid, new GattLocalCharacteristicParameters
{
    CharacteristicProperties = GattCharacteristicProperties.Read | GattCharacteristicProperties.Write | GattCharacteristicProperties.WriteWithoutResponse,
    ReadProtectionLevel = GattProtectionLevel.Plain,
    WriteProtectionLevel = GattProtectionLevel.Plain,
    UserDescription = "RePanel PIN & Control"
});

if (metricsCharResult.Error != BluetoothError.Success || alertsCharResult.Error != BluetoothError.Success || authCharResult.Error != BluetoothError.Success)
{
    Console.WriteLine("REPANEL_BLE_ERROR");
    Environment.ExitCode = 6;
    return;
}

var metricsChar = metricsCharResult.Characteristic;
var alertsChar = alertsCharResult.Characteristic;
var authChar = authCharResult.Characteristic;

object gate = new();
string blePin = RandomNumberGenerator.GetInt32(100_000_000).ToString("D8");
DateTimeOffset pinExpiry = DateTimeOffset.UtcNow.AddMinutes(5);
int failures = 0;
bool unlocked = false;
string latestMetricsJson = "{\"locked\":true}";
string latestAlertJson = "{\"locked\":true}";
long lastAlertId = 0;

string NewBlePin()
{
    lock (gate)
    {
        blePin = RandomNumberGenerator.GetInt32(100_000_000).ToString("D8");
        pinExpiry = DateTimeOffset.UtcNow.AddMinutes(5);
        failures = 0;
        return blePin;
    }
}

bool TryUnlock(string candidate)
{
    lock (gate)
    {
        if (failures >= 8) return false;
        if (DateTimeOffset.UtcNow >= pinExpiry) return false;
        if (candidate.Length != 8 || !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(candidate), Encoding.UTF8.GetBytes(blePin)))
        {
            failures++;
            return false;
        }
        unlocked = true;
        failures = 0;
        return true;
    }
}

string AuthStateJson()
{
    lock (gate)
    {
        if (unlocked) return "{\"paired\":true}";
        if (failures >= 8) return "{\"paired\":false,\"error\":\"locked\"}";
        if (DateTimeOffset.UtcNow >= pinExpiry) return "{\"paired\":false,\"error\":\"expired\"}";
        return "{\"paired\":false}";
    }
}

var cookies = new CookieContainer();
using var http = new HttpClient(new HttpClientHandler { CookieContainer = cookies, AllowAutoRedirect = false })
{
    BaseAddress = new Uri($"http://127.0.0.1:{port}/"),
    Timeout = TimeSpan.FromSeconds(4)
};

async Task<bool> PairHostAsync(string hostPin)
{
    try
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "api/pair")
        {
            Content = new StringContent(JsonSerializer.Serialize(new { code = hostPin }), Encoding.UTF8, "application/json")
        };
        req.Headers.Add("X-RePanel-Request", "1");
        using var res = await http.SendAsync(req);
        return res.IsSuccessStatusCode;
    }
    catch { return false; }
}

async Task ForwardCommandAsync(string action)
{
    try
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "api/command")
        {
            Content = new StringContent(JsonSerializer.Serialize(new { action }), Encoding.UTF8, "application/json")
        };
        req.Headers.Add("X-RePanel-Request", "1");
        using var _ = await http.SendAsync(req);
    }
    catch { }
}

metricsChar.ReadRequested += async (_, e) =>
{
    using var deferral = e.GetDeferral();
    var req = await e.GetRequestAsync();
    if (req is null) return;
    string payload;
    lock (gate) payload = unlocked ? latestMetricsJson : "{\"locked\":true}";
    req.RespondWithValue(CryptographicBuffer.ConvertStringToBinary(payload, BinaryStringEncoding.Utf8));
};

alertsChar.ReadRequested += async (_, e) =>
{
    using var deferral = e.GetDeferral();
    var req = await e.GetRequestAsync();
    if (req is null) return;
    string payload;
    lock (gate) payload = unlocked ? latestAlertJson : "{\"locked\":true}";
    req.RespondWithValue(CryptographicBuffer.ConvertStringToBinary(payload, BinaryStringEncoding.Utf8));
};

authChar.ReadRequested += async (_, e) =>
{
    using var deferral = e.GetDeferral();
    var req = await e.GetRequestAsync();
    if (req is null) return;
    req.RespondWithValue(CryptographicBuffer.ConvertStringToBinary(AuthStateJson(), BinaryStringEncoding.Utf8));
};

authChar.WriteRequested += async (sender, e) =>
{
    using var deferral = e.GetDeferral();
    var req = await e.GetRequestAsync();
    if (req is null) return;
    var text = CryptographicBuffer.ConvertBinaryToString(BinaryStringEncoding.Utf8, req.Value).Trim();
    if (text.StartsWith("PIN:", StringComparison.Ordinal))
    {
        if (TryUnlock(text[4..]))
            Console.WriteLine("REPANEL_BLE_PAIRED");
    }
    else if (text.StartsWith("CMD:", StringComparison.Ordinal))
    {
        bool ok;
        lock (gate) ok = unlocked;
        if (ok)
        {
            var action = text[4..];
            if (action is "previous" or "playPause" or "next" or "volumeDown" or "mute" or "volumeUp")
                await ForwardCommandAsync(action);
        }
    }
    if (req.Option == GattWriteOption.WriteWithResponse)
        req.Respond();
};

provider.StartAdvertising(new GattServiceProviderAdvertisingParameters
{
    IsDiscoverable = true,
    IsConnectable = true
});

Console.WriteLine("REPANEL_BLE_PIN " + blePin);
Console.WriteLine("REPANEL_BLE_READY");

using var cts = new CancellationTokenSource();
Console.CancelKeyPress += (_, e) => { e.Cancel = true; cts.Cancel(); };

var stdinTask = Task.Run(async () =>
{
    while (await Console.In.ReadLineAsync() is { } line)
    {
        line = line.Trim();
        if (line.StartsWith("host-pin ", StringComparison.Ordinal) && line.Length == 17)
        {
            await PairHostAsync(line[9..]);
        }
        else if (line.Equals("pair", StringComparison.OrdinalIgnoreCase))
        {
            Console.WriteLine("REPANEL_BLE_PIN " + NewBlePin());
        }
        else if (line.Equals("revoke", StringComparison.OrdinalIgnoreCase))
        {
            lock (gate) { unlocked = false; latestMetricsJson = "{\"locked\":true}"; latestAlertJson = "{\"locked\":true}"; }
            Console.WriteLine("REPANEL_BLE_PIN " + NewBlePin());
        }
    }
    cts.Cancel();
});

static string Clip(string? value, int max)
{
    if (string.IsNullOrEmpty(value)) return "";
    return value.Length <= max ? value : value[..max];
}

try
{
    using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
    while (await timer.WaitForNextTickAsync(cts.Token))
    {
        bool isUnlocked;
        lock (gate) isUnlocked = unlocked;
        if (!isUnlocked) continue;

        try
        {
            using var res = await http.GetAsync("api/status", cts.Token);
            if (!res.IsSuccessStatusCode) continue;
            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(cts.Token));
            var root = doc.RootElement;

            if (root.TryGetProperty("metrics", out var m))
            {
                var compact = JsonSerializer.Serialize(new
                {
                    h = Clip(m.TryGetProperty("host", out var h) ? h.GetString() : "", 24),
                    c = m.TryGetProperty("cpu", out var cpu) && cpu.ValueKind == JsonValueKind.Number ? Math.Round(cpu.GetDouble(), 1) : (double?)null,
                    m = m.TryGetProperty("memory", out var mem) && mem.ValueKind == JsonValueKind.Number ? Math.Round(mem.GetDouble(), 1) : (double?)null,
                    mu = m.TryGetProperty("memoryUsedGb", out var mu) && mu.ValueKind == JsonValueKind.Number ? Math.Round(mu.GetDouble(), 1) : (double?)null,
                    mt = m.TryGetProperty("memoryTotalGb", out var mt) && mt.ValueKind == JsonValueKind.Number ? Math.Round(mt.GetDouble(), 1) : (double?)null,
                    d = m.TryGetProperty("disk", out var d) && d.ValueKind == JsonValueKind.Number ? Math.Round(d.GetDouble(), 1) : (double?)null,
                    u = m.TryGetProperty("uptimeSeconds", out var u) && u.ValueKind == JsonValueKind.Number ? u.GetInt64() : 0L
                });
                lock (gate) latestMetricsJson = compact;
                if (metricsChar.SubscribedClients.Count > 0)
                    await metricsChar.NotifyValueAsync(CryptographicBuffer.ConvertStringToBinary(compact, BinaryStringEncoding.Utf8));
            }

            if (root.TryGetProperty("notifications", out var notes) && notes.ValueKind == JsonValueKind.Array && notes.GetArrayLength() > 0)
            {
                var newest = notes[0];
                long id = newest.TryGetProperty("id", out var idEl) && idEl.ValueKind == JsonValueKind.Number ? idEl.GetInt64() : 0;
                if (id > lastAlertId)
                {
                    lastAlertId = id;
                    var compactAlert = JsonSerializer.Serialize(new
                    {
                        id,
                        s = Clip(newest.TryGetProperty("source", out var s) ? s.GetString() : "", 24),
                        t = Clip(newest.TryGetProperty("title", out var t) ? t.GetString() : "", 64),
                        m = Clip(newest.TryGetProperty("message", out var msg) ? msg.GetString() : "", 72)
                    });
                    lock (gate) latestAlertJson = compactAlert;
                    if (alertsChar.SubscribedClients.Count > 0)
                        await alertsChar.NotifyValueAsync(CryptographicBuffer.ConvertStringToBinary(compactAlert, BinaryStringEncoding.Utf8));
                }
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException or IOException) { }
    }
}
catch (OperationCanceledException) { }
finally
{
    try { provider.StopAdvertising(); } catch { }
}
