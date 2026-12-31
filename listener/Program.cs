using System.Net.Http;
using Windows.UI.Notifications;
using Windows.UI.Notifications.Management;
using System.Net.Http.Json;

static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new MonitorForm());
    }
}

sealed class MonitorForm : Form
{
    readonly TextBox key = new() { Width=410, UseSystemPasswordChar=true };
    readonly CheckBox preview = new() { Text="Includi titolo e testo (tutti i pannelli)", AutoSize=true };
    readonly Button start = new() { Text="Attiva avvisi", AutoSize=true };
    readonly Label status = new() { Width=420, Height=85, Text="In attesa di autorizzazione" };
    readonly HttpClient http = new(new HttpClientHandler { AllowAutoRedirect=false, UseProxy=false })
        { Timeout=TimeSpan.FromSeconds(4) };
    readonly CancellationTokenSource stop = new();
    public MonitorForm()
    {
        Text="RePanel • Notifiche Windows";
        ClientSize=new Size(460,360);
        var flow=new FlowLayoutPanel { Dock=DockStyle.Fill, Padding=new Padding(14), FlowDirection=FlowDirection.TopDown };
        flow.Controls.Add(new Label { Width=420, Height=80, Text="Incolla la Local notification key della console RePanel. Windows richiede accesso alle notifiche. Per impostazione predefinita invia solo il nome di ogni app a tutti i pannelli collegati. Chiudi questa finestra per interrompere." });
        flow.Controls.Add(key); flow.Controls.Add(preview); flow.Controls.Add(start); flow.Controls.Add(status); Controls.Add(flow);
        start.Click+=async (_,_)=>await Listen();
        FormClosing+=(_,_)=>stop.Cancel();
    }
    async Task Listen()
    {
        var secret=key.Text.Trim();
        if(secret.Length!=64 || !secret.All(Uri.IsHexDigit)){status.Text="Controlla la chiave di 64 caratteri.";return;}
        bool details=preview.Checked;
        if(details && MessageBox.Show("Titoli e testi di tutte le app, anche codici e dati privati, saranno visibili a tutti i pannelli . Continuare?", "Privacy", MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
        preview.Enabled=false; start.Enabled=false; key.Clear();
        try
        {
            var listener=UserNotificationListener.Current;
            if(await listener.RequestAccessAsync()!=UserNotificationListenerAccessStatus.Allowed)
            {status.Text="Accesso negato. Verifica le autorizzazioni di Windows.";return;}
            var seen=new HashSet<(uint,long)>();
            var first=true;
            var count=0;
            async Task Send(string source,string title,string message="")
            {
                using var req=new HttpRequestMessage(HttpMethod.Post,"http://127.0.0.1:8765/api/notify");
                req.Headers.Add("X-RePanel-Request","1");
                req.Headers.Add("X-RePanel-Notify-Key",secret);
                req.Content=JsonContent.Create(new { source,title,message });
                using var result=await http.SendAsync(req,stop.Token);
                result.EnsureSuccessStatusCode();
            }
            await Send("RePanel","Monitor Windows attivo");
            while(!stop.IsCancellationRequested)
            {
                if(listener.GetAccessStatus()!=UserNotificationListenerAccessStatus.Allowed)
                {status.Text="Accesso revocato.";return;}
                var list=await listener.GetNotificationsAsync(NotificationKinds.Toast);
                var current=new HashSet<(uint,long)>();
                foreach(var n in list.OrderBy(x=>x.CreationTime))
                {
                    var id=(n.Id,n.CreationTime.UtcTicks);
                    if(!current.Add(id)||first||seen.Contains(id))continue;
                    string source="Windows", title="Nuova notifica", message="";
                    try {
                        var name=n.AppInfo?.DisplayInfo?.DisplayName;
                        if(!string.IsNullOrWhiteSpace(name))source=name;
                        if(details){
                            var binding=n.Notification.Visual.GetBinding(KnownNotificationBindings.ToastGeneric);
                            if(binding!=null){
                                var texts=binding.GetTextElements().Select(t=>t.Text).Where(t=>!string.IsNullOrWhiteSpace(t)).ToArray();
                                if(texts.Length>0)title=texts[0];
                                message=string.Join(" ",texts.Skip(1));
                            }
                        }
                    } catch(System.Runtime.InteropServices.COMException) { }
                    static string Clip(string value,int length) => value.Length<=length ? value :
                        value[..(char.IsHighSurrogate(value[length-1]) ? length-1 : length)];
                    await Send(Clip(source,40),Clip(title,100),Clip(message,500));
                    count++;
                }
                first=false; seen=current;
                status.Text=$"Monitor attivo • {count} avvisi inviati";
                await Task.Delay(1000,stop.Token);
            }
        }
        catch(Exception) when(stop.IsCancellationRequested) {}
        catch(Exception ex){status.Text="Monitor fermo. Controlla permessi, server e chiave. "+ex.GetType().Name;}
        finally { if(!IsDisposed){start.Enabled=true;preview.Enabled=true;} }
    }
}
