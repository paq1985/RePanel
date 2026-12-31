using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Options;

var bluetooth = args.Contains("--bluetooth");
var lan = bluetooth || args.Contains("--lan");
if (bluetooth && args.Contains("--lan"))
{
    Console.Error.WriteLine("Choose --bluetooth or --lan.");
    Environment.ExitCode = 2;
    return;
}
var port = 8765;
var portIndex = Array.IndexOf(args, "--port");
if (portIndex >= 0 && (portIndex + 1 >= args.Length || !int.TryParse(args[portIndex + 1], out port) || port is < 1024 or > 65535))
{
    Console.Error.WriteLine("Usage: RePanel [--lan | --bluetooth] [--port 8765]");
    return;
}

var addresses = Array.Empty<IPAddress>();
try { if (lan) addresses = NetworkInterface.GetAllNetworkInterfaces()
    .Where(n => n.OperationalStatus == OperationalStatus.Up)
    .Where(n => !bluetooth || NetworkPolicy.IsPan(n.Name,n.Description))
    .SelectMany(n => n.GetIPProperties().UnicastAddresses)
    .Select(a => a.Address)
    .Where(a => a.AddressFamily == AddressFamily.InterNetwork && NetworkPolicy.IsPrivate(a))
    .Distinct().ToArray(); }
catch (NetworkInformationException) { Console.WriteLine("Network interfaces unavailable. Local access only."); }
if (bluetooth && addresses.Length != 1)
{
    Console.Error.WriteLine(addresses.Length == 0
        ? "Nessuna rete Bluetooth PAN con IPv4 privato. Connetti il computer al tethering Bluetooth, poi riprova. Vedi BLUETOOTH.md."
        : "Piu indirizzi Bluetooth rilevati. Lascia attiva una sola connessione PAN e riprova.");
    Environment.ExitCode = 3;
    return;
}
var controls = OperatingSystem.IsWindows() && args.Contains("--controls");
var cert = Environment.GetEnvironmentVariable("REPANEL_PFX");
if (lan && (string.IsNullOrEmpty(cert) || !File.Exists(cert))) {
    Console.Error.WriteLine("HTTPS required: set REPANEL_PFX to a trusted server certificate file.");
    Environment.ExitCode=4;
    return;
}
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = Array.Empty<string>(), ContentRootPath = AppContext.BaseDirectory,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
});
builder.WebHost.ConfigureKestrel(options =>
{
    options.Listen(IPAddress.Loopback, port);
    if (lan)
        foreach (var address in addresses)
            options.Listen(address, port, endpoint => endpoint.UseHttps(cert!, Environment.GetEnvironmentVariable("REPANEL_PFX_PASSWORD")));
    options.Limits.MaxRequestBodySize = 4096;
    options.AddServerHeader = false;
});
builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole(o => o.SingleLine = true);
builder.Logging.SetMinimumLevel(LogLevel.Warning);
builder.Services.Configure<JsonOptions>(o => o.SerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase);
builder.Services.AddSignalR();
builder.Services.AddSingleton<PairingStore>();
builder.Services.AddSingleton<NotificationStore>();
builder.Services.AddSingleton<MetricsService>();
builder.Services.AddHostedService<MetricsService>(s => s.GetRequiredService<MetricsService>());
var app = builder.Build();
var pairing = app.Services.GetRequiredService<PairingStore>();
var notifications = app.Services.GetRequiredService<NotificationStore>();
var notifyKey = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
var allowedHosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "localhost", "127.0.0.1" };
if (lan)
    foreach (var address in addresses) allowedHosts.Add(address.ToString());

