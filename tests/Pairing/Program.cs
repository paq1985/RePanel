using System.Net;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
var clock=new TestClock();
var store=new PairingStore(clock);
void Check(bool ok){if(!ok)throw new Exception("Pairing check failed");}
var pin=store.NewCode();
var qr=store.NewTicket();
Check(qr?.Length==48);
Check(store.TryPair(qr,true).Token!=null);
Check(store.TryPair(qr,true).Token==null);
Check(store.TryPair(pin).Token==null);
pin=store.NewCode();
qr=store.NewTicket();
clock.Now=clock.Now.AddSeconds(90);
Check(store.TryPair(qr,true).Token==null);
Check(store.TryPair(pin).Token!=null);
store.NewCode();
qr=store.NewTicket();
store.NewCode();
Check(store.TryPair(qr,true).Token==null);
qr=store.NewTicket();
store.RevokeAll();
Check(store.TryPair(qr,true).Token==null);
Console.WriteLine("Pairing ticket tests passed");
var address=IPAddress.Parse("192.168.10.11");
using var key=RSA.Create(2048);
var request=new CertificateRequest("CN=RePanel Test",key,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
var san=new SubjectAlternativeNameBuilder();
san.AddIpAddress(address);
request.CertificateExtensions.Add(san.Build());
var now=DateTimeOffset.UtcNow;
using var cert=request.CreateSelfSigned(now.AddMinutes(-1),now.AddMinutes(10));
Check(BrowserHttps.Matches(cert,address));
Check(!BrowserHttps.Matches(cert,IPAddress.Parse("192.168.10.12")));
using var expired=request.CreateSelfSigned(now.AddDays(-2),now.AddDays(-1));
Check(!BrowserHttps.Matches(expired,address));
using var publicOnly=X509CertificateLoader.LoadCertificate(cert.RawData);
Check(!BrowserHttps.Matches(publicOnly,address));
Console.WriteLine("HTTPS certificate selection tests passed");
using var home = HomeTls.Issue(address,out var caBytes);
Check(HomeTls.Valid(home,caBytes,address));
Check(!HomeTls.Valid(home,caBytes,IPAddress.Loopback));
using var issuer = X509CertificateLoader.LoadCertificate(caBytes);
Check(!issuer.HasPrivateKey);
Console.WriteLine("Home TLS tests passed");
var notices=new NotificationStore();
foreach(var source in new[]{"Codex","Claude","ChatGPT","Gemini","Antigravity"}){
    var evt=new AiEvent(source,"123abc456def","running");
    Check(evt.Valid());
    evt.Post(notices);evt.Post(notices);
    var complete=evt with {State="done"};
    complete.Post(notices);complete.Post(notices);
}
Check(notices.Snapshot().Length==10);
Check(!new AiEvent("unknown","123abc456def","running").Valid());
Console.WriteLine("AI start, deduplication and end passed");
Check(BrowserState.Site("chatgpt.com/c/abc")=="ChatGPT");
Check(BrowserState.Site("https://claude.ai/chat/1")=="Claude");
Check(BrowserState.Site("https://gemini.google.com/app/123")=="Gemini");
Check(BrowserState.Site("https://antigravity.google/app")=="Antigravity");
Check(BrowserState.Site("https://remote.antigravity.google/chat")=="Antigravity");
Check(BrowserState.Site("https://chatgpt.com.example.org/")=="");
Check(BrowserState.Site("https://gemini.google.com.example.org/")=="");
Check(BrowserState.Site("https://antigravity.google.example.org/")=="");
Check(BrowserState.Site("http://claude.ai/")=="");
var watch=new BrowserState();
string startSignal=watch.Observe("ChatGPT",true,0)!;
Check(startSignal.EndsWith(" running"));
Check(watch.Observe("ChatGPT",true,1000)==null);
Check(watch.Observe("ChatGPT",false,2000)==null);
Check(watch.Observe("ChatGPT",false,4000)==startSignal.Replace(" running"," done"));
Check(watch.Observe("ChatGPT",true,5000)!.EndsWith(" running"));
Check(watch.Observe("",false,6000)!.EndsWith(" lost"));
var testFolder=Directory.CreateTempSubdirectory("rp-test-");
try{
    var exe=Path.Combine(testFolder.FullName,"RePanel.exe");
    foreach(var tool in new[]{"Codex","Claude","Antigravity"}){
        var config=Path.Combine(testFolder.FullName,tool+".json");
        var sample="""{"other":true,"hooks":{"Stop":[{"hooks":[{"type":"command","command":"other"}]}]}}""";
        File.WriteAllText(config,sample);
        Check(AgentSetup.Change(tool,"status",config,exe)==1);
        Check(AgentSetup.Change(tool,"enable",config,exe)==0);
        Check(AgentSetup.Change(tool,"status",config,exe)==0);
        var once=File.ReadAllText(config);
        Check(AgentSetup.Change(tool,"enable",config,exe)==0 && File.ReadAllText(config)==once);
        Check(AgentSetup.Change(tool,"disable",config,exe)==1);
        Check(System.Text.Json.Nodes.JsonNode.DeepEquals(System.Text.Json.Nodes.JsonNode.Parse(sample),System.Text.Json.Nodes.JsonNode.Parse(File.ReadAllText(config))));
        Check(Directory.GetFiles(testFolder.FullName,tool+".json.*.bak").Length==2);
    }
}finally{testFolder.Delete(true);}
Console.WriteLine("AI setup / browser tests passed");
sealed class TestClock:TimeProvider
{
    public DateTimeOffset Now=DateTimeOffset.UnixEpoch;
    public override DateTimeOffset GetUtcNow()=>Now;
}
