using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Diagnostics;
using System.Threading.Tasks;

partial class Launcher {
    readonly Timer aiClock=new Timer{Interval=1200};
    readonly Stopwatch aiTime=Stopwatch.StartNew();
    BrowserState watch=new BrowserState();
    Label aiNote;
    bool watchChat,watchClaude,watchGemini,reading;
    string WatchFile(string site){return Path.Combine(prefs,site+".watch");}
    void ClearWatch(){
        var signal=watch.Reset();
        watch=new BrowserState();
        if(signal!=null && ready && host!=null){
            try{host.StandardInput.WriteLine(signal);}catch(IOException){}catch(InvalidOperationException){}
        }
    }
    void InitAi(){
        watchChat=File.Exists(WatchFile("ChatGPT"));
        watchClaude=File.Exists(WatchFile("Claude"));
        watchGemini=File.Exists(WatchFile("Gemini"));
        aiNote.Text=T("Per ricevere avvisi scegli Avvisi IA.","Choose AI alerts to get started.");
        aiClock.Tick+=async (s,e)=>{
            if(!ready||reading||(!watchChat&&!watchClaude&&!watchGemini))return;
            reading=true;var snapshot=watch;
            try{
                var result=await Task.Run(()=>BrowserWatch.Read(watchChat,watchClaude,watchGemini));
                if(snapshot!=watch||!ready||IsDisposed)return;
                var site=result==null?"":result.Item1;
                string signal=watch.Observe(site,result!=null&&result.Item2,aiTime.ElapsedMilliseconds);
                if(signal!=null)host.StandardInput.WriteLine(signal);
                aiNote.Text=result==null?T("Apri la chat in primo piano in Chrome o Edge.","Keep your chat in front in Chrome or Edge."):
                    site+(result.Item2?T(" · Risposta in corso"," · Responding"):T(" · Pagina rilevata"," · Page detected"));
            }catch(Exception){if(!IsDisposed){ClearWatch();aiNote.Text=T("Chat non rilevata. Prova con la scheda visibile.","Chat not detected. Keep the tab visible.");}}
            finally{reading=false;}
        };
        aiClock.Start();
    }
    static async Task<int> ConfigureAgent(string agent,string operation){
        try{
            return await Task.Run(()=>{
                using(var child=Process.Start(new ProcessStartInfo(Path.Combine(root,@"app\RePanel.exe"),"--ai-config "+agent+" "+operation){
                    UseShellExecute=false,CreateNoWindow=true,WorkingDirectory=root})){
                    if(child==null||!child.WaitForExit(15000))return 2;
                    return child.ExitCode;
                }
            });
        }catch{return 2;}
    }
    void ShowAi(){
        using(var form=new Form{Text=T("RePanel · Avvisi IA","RePanel · AI alerts"),BackColor=dark,ForeColor=Color.White,
            Font=Font,ClientSize=new Size(525,601),FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,StartPosition=FormStartPosition.CenterParent}){
            Action<string,int,int> label=(text,y,height)=>{
                var l=new Label{Text=text};l.SetBounds(22,y,480,height);form.Controls.Add(l);
            };
            label(T("Quali avvisi vuoi ricevere sul telefono?","Which alerts do you want on your phone?"),14,30);
            label(T("Chrome o Edge · Prova sperimentale. Con la chat in primo piano, RePanel verifica il sito e il pulsante di arresto. Non salva indirizzi o messaggi.","Chrome or Edge · Experimental. While your chat is in front, RePanel checks the site and stop button. No addresses or messages are stored."),48,70);
            label(T("App sul PC · Dopo l’attivazione riapri l’app e conferma eventuali richieste di autorizzazione.","Desktop apps · After enabling, reopen the app and confirm any permission requests."),264,54);
            Action<string,string,int,bool> row=(name,agent,y,browser)=>{
                label(name,y+8,30);
                var b=new Button{BackColor=mint,ForeColor=dark,FlatStyle=FlatStyle.Flat};
                b.SetBounds(330,y,168,39);form.Controls.Add(b);b.BringToFront();
                bool on=false;
                Action<int> show=code=>{
                    if(b.IsDisposed)return;
                    on=code==0;b.Enabled=code!=2;
                    b.Text=code==2?T("Non disponibile","Unavailable"):on?T("Disattiva","Turn off"):T("Attiva","Turn on");
                    b.BackColor=on?Color.LightGray:mint;
                };
                if(browser)show(File.Exists(WatchFile(agent))?0:1);
                else{
                    b.Text="…";b.Enabled=false;
                    form.Shown+=async (s,e)=>show(await ConfigureAgent(agent,"status"));
                }
                b.Click+=async(s,e)=>{
                    if(browser){
                        try{
                            Directory.CreateDirectory(prefs);
                            if(on)File.Delete(WatchFile(agent));else File.WriteAllText(WatchFile(agent),"1");
                            if(agent=="ChatGPT")watchChat=!on;else if(agent=="Claude")watchClaude=!on;else watchGemini=!on;
                            ClearWatch();show(on?1:0);
                            aiNote.Text=T("Avvisi aggiornati.","Alerts updated.");
                        }catch{MessageBox.Show(T("Impossibile salvare la scelta.","Could not save your choice."));}
                        return;
                    }
                    var question=on?T("Rimuovere il collegamento a RePanel?","Remove the RePanel integration?"):
                        T("RePanel aggiornerà le impostazioni personali di questa app per ricevere inizio e fine attività. Salverà una copia delle impostazioni esistenti. Tutti i pannelli collegati vedranno gli avvisi. Continuare?","RePanel will update personal settings for this app to report task start and end. Existing settings will be backed up. All paired devices will see the alerts. Continue?");
                    if(MessageBox.Show(form,question,name,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
                    b.Enabled=false;var result=await ConfigureAgent(agent,on?"disable":"enable");
                    if(form.IsDisposed)return;
                    show(result);
                    if(result==2)MessageBox.Show(form,T("Configurazione non riuscita. Non sostituire le impostazioni esistenti.","Setup failed. Do not overwrite existing settings."));
                };
            };
            row("ChatGPT","ChatGPT",119,true);row("Claude Web","Claude",165,true);row("Gemini","Gemini",211,true);
            row("Codex","Codex",319,false);row("Claude Code","Claude",365,false);row("Antigravity","Antigravity",411,false);
            label(T("Prova con una nuova domanda. Lascia la scheda visibile fino alla fine. Il test qui sotto verifica solo il collegamento al telefono.","Ask a new question and keep the tab visible until it ends. The test below checks only the phone connection."),461,64);
            var test=new Button{Text=ready?T("Invia avviso di prova","Send test alert"):T("Avvia il server per la prova","Start server to test"),Enabled=ready,BackColor=mint,ForeColor=dark,FlatStyle=FlatStyle.Flat};
            test.SetBounds(22,536,300,42);test.Click+=(s,e)=>{try{if(ready)host.StandardInput.WriteLine(T("ai-test-it","ai-test-en"));}catch(IOException){test.Enabled=false;}};
            var done=new Button{Text=T("Fine","Done"),DialogResult=DialogResult.OK,FlatStyle=FlatStyle.Flat};
            done.SetBounds(330,536,168,42);form.Controls.Add(test);form.Controls.Add(done);form.CancelButton=done;
            form.ShowDialog(this);
        }
    }
}
