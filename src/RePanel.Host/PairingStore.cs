using System.Security.Cryptography;
using System.Text;

public sealed class PairingStore
{
    private readonly object gate = new();
    private readonly TimeProvider clock;
    private readonly Dictionary<string, DateTimeOffset> sessions = new(StringComparer.Ordinal);
    private string? code, ticket;
    private DateTimeOffset ticketExpiry;
    public string? NewTicket()
    {
        lock(gate)
        {
            if(code==null || failures>=8 || clock.GetUtcNow()>=expiry)return null;
            ticketExpiry=clock.GetUtcNow().AddSeconds(90);
            ticket=Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
            return ticket;
        }
    }
    private DateTimeOffset expiry;
    private int failures;

    public PairingStore() : this(TimeProvider.System) { }
    public PairingStore(TimeProvider clock) => this.clock = clock;

    public string NewCode()
    {
        lock (gate)
        {
            code = RandomNumberGenerator.GetInt32(100_000_000).ToString("D8");
            expiry = clock.GetUtcNow().AddMinutes(5);
            ticket=null;
            failures = 0;
            return code;
        }
    }

    public (string? Token, string? Error) TryPair(string? candidate, bool scan=false)
    {
        lock (gate)
        {
            if (failures >= 8) return (null, "locked");
            if (code is null || clock.GetUtcNow() >= expiry) return (null, "expired");
            if(scan)
            {
                if(ticket==null || clock.GetUtcNow()>=ticketExpiry || candidate?.Length!=48 ||
                   !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(candidate),Encoding.ASCII.GetBytes(ticket)))
                    return (null,"expired");
            }
            else if (candidate is null || candidate.Length != 8 ||
                !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(candidate), Encoding.UTF8.GetBytes(code)))
            {
                failures++;
                return (null, "invalid");
            }
            RemoveExpired();
            if (sessions.Count >= 12) return (null, "locked");
            ticket = code = null;
            var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
            sessions[token] = clock.GetUtcNow().AddHours(24);
            return (token, null);
        }
    }
    public bool IsValid(string token)
    {
        lock (gate) { RemoveExpired(); return sessions.ContainsKey(token); }
    }
    public void Revoke(string token) { lock (gate) sessions.Remove(token); }
    public void RevokeAll() { lock (gate) { sessions.Clear(); ticket = code = null; } }
    private void RemoveExpired()
    {
        var now = clock.GetUtcNow();
        foreach (var token in sessions.Where(s => s.Value <= now).Select(s => s.Key).ToArray())
            sessions.Remove(token);
    }
}