app.UseWebSockets();
app.Use(async (context, next) =>
{
    var req = context.Request;
    var res = context.Response;
    res.Headers["X-Content-Type-Options"] = "nosniff";
    res.Headers["X-Frame-Options"] = "DENY";
    res.Headers["Referrer-Policy"] = "no-referrer";
    res.Headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    res.Headers["Cache-Control"] = "no-store";
    if (!req.IsHttps && req.Host.Host is not ("localhost" or "127.0.0.1")) { res.StatusCode=403; return; }
    if (!allowedHosts.Contains(req.Host.Host) || (req.Host.Port ?? 80) != port ||
        !NetworkPolicy.IsAllowed(context.Connection.RemoteIpAddress, lan))
    {
        res.StatusCode = 403;
        return;
    }
    if (req.Path.StartsWithSegments("/api") && !HttpMethods.IsGet(req.Method))
    {
        var origin = req.Headers.Origin.ToString();
        if (!HttpMethods.IsPost(req.Method) ||
            req.Headers["X-RePanel-Request"] != "1" ||
            (origin.Length > 0 && !string.Equals(origin, $"{req.Scheme}://{req.Host}", StringComparison.OrdinalIgnoreCase)))
        {
            res.StatusCode = 403;
            return;
        }
    }
    if (req.Path.StartsWithSegments("/live") &&
        (!context.WebSockets.IsWebSocketRequest || !IsPaired(context) ||
         req.Headers.Origin.ToString() != $"{req.Scheme}://{req.Host}"))
    {
        res.StatusCode = 403;
        return;
    }
    await next();
});

app.MapHub<RefreshHub>("/live");
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/session", (HttpContext ctx) => Results.Ok(new { paired = IsPaired(ctx), version = "1.0.0-rc.2" }));
app.MapPost("/api/pair", (PairRequest request, HttpContext ctx) =>
{
    var result = pairing.TryPair(request.Code);
    if (result.Token is null)
        return Results.Json(new { error = result.Error }, statusCode: result.Error == "locked" ? 429 : 401);
    ctx.Response.Cookies.Append("repanel", result.Token, new CookieOptions
    {
        HttpOnly = true, SameSite = SameSiteMode.Strict, Secure = ctx.Request.IsHttps,
        Path = "/", MaxAge = TimeSpan.FromHours(24), IsEssential = true
    });
    return Results.Ok(new { paired = true });
});
app.MapGet("/api/status", (HttpContext ctx, MetricsService metrics) =>
{
    if (!IsPaired(ctx)) return Results.Unauthorized();
    return Results.Ok(new { metrics = metrics.Current, notifications = notifications.Snapshot(), commands = controls ? PcCommands.Available : Array.Empty<string>() });
});
app.MapPost("/api/unpair", (HttpContext ctx) =>
{
    if (ctx.Request.Cookies.TryGetValue("repanel", out var token)) pairing.Revoke(token);
    ctx.Response.Cookies.Delete("repanel", new CookieOptions { Path = "/" });
    return Results.Ok(new { paired = false });
});
app.MapPost("/api/command", (CommandRequest request, HttpContext ctx) =>
{
    if (!IsPaired(ctx)) return Results.Unauthorized();
    if (!controls) return Results.StatusCode(403);
    if (!PcCommands.Available.Contains(request.Action, StringComparer.Ordinal))
        return Results.BadRequest(new { error = "unsupported_command" });
    try
    {
        PcCommands.Execute(request.Action);
        return Results.Ok(new { ok = true });
    }
    catch (Exception ex) when (ex is System.ComponentModel.Win32Exception or InvalidOperationException)
    {
        return Results.Json(new { error = "command_failed" }, statusCode: 503);
    }
});
app.MapPost("/api/notify", (NotifyRequest request, HttpContext ctx) =>
{
    // Only programs on the PC with the separately generated secret may submit notices.
    if (ctx.Connection.RemoteIpAddress is not { } remote || !IPAddress.IsLoopback(remote) ||
        !FixedEquals(ctx.Request.Headers["X-RePanel-Notify-Key"], notifyKey))
        return Results.StatusCode(403);
    if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 100 ||
        request.Source is null || request.Source.Length > 40 || request.Message is null || request.Message.Length > 500)
        return Results.BadRequest(new { error = "invalid_notification" });
    notifications.Add(request.Source, request.Title, request.Message);
    return Results.Ok(new { ok = true });
});
app.MapGet("/api/health", () => Results.Ok(new { ok = true }));


