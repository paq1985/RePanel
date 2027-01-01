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
    bool watchChat,watchClaude,watchGemini,watchAntigravity,watchCodex,reading;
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
        watchAntigravity=File.Exists(WatchFile("Antigravity"));
        watchCodex=File.Exists(WatchFile("Codex"));
        aiNote.Text=T("Per ricevere avvisi scegli Avvisi IA.","Choose AI alerts to get started.");
        aiClock.Tick+=async (s,e)=>{
            if(!ready||reading||(!watchChat&&!watchClaude&&!watchGemini&&!watchAntigravity&&!watchCodex))return;
            reading=true;var snapshot=watch;
            try{
                var result=await Task.Run(()=>BrowserWatch.Read(watchChat,watchClaude,watchGemini,watchAntigravity,watchCodex));
                if(snapshot!=watch||!ready||IsDisposed)return;
                var site=result==null?"":result.Item1;
                string signal=watch.Observe(site,result!=null&&result.Item2,aiTime.ElapsedMilliseconds);
                if(signal!=null)host.StandardInput.WriteLine(signal);
                aiNote.Text=result==null?T("Apri la chat o l’app IA in primo piano.","Keep your AI chat or app in front."):
                    site+(result.Item2?T(" · Risposta in corso"," · Responding"):T(" · Pagina rilevata"," · Window detected"));
            }catch(Exception){if(!IsDisposed){ClearWatch();aiNote.Text=T("Chat non rilevata. Prova con la finestra visibile.","Chat not detected. Keep the window visible.");}}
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
            Font=Font,ClientSize=new Size(525,655),FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,StartPosition=FormStartPosition.CenterParent}){
            Action<string,int,int> label=(text,y,height)=>{
                var l=new Label{Text=text};l.SetBounds(22,y,480,height);form.Controls.Add(l);
            };
            label(T("Quali avvisi vuoi ricevere sul telefono?","Which alerts do you want on your phone?"),14,28);
            label(T("Browser (Chrome/Edge) e finestre app · Con la chat in primo piano, RePanel rileva solo il pulsante di arresto. Nessun testo salvato.","Browser (Chrome/Edge) & desktop windows · While in front, RePanel checks only the stop button. No text is stored."),46,56);
            label(T("Hook locali (CLI/IDE) · Dopo l’attivazione riapri l’app. Su Codex approva gli hook con /hooks o Settings > Hooks.","Local hooks (CLI/IDE) · Reopen the app after enabling. In Codex, trust hooks via /hooks or Settings > Hooks."),298,54);
            Action<string,string,int,bool> row=(name,agent,y,browser)=>{
                label(name,y+8,28);
                var b=new Button{BackColor=mint,ForeColor=dark,FlatStyle=FlatStyle.Flat,Cursor=Cursors.Hand};
                b.FlatAppearance.BorderSize=0;
                b.SetBounds(330,y,168,37);form.Controls.Add(b);b.BringToFront();
                bool on=false;
                Action<int> show=code=>{
                    if(b.IsDisposed)return;
                    on=code==0;b.Enabled=code!=2;
                    b.Text=code==2?T("Non disponibile","Unavailable"):on?T("Disattiva","Turn off"):T("Attiva","Turn on");
                    b.BackColor=on?Color.FromArgb(44,64,78):mint;
                    b.ForeColor=on?Color.White:dark;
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
                            if(agent=="ChatGPT")watchChat=!on;
                            else if(agent=="Claude")watchClaude=!on;
                            else if(agent=="Gemini")watchGemini=!on;
                            else if(agent=="Antigravity")watchAntigravity=!on;
                            else if(agent=="Codex")watchCodex=!on;
                            ClearWatch();show(on?1:0);
                            aiNote.Text=T("Avvisi aggiornati.","Alerts updated.");
                        }catch{MessageBox.Show(T("Impossibile salvare la scelta.","Could not save your choice."));}
                        return;
                    }
                    var question=on?T("Rimuovere il collegamento a RePanel?","Remove the RePanel integration?"):
                        T("RePanel aggiornerà le impostazioni personali di questa app per ricevere inizio e fine attività. Salverà una copia delle impostazioni esistenti. Tutti i pannelli collegati vedranno gli avvisi. Continuare?","RePanel will update personal settings for this app to report task start and end. Existing settings will be backed up. All paired devices will see the alerts. Continue?");
                    if(MessageBox.Show(form,question,name,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
                    bool wasOn=on;
                    b.Enabled=false;var result=await ConfigureAgent(agent,wasOn?"disable":"enable");
                    if(form.IsDisposed)return;
                    show(result);
                    if(result==0&&!wasOn){
                        try{
                            Directory.CreateDirectory(prefs);
                            File.WriteAllText(WatchFile(agent),"1");
                            if(agent=="Codex")watchCodex=true;
                            else if(agent=="Claude")watchClaude=true;
                            else if(agent=="Antigravity")watchAntigravity=true;
                        }catch{}
                    }else if(result==1&&wasOn&&agent=="Codex"){
                        try{if(File.Exists(WatchFile("Codex")))File.Delete(WatchFile("Codex"));watchCodex=false;ClearWatch();}catch{}
                    }
                    if(result==2)MessageBox.Show(form,T("Configurazione non riuscita. Non sostituire le impostazioni esistenti.","Setup failed. Do not overwrite existing settings."));
                };
            };
            row("ChatGPT","ChatGPT",110,true);row("Claude (Web / App)","Claude",154,true);row("Gemini","Gemini",198,true);row("Antigravity (Web / App)","Antigravity",242,true);
            row("Codex (Hook + App)","Codex",358,false);row("Claude Code (Hook)","Claude",402,false);row("Antigravity (Hook)","Antigravity",446,false);
            label(T("Prova con una nuova domanda e lascia la finestra visibile. Il test qui sotto verifica solo il collegamento al telefono.","Ask a new question and keep the window visible. The test below checks only the phone connection."),500,56);
            var test=new Button{Text=ready?T("Invia avviso di prova","Send test alert"):T("Avvia il server per la prova","Start server to test"),Enabled=ready,BackColor=mint,ForeColor=dark,FlatStyle=FlatStyle.Flat,Cursor=Cursors.Hand};
            test.FlatAppearance.BorderSize=0;
            test.SetBounds(22,588,300,42);test.Click+=(s,e)=>{try{if(ready)host.StandardInput.WriteLine(T("ai-test-it","ai-test-en"));}catch(IOException){test.Enabled=false;}};
            var done=new Button{Text=T("Fine","Done"),DialogResult=DialogResult.OK,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(36,53,66),ForeColor=Color.White,Cursor=Cursors.Hand};
            done.FlatAppearance.BorderSize=0;
            done.SetBounds(330,588,168,42);form.Controls.Add(test);form.Controls.Add(done);form.CancelButton=done;
            form.ShowDialog(this);
        }
    }
}
