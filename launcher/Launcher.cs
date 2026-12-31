using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Text.RegularExpressions;
using System.Threading;
using System.Reflection;

class Launcher : Form {
    static readonly string root=AppDomain.CurrentDomain.BaseDirectory;
    static readonly Color mint=Color.FromArgb(85,226,196), dark=Color.FromArgb(16,24,32);
    readonly ComboBox addresses=new ComboBox(), mode=new ComboBox();
    readonly NotifyIcon tray=new NotifyIcon();
    Label state,code;
    Button toggle,renew,open,copy;
    Process host;
    string secret="",error="";
    bool ready;
    DateTime expiry;
    readonly System.Windows.Forms.Timer clock=new System.Windows.Forms.Timer{Interval=1000};
    [STAThread] static void Main(){
        using(var mutex=new Mutex(true,@"Local\RePanelDesktopLauncher",out bool owns)){
            if(!owns){MessageBox.Show("RePanel è già aperto. Cerca l'icona accanto all'orologio.","RePanel");return;}
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Launcher());
        }
    }
    Label TextAt(string s,int y,int size,Color color,int height=30){
        var l=new Label{Text=s,ForeColor=color,Font=new Font("Segoe UI",size,FontStyle.Bold),AutoEllipsis=true};
        l.SetBounds(25,y,480,height); Controls.Add(l);return l;
    }
    Button ActionAt(string title,int x,int y,int width,Action run,bool primary=false){
        var b=new Button{Text=title,FlatStyle=FlatStyle.Flat,BackColor=primary?mint:Color.FromArgb(36,53,66),ForeColor=primary?dark:Color.White};
        b.FlatAppearance.BorderSize=0;b.SetBounds(x,y,width,40);
        b.Click+=(s,e)=>{try{run();}catch(Exception ex){MessageBox.Show(ex.Message,"RePanel");}};
        Controls.Add(b);return b;
    }
    void Combo(ComboBox c,int y,int width){
        c.DropDownStyle=ComboBoxStyle.DropDownList;c.Font=new Font("Segoe UI",12);
        c.SetBounds(25,y,width,35);Controls.Add(c);
    }
    Launcher(){
        Text="RePanel"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Font=new Font("Segoe UI",10);BackColor=dark;ForeColor=Color.White;
        AutoScaleMode=AutoScaleMode.None;ClientSize=new Size(530,478);StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
        TextAt("RePanel",14,22,mint,46);
        state=TextAt("",65,10,Color.White,42);
        Combo(mode,115,300);mode.Items.AddRange(new object[]{"Wi-Fi / rete locale","Bluetooth PAN","Solo questo PC"});mode.SelectedIndex=2;
        toggle=ActionAt("Avvia",340,110,165,()=>{if(host==null)StartHost();else StopHost();},true);
        TextAt("Indirizzo da aprire nel browser",171,10,mint);
        Combo(addresses,200,480);
        code=TextAt("",244,21,Color.White,48);
        renew=ActionAt("Nuovo PIN",340,246,165,()=>host.StandardInput.WriteLine("pair"));
        open=ActionAt("Apri sul PC",25,310,148,()=>Process.Start("http://127.0.0.1:8765/"));
        copy=ActionAt("Copia chiave avvisi",183,310,165,()=>{
            if(MessageBox.Show("La chiave privata verrà copiata negli appunti. Usala solo nel monitor RePanel. Continuare?","RePanel",MessageBoxButtons.YesNo)==DialogResult.Yes)Clipboard.SetText(secret);
        });
        ActionAt("Icona desktop",358,310,147,Shortcut);
        TextAt("Rete esterna solo con HTTPS. Sola lettura. Per cambiare rete premi Ferma. Riduci a icona per tenere attivo il pannello.",370,10,Color.LightGray,65);
        TextAt("Chiudi la finestra per arrestare RePanel.",437,9,mint);
        tray.Icon=Icon;tray.Text="RePanel";tray.DoubleClick+=(s,e)=>Restore();
        var menu=new ContextMenuStrip();menu.Items.Add("Apri RePanel",null,(s,e)=>Restore());menu.Items.Add("Esci",null,(s,e)=>Close());tray.ContextMenuStrip=menu;
        Resize+=(s,e)=>{if(WindowState==FormWindowState.Minimized){tray.Visible=true;Hide();}};
        FormClosing+=(s,e)=>{clock.Stop();StopHost();tray.Dispose();};
        clock.Tick+=(s,e)=>{if(ready && DateTime.UtcNow>=expiry)code.Text="PIN scaduto";};clock.Start();
        Shown+=(s,e)=>StartHost();
    }
    void Restore(){Show();WindowState=FormWindowState.Normal;Activate();tray.Visible=false;}
    void Shortcut(){
        var path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"RePanel.lnk");
        if(File.Exists(path)&&MessageBox.Show("Sostituire il collegamento RePanel?","RePanel",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
        var shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        var link=shell.GetType().InvokeMember("CreateShortcut",BindingFlags.InvokeMethod,null,shell,new object[]{path});
        link.GetType().InvokeMember("TargetPath",BindingFlags.SetProperty,null,link,new object[]{Application.ExecutablePath});
        link.GetType().InvokeMember("Save",BindingFlags.InvokeMethod,null,link,null);
        MessageBox.Show("Collegamento creato. Mantieni la cartella nella posizione attuale.","RePanel");
    }
    void RefreshUI(){
        toggle.Text=host==null?"Avvia":"Ferma";mode.Enabled=host==null;
        open.Enabled=renew.Enabled=ready;copy.Enabled=ready&&secret.Length==64;
        addresses.Enabled=ready;
    }
    void StopHost(){
        var p=host;host=null;ready=false;secret="";addresses.Items.Clear();code.Text="";state.Text="Fermo. Scegli la connessione e premi Avvia.";RefreshUI();
        if(p==null)return;
        try{p.StandardInput.Close();if(!p.WaitForExit(1700))p.Kill();}catch(InvalidOperationException){}finally{p.Dispose();}
    }
    void Line(Process p,string line){
        if(p!=host)return;
        if(line==null){var reason=error;StopHost();state.Text=reason.Length>0?reason:"Avvio interrotto. Verifica che la porta 8765 sia libera e che lo ZIP sia estratto completamente.";return;}
        if(line.Contains("HTTPS required")) error="Configura REPANEL_PFX per HTTPS. Vedi README.md.";
        if(line.Contains("Bluetooth")&&line.Contains("riprova"))error="Collega il PC a una sola rete Bluetooth PAN e riprova. Vedi BLUETOOTH.md.";
        if(line.Contains("On your tablet:") || (mode.SelectedIndex==2 && line.Contains("On this PC:"))){
            addresses.Items.Add(line.Substring(line.IndexOf("http")).Trim());addresses.SelectedIndex=0;
        }
        if(line.Contains("Local notification key:"))secret=line.Substring(line.LastIndexOf(' ')+1);
        var match=Regex.Match(line,@"single use\): (\d{8})");
        if(match.Success){code.Tag=match.Groups[1].Value;expiry=DateTime.UtcNow.AddMinutes(5);}
        if(line=="REPANEL_READY"){
            ready=true;state.Text=addresses.Items.Count==0?"Attivo solo sul PC. Nessuna rete privata rilevata.":"Attivo   •   PIN monouso valido 5 minuti";
            if(addresses.Items.Count==0){addresses.Items.Add("http://127.0.0.1:8765");addresses.SelectedIndex=0;}
            RefreshUI();
        }
        if(ready && (match.Success||line=="REPANEL_READY"))code.Text="PIN   "+code.Tag;
    }
    void StartHost(){
        error="";code.Tag=null;state.Text="Avvio in corso…";
        if(mode.SelectedIndex!=2 && !File.Exists(Environment.GetEnvironmentVariable("REPANEL_PFX"))){state.Text="Rete esterna: certificato HTTPS richiesto. Vedi README.md.";return;}
        var args=new[]{"--lan","--bluetooth",""}[mode.SelectedIndex];
        var p=new Process();host=p;
        string app=Path.Combine(root,@"app\RePanel.exe");
        p.StartInfo=new ProcessStartInfo(app,"--launcher "+args){
            WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
        p.OutputDataReceived+=(s,e)=>{try{BeginInvoke(new Action(()=>Line(p,e.Data)));}catch(InvalidOperationException){}};
        p.ErrorDataReceived+=(s,e)=>{if(e.Data!=null)try{BeginInvoke(new Action(()=>Line(p,e.Data)));}catch(InvalidOperationException){}};
        try{p.Start();p.BeginOutputReadLine();p.BeginErrorReadLine();RefreshUI();}
        catch(Exception){StopHost();state.Text="Estrai tutto lo ZIP in una cartella prima di avviare RePanel.";}
    }
}
