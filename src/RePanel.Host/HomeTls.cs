using System.Net;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;

internal static class HomeTls
{
    internal static X509Certificate2 Issue(IPAddress ip, out byte[] publicRoot)
    {
        if (IPAddress.IsLoopback(ip)) throw new ArgumentException("Loopback");
        var now = DateTimeOffset.UtcNow;
        var start = now.AddMinutes(-5);
        var end = now.AddDays(90);
        // This signing key exists only while issuing this single server certificate.
        using var caKey = RSA.Create(3072);
        var ca = new CertificateRequest("CN=RePanel Home "+Convert.ToHexString(RandomNumberGenerator.GetBytes(6)),
            caKey, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        ca.CertificateExtensions.Add(new X509BasicConstraintsExtension(true,true,0,true));
        ca.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.KeyCertSign,true));
        ca.CertificateExtensions.Add(new X509SubjectKeyIdentifierExtension(ca.PublicKey,false));
        using var root = ca.CreateSelfSigned(start,end);
        publicRoot = root.RawData;
        using var key = RSA.Create(2048);
        var request = new CertificateRequest("CN=RePanel "+ip,key,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
        var san = new SubjectAlternativeNameBuilder();
        san.AddIpAddress(ip);
        request.CertificateExtensions.Add(san.Build());
        request.CertificateExtensions.Add(new X509BasicConstraintsExtension(false,false,0,true));
        request.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.DigitalSignature|X509KeyUsageFlags.KeyEncipherment,true));
        request.CertificateExtensions.Add(new X509EnhancedKeyUsageExtension(new OidCollection { new Oid("1.3.6.1.5.5.7.3.1") },false));
        using var signed = request.Create(root,start,end,RandomNumberGenerator.GetBytes(16));
        return signed.CopyWithPrivateKey(key);
    }

    internal static bool Valid(X509Certificate2 leaf, byte[] bytes, IPAddress ip)
    {
        if (!BrowserHttps.Matches(leaf,ip)) return false;
        using var root = X509CertificateLoader.LoadCertificate(bytes);
        using var chain = new X509Chain();
        chain.ChainPolicy.TrustMode = X509ChainTrustMode.CustomRootTrust;
        chain.ChainPolicy.CustomTrustStore.Add(root);
        chain.ChainPolicy.DisableCertificateDownloads = true;
        chain.ChainPolicy.RevocationMode = X509RevocationMode.NoCheck; // offline, disposable local issuer
        chain.ChainPolicy.ApplicationPolicy.Add(new Oid("1.3.6.1.5.5.7.3.1"));
        return chain.Build(leaf) && chain.ChainElements.Count==2;
    }

    internal static X509Certificate2 Get(IPAddress ip)
    {
        var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RePanel","Home",ip.ToString());
        Directory.CreateDirectory(dir);
        var path = Path.Combine(dir,"RePanel.crt");
        using var store = new X509Store(StoreName.My,StoreLocation.CurrentUser);
        store.Open(OpenFlags.ReadWrite);
        if (File.Exists(path))
        {
            var bytes = File.ReadAllBytes(path);
            X509Certificate2? selected = null;
            var cutoff = DateTime.UtcNow.AddHours(12);
            foreach (var cert in store.Certificates)
            {
                if (selected is null && cert.Subject=="CN=RePanel "+ip && cert.NotAfter.ToUniversalTime()>cutoff && Valid(cert,bytes,ip))
                    selected = cert;
                else
                    cert.Dispose();
            }
            if (selected is not null) return Report(selected,bytes);
        }
        using var fresh = Issue(ip,out var ca);
        if (!Valid(fresh,ca,ip)) throw new CryptographicException();
        var pfx = fresh.Export(X509ContentType.Pfx);
        try
        {
            var leaf = X509CertificateLoader.LoadPkcs12(pfx,(string?)null,
                X509KeyStorageFlags.UserKeySet|X509KeyStorageFlags.PersistKeySet);
            store.Add(leaf);
            File.WriteAllBytes(path,ca);
            return Report(leaf,ca);
        }
        finally { CryptographicOperations.ZeroMemory(pfx); }
    }

    static X509Certificate2 Report(X509Certificate2 cert,byte[] ca)
    {
        Console.WriteLine("REPANEL_HOME "+Convert.ToHexString(SHA256.HashData(ca)));
        return cert;
    }
}