bool IsPaired(HttpContext context) => context.Request.Cookies.TryGetValue("repanel", out var token) && pairing.IsValid(token);
static bool FixedEquals(string? actual, string expected) =>
    actual is not null && CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(actual), Encoding.UTF8.GetBytes(expected));

Console.WriteLine("\n  RePanel 1.0.0-rc.2 — your second screen, reimagined\n");
Console.WriteLine($"  On this PC: http://127.0.0.1:{port}");
if (lan)
{
    if (bluetooth) Console.WriteLine("  Bluetooth PAN | Apri sul dispositivo associato:");
    foreach (var address in addresses) Console.WriteLine($"  On your tablet: https://{address}:{port}");
    if (addresses.Length == 0) Console.WriteLine("  No compatible private IPv4 interface detected.");
    Console.WriteLine("  HTTPS on remote interfaces. Local loopback uses HTTP.");
}
else Console.WriteLine("  Start with --lan to connect another device.");
PrintPairCode();
Console.WriteLine($"  Local notification key: {notifyKey}");
Console.WriteLine("  Console: pair = new code | revoke = disconnect every device | Ctrl+C = exit");
var managed = args.Contains("--launcher") && Console.IsInputRedirected;
if (managed) app.Lifetime.ApplicationStarted.Register(() => Console.WriteLine("REPANEL_READY"));
if (managed || !Console.IsInputRedirected)
    _ = Task.Run(() =>
    {
        while (Console.ReadLine() is { } line)
        {
            if (managed && OperatingSystem.IsMacOS() && args.Contains("--mac-companion")
                && line.Length < 4096 && line.StartsWith("notice ", StringComparison.Ordinal))
            {
                try
                {
                    var n = System.Text.Json.JsonSerializer.Deserialize<NotifyRequest>(Convert.FromBase64String(line[7..]));
                    if (n?.Source is ("Mac" or "Calendario" or "Teams" or "Outlook") &&
                        n.Title is { Length: > 0 and <= 100 } title && n.Message == "")
                        notifications.Add(n.Source, title, "");
                }
                catch (Exception ex) when (ex is FormatException or System.Text.Json.JsonException) { }
                continue;
            }
            switch (line.Trim().ToLowerInvariant())
            {
                case "pair": PrintPairCode(); break;
                case "revoke": pairing.RevokeAll(); PrintPairCode(); Console.WriteLine("All sessions revoked."); break;
            }
        }
        if (managed) app.Lifetime.StopApplication();
    });
void PrintPairCode() => Console.WriteLine($"  Pairing code (valid 5 minutes, single use): {pairing.NewCode()}");
await app.RunAsync();

record PairRequest(string? Code);
record CommandRequest(string? Action);
record NotifyRequest(string? Source, string? Title, string? Message);

public static class NetworkPolicy
{
    public static bool IsPan(string name,string description) =>
        description.Contains("Bluetooth",StringComparison.OrdinalIgnoreCase) ||
        (OperatingSystem.IsLinux() && name.StartsWith("bnep",StringComparison.Ordinal)) ||
        description.Contains("BTHPAN",StringComparison.OrdinalIgnoreCase) ||
        (name.Contains("Bluetooth",StringComparison.OrdinalIgnoreCase) &&
         description.Contains("Personal Area Network",StringComparison.OrdinalIgnoreCase));
    public static bool IsPrivate(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();
        var b = address.GetAddressBytes();
        return b.Length == 4 && (b[0] == 10 || (b[0] == 172 && b[1] is >= 16 and <= 31) || (b[0] == 192 && b[1] == 168));
    }
    public static bool IsAllowed(IPAddress? remote, bool lan) => remote is not null && (IPAddress.IsLoopback(remote) || (lan && IsPrivate(remote)));
}

public sealed class RefreshHub : Microsoft.AspNetCore.SignalR.Hub { }
