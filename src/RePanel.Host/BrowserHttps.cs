using System.Net;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;

internal static class BrowserHttps
{
    const string ServerAuth = "1.3.6.1.5.5.7.3.1";

    internal static bool Matches(X509Certificate2 certificate, IPAddress address)
    {
        var now = DateTime.UtcNow;
        return certificate.HasPrivateKey &&
            certificate.NotBefore.ToUniversalTime() <= now && now < certificate.NotAfter.ToUniversalTime() &&
            !certificate.Extensions.OfType<X509BasicConstraintsExtension>().Any(ext => ext.CertificateAuthority) &&
            certificate.MatchesHostname(address.ToString(), false, false);
    }

    private static bool TrustedServer(X509Certificate2 certificate)
    {
        if (!certificate.Extensions.OfType<X509EnhancedKeyUsageExtension>()
            .Any(ext => ext.EnhancedKeyUsages.Cast<Oid>().Any(oid => oid.Value == ServerAuth))) return false;
        using var chain = new X509Chain();
        chain.ChainPolicy.ApplicationPolicy.Add(new Oid(ServerAuth));
        chain.ChainPolicy.DisableCertificateDownloads = true;
        chain.ChainPolicy.RevocationMode = X509RevocationMode.Offline;
        chain.ChainPolicy.RevocationFlag = X509RevocationFlag.ExcludeRoot;
        return chain.Build(certificate);
    }

    internal static Dictionary<IPAddress,X509Certificate2> Select(IPAddress[] addresses, string? configured, string? password)
    {
        var result = new Dictionary<IPAddress,X509Certificate2>();
        if (addresses.Length == 0) return result;
        if (!string.IsNullOrWhiteSpace(configured))
        {
            // An explicitly provisioned certificate remains authoritative.
            var cert = X509CertificateLoader.LoadPkcs12FromFile(configured,password);
            foreach (var ip in addresses)
                if (Matches(cert,ip)) result[ip]=cert;
            if (result.Count==0)cert.Dispose();
            return result;
        }
        using var store = new X509Store(StoreName.My, StoreLocation.CurrentUser);
        store.Open(OpenFlags.ReadOnly | OpenFlags.OpenExistingOnly);
        var enumerated = new List<X509Certificate2>();
        foreach (var cert in store.Certificates)
        {
            enumerated.Add(cert);
            try
            {
                var candidates=addresses.Where(ip=>Matches(cert,ip) &&
                    (!result.TryGetValue(ip,out var old) || old.NotAfter<cert.NotAfter)).ToArray();
                if (candidates.Length>0 && TrustedServer(cert))
                    foreach(var ip in candidates)result[ip]=cert;
            }
            catch(CryptographicException) { /* Skip unusable entries. */ }
        }
        var kept = new HashSet<X509Certificate2>(result.Values);
        foreach (var cert in enumerated)
            if (!kept.Contains(cert)) cert.Dispose();
        return result;
    }
}
