using System;
using System.IO;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Collections.Generic;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Text.RegularExpressions;
using System.Threading;
using System.Reflection;

partial class Launcher : Form {
    static readonly string root=AppDomain.CurrentDomain.BaseDirectory;
    static readonly Color mint=Color.FromArgb(85,226,196), dark=Color.FromArgb(14,22,30), card=Color.FromArgb(30,45,58);
    readonly ComboBox addresses=new ComboBox(), mode=new ComboBox();
    readonly NotifyIcon tray=new NotifyIcon();
    Label state,code,caption;
    Button certificate;
    readonly CheckBox media=new CheckBox();
    string fingerprint="",homeIp="";
    Button chooseApps,qr,revoke;
    readonly CheckBox allowApps=new CheckBox();
    Button toggle,renew,open,copy;
    Process host,ble;
    string secret="",error="",blePin="";
    bool ready;
    DateTime expiry;
    readonly System.Windows.Forms.Timer clock=new System.Windows.Forms.Timer{Interval=1000};
    [STAThread] static void Main(){
        using(var mutex=new Mutex(true,@"Local\RePanelDesktopLauncher",out bool owns)){
            if(!owns){MessageBox.Show(T("RePanel è già aperto. Cerca l'icona accanto all'orologio.","RePanel is already running. Check the system tray."),"RePanel");return;}
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            do {
                switchLanguage=false;
                using(var window=new Launcher())Application.Run(window);
            } while(switchLanguage);
        }
    }
    Label TextAt(string s,int y,int size,Color color,int height=30){
        var l=new Label{Text=s,ForeColor=color,Font=new Font("Segoe UI",size,FontStyle.Bold),AutoEllipsis=true};
        l.SetBounds(25,y,480,height); Controls.Add(l);return l;
    }
    Button ActionAt(string title,int x,int y,int width,Action run,bool primary=false){
        var b=new Button{Text=title,FlatStyle=FlatStyle.Flat,BackColor=primary?mint:card,ForeColor=primary?dark:Color.White,Cursor=Cursors.Hand};
        b.FlatAppearance.BorderSize=0;b.FlatAppearance.MouseOverBackColor=primary?Color.FromArgb(110,236,210):Color.FromArgb(42,62,78);b.SetBounds(x,y,width,40);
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
        AutoScaleMode=AutoScaleMode.None;ClientSize=new Size(530,580);StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
        TextAt("RePanel",14,22,mint,46);
        language=ActionAt(T("English","Italiano"),370,14,135,ChangeLanguage);
        language.BringToFront();
        state=TextAt("",65,10,Color.White,42);
        Combo(mode,115,300);mode.Items.AddRange(new object[]{T("Wi-Fi casa · HTTPS","Home Wi-Fi · HTTPS"),"Bluetooth PAN",T("Solo questo PC","This PC only"),T("Wi-Fi · certificato esistente","Wi-Fi · existing certificate"),T("Bluetooth diretto (BLE · beta)","Direct Bluetooth (BLE · beta)"),T("Wi-Fi casa · rapido (HTTP)","Home Wi-Fi · quick (HTTP)")});mode.SelectedIndex=Array.IndexOf(Environment.GetCommandLineArgs(),"--pan")>=0?1:0;
        toggle=ActionAt(T("Avvia","Start"),340,110,165,()=>{if(host==null)StartHost();else StopHost();},true);
        caption=TextAt(T("Indirizzo HTTPS per il telefono","HTTPS address for your phone"),171,10,mint);
        Combo(addresses,200,480);
        code=TextAt("",244,21,Color.White,48);
        renew=ActionAt(T("Nuovo PIN","New PIN"),340,246,165,()=>{if(ready&&ble!=null)ble.StandardInput.WriteLine("pair");else if(ready&&host!=null)host.StandardInput.WriteLine("pair");});
        open=ActionAt(T("Apri sul PC","Open on PC"),25,310,148,()=>Process.Start("http://127.0.0.1:8765/?lang="+T("it","en")));
        copy=ActionAt(T("Copia chiave avvisi","Copy alert key"),183,310,165,()=>{
            if(MessageBox.Show(T("La chiave privata verrà copiata negli appunti. Usala solo nel monitor RePanel. Continuare?","The private key will be copied to the clipboard. Only use it in the RePanel listener. Continue?"),"RePanel",MessageBoxButtons.YesNo)==DialogResult.Yes)Clipboard.SetText(secret);
        });
        ActionAt(T("Avvisi IA","AI alerts"),358,310,147,ShowAi,true);
        ActionAt(T("Icona desktop","Shortcut"),25,530,145,Shortcut);
        chooseApps=ActionAt(T("Scegli app…","Choose apps…"),25,365,148,ChooseApps);
        allowApps.Text=T("Avvio app dai dispositivi associati","Allow paired devices to launch apps");
        allowApps.SetBounds(183,365,320,40);Controls.Add(allowApps);
        media.SetBounds(225,420,290,40);media.Checked=true;
        media.Text=T("Controllo musica e volume PC","PC music and volume controls");Controls.Add(media);
        certificate=ActionAt(T("Certificato telefono","Certificate setup"),25,420,190,ShowCertificate);
        aiNote=TextAt("",532,9,Color.LightGray,44);
        aiNote.SetBounds(181,531,325,45);
        InitAi();
        qr=ActionAt(T("Collega dispositivo · QR","Connect device · QR"),25,475,245,ShowQR,true);
        revoke=ActionAt(T("Disconnetti tutti","Disconnect all"),280,475,225,()=>{
            if(ready&&host!=null&&MessageBox.Show(T("Revocare tutti gli accessi e generare un nuovo PIN?","Revoke all sessions and generate a new PIN?"),"RePanel",MessageBoxButtons.YesNo)==DialogResult.Yes&&ready&&host!=null){
                if(ble!=null)ble.StandardInput.WriteLine("revoke");
                else host.StandardInput.WriteLine("revoke");
            }
        });

        tray.Icon=Icon;tray.Text="RePanel";tray.DoubleClick+=(s,e)=>Restore();
        var menu=new ContextMenuStrip();menu.Items.Add(T("Apri RePanel","Open RePanel"),null,(s,e)=>Restore());menu.Items.Add(T("Esci","Exit"),null,(s,e)=>Close());tray.ContextMenuStrip=menu;
        Resize+=(s,e)=>{if(WindowState==FormWindowState.Minimized){tray.Visible=true;Hide();}};
        FormClosing+=(s,e)=>{aiClock.Stop();clock.Stop();StopHost();tray.Dispose();};
        clock.Tick+=(s,e)=>{if(ready && code.Tag!=null && DateTime.UtcNow>=expiry)code.Text=T("PIN scaduto","PIN expired");};clock.Start();
        mode.SelectedIndexChanged+=(s,e)=>Guide();
        Shown+=(s,e)=>{RefreshUI();Guide();};
    }
    void Restore(){Show();WindowState=FormWindowState.Normal;Activate();tray.Visible=false;}
    void Shortcut(){
        var path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"RePanel.lnk");
        if(File.Exists(path)&&MessageBox.Show(T("Sostituire il collegamento RePanel?","Replace the RePanel shortcut?"),"RePanel",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
        var shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        var link=shell.GetType().InvokeMember("CreateShortcut",BindingFlags.InvokeMethod,null,shell,new object[]{path});
        link.GetType().InvokeMember("TargetPath",BindingFlags.SetProperty,null,link,new object[]{Application.ExecutablePath});
        link.GetType().InvokeMember("Save",BindingFlags.InvokeMethod,null,link,null);
        MessageBox.Show(T("Collegamento creato. Mantieni la cartella nella posizione attuale.","Shortcut created. Keep this folder in its current location."),"RePanel");
    }
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential,CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
    struct ShellInfo {
        public IntPtr Icon;
        public int Index;
        public uint Attributes;
        [System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.ByValTStr,SizeConst=260)] public string Name;
        [System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.ByValTStr,SizeConst=80)] public string Type;
    }
    [System.Runtime.InteropServices.DllImport("shell32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
    static extern IntPtr SHGetFileInfo(string path,uint attributes,out ShellInfo info,uint size,uint flags);
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool DestroyIcon(IntPtr icon);
    static void SaveIcon(string dir,string path){
        try {
            ShellInfo info;
            if(SHGetFileInfo(path,0,out info,(uint)System.Runtime.InteropServices.Marshal.SizeOf(typeof(ShellInfo)),0x100)==IntPtr.Zero || info.Icon==IntPtr.Zero)return;
            try {
                using(var hash=System.Security.Cryptography.SHA256.Create())
                using(var icon=System.Drawing.Icon.FromHandle(info.Icon))
                using(var bitmap=icon.ToBitmap()){
                    var key=BitConverter.ToString(hash.ComputeHash(System.Text.Encoding.UTF8.GetBytes(path))).Replace("-","");
                    Directory.CreateDirectory(dir);
                    bitmap.Save(Path.Combine(dir,key+".png"),System.Drawing.Imaging.ImageFormat.Png);
                }
            } finally {DestroyIcon(info.Icon);}
        } catch(Exception e) when(e is IOException || e is UnauthorizedAccessException || e is ArgumentException || e is System.Runtime.InteropServices.ExternalException){}
    }
    void ChooseApps(){
        using(var picker=new OpenFileDialog()){
            picker.Title=T("Seleziona le app autorizzate (Ctrl per più app)","Select allowed apps (Ctrl for multiple apps)");
            picker.InitialDirectory=Environment.GetFolderPath(Environment.SpecialFolder.CommonPrograms);
            picker.Multiselect=true;picker.DereferenceLinks=false;
            picker.Filter=T("Programmi e collegamenti|*.exe;*.lnk","Programs and shortcuts|*.exe;*.lnk");
            if(picker.ShowDialog(this)!=DialogResult.OK)return;
            var dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RePanel");
            var file=Path.Combine(dir,"applications.txt");
            var list=new System.Collections.Generic.List<string>();
            if(File.Exists(file)){
                var answer=MessageBox.Show(T("Aggiungere alla lista esistente? Scegli No per sostituirla.","Add to the existing list? Choose No to replace it."),"RePanel",MessageBoxButtons.YesNoCancel);
                if(answer==DialogResult.Cancel)return;
                if(answer==DialogResult.Yes)list.AddRange(File.ReadAllLines(file));
            }
            foreach(var path in picker.FileNames)if(!list.Contains(path))list.Add(path);
            if(list.Count>100){MessageBox.Show(T("Massimo 100 programmi.","Maximum of 100 programs."));return;}
            if(MessageBox.Show(T("Consenti l'avvio di questi programmi? Verifica anche le destinazioni dei collegamenti.\n\n","Allow launching these programs? Verify shortcut targets as well.\n\n")+string.Join("\n",list),"RePanel",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
            Directory.CreateDirectory(dir);File.WriteAllLines(file,list);
            foreach(var path in picker.FileNames)SaveIcon(Path.Combine(dir,"icons"),path);
            allowApps.Checked=true;
        }
    }
    void ShowCertificate(){
        if(!ready || fingerprint.Length!=64 || homeIp.Length==0)return;
        var path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RePanel","Home",homeIp,"RePanel.crt");
        using(var sha=System.Security.Cryptography.SHA256.Create()){
            if(BitConverter.ToString(sha.ComputeHash(File.ReadAllBytes(path))).Replace("-","")!=fingerprint){
                MessageBox.Show(T("Il certificato è cambiato. Ferma e riavvia RePanel.","Certificate changed. Stop and restart RePanel."));return;
            }
        }
        using(var setup=new CertificateGuide(path,fingerprint,homeIp)){
            if(setup.ShowDialog(this)==DialogResult.OK && ready)ShowQR();
        }
    }
    string SelectHomeIp(){
        var choices=new List<Tuple<int,string,string>>();
        foreach(var n in NetworkInterface.GetAllNetworkInterfaces()){
            if(n.OperationalStatus!=OperationalStatus.Up)continue;
            if((n.Name+" "+n.Description).IndexOf("Bluetooth",StringComparison.OrdinalIgnoreCase)>=0 ||
                n.Description.IndexOf("BTHPAN",StringComparison.OrdinalIgnoreCase)>=0)continue;
            if(n.NetworkInterfaceType!=NetworkInterfaceType.Wireless80211 && n.NetworkInterfaceType!=NetworkInterfaceType.Ethernet)continue;
            if(Regex.IsMatch(n.Name+" "+n.Description,@"vEthernet|Hyper-V|WSL|Virtual|VMware|VPN|WireGuard|Tailscale|ZeroTier|Tunnel|TAP-Windows|Docker|Hamachi|Wintun",RegexOptions.IgnoreCase))continue;
            var props=n.GetIPProperties();
            foreach(var u in props.UnicastAddresses){
                if(u.Address.AddressFamily!=AddressFamily.InterNetwork)continue;
                var b=u.Address.GetAddressBytes();
                if(b[0]==10 || (b[0]==192 && b[1]==168) || (b[0]==172 && b[1]>=16 && b[1]<=31))
                {
                    bool gateway=false;
                    foreach(var g in props.GatewayAddresses){
                        if(g.Address.AddressFamily!=AddressFamily.InterNetwork || g.Address.Equals(System.Net.IPAddress.Any) || u.IPv4Mask==null)continue;
                        var m=u.IPv4Mask.GetAddressBytes();var gb=g.Address.GetAddressBytes();
                        bool same=true;for(int j=0;j<4;j++)if((gb[j]&m[j])!=(b[j]&m[j]))same=false;
                        if(same)gateway=true;
                    }
                    choices.Add(Tuple.Create((gateway?0:2)+(n.NetworkInterfaceType==NetworkInterfaceType.Wireless80211?0:1),u.Address.ToString(),n.Name));
                }
            }
        }
        choices.Sort((x,y)=>x.Item1.CompareTo(y.Item1));
        foreach(var item in choices){
            var result=MessageBox.Show(T("Usare ","Use ")+item.Item3+" ("+item.Item2+T(") per il telefono? Scegli solo una rete domestica fidata. Se necessario RePanel creerà un certificato personale per 90 giorni. Nessuna CA sarà installata sul PC.",") for your phone? Only use a trusted home network. RePanel will create a certificate valid for 90 days if needed.")+(choices.Count>1?T(" Premi No per saltare questa rete."," Choose No to skip this network."):""),T("Wi-Fi casa","Home Wi-Fi"),MessageBoxButtons.YesNoCancel);
            if(result==DialogResult.Yes)return item.Item2;
            if(result==DialogResult.Cancel)return "";
        }
        return "";
    }
    void ShowQR(){
        if(!ready||host==null||mode.SelectedIndex==2||mode.SelectedIndex==4||addresses.SelectedItem==null)return;
        var link=addresses.SelectedItem.ToString();
        if(!link.StartsWith("https://",StringComparison.OrdinalIgnoreCase) && !(mode.SelectedIndex==5 && link.StartsWith("http://",StringComparison.OrdinalIgnoreCase)))return;
        host.StandardInput.WriteLine("qr");
    }
    void Guide(){
        if(host!=null)return;
        caption.Text=mode.SelectedIndex==2?T("Solo PC · usa Apri sul PC qui sotto","PC only · choose Open on PC below")
            :mode.SelectedIndex==4?T("Pagina Bluetooth BLE (Android Chrome/Edge)","Bluetooth BLE page (Android Chrome/Edge)")
            :mode.SelectedIndex==5?T("Indirizzo HTTP rapido (solo rete di casa fidata)","Quick HTTP address (trusted home network only)")
            :T("Indirizzo HTTPS per il telefono","HTTPS address for your phone");
        state.Text=new[]{
            T("Collega i dispositivi alla rete di casa e premi Avvia. Al primo uso autorizza il certificato sul telefono.","Connect both devices to your home network and press Start. Follow the certificate guide on first use."),
            T("1. Attiva il tethering Bluetooth e collega il PC alla rete PAN. Poi premi Avvia.","Enable Bluetooth tethering, join the PAN on the PC, then press Start."),
            T("1. Per collegare il telefono scegli Wi-Fi o Bluetooth. Per provare solo sul PC premi Avvia.","For mobile devices use Wi-Fi or Bluetooth. Press Start to test on this PC."),
            T("Usa un certificato già configurato per la rete locale.","Use a certificate already configured for your network."),
            T("Nessun Wi-Fi né certificato. Richiede Bluetooth BLE sul PC e Chrome/Edge su Android.","No Wi-Fi or certificate needed. Requires BLE peripheral support on PC and Chrome/Edge on Android."),
            T("Collegamento immediato senza certificato (QR + PIN). Usa solo sulla tua rete Wi-Fi di casa fidata.","Instant connection without a certificate (QR + PIN). Use only on your trusted home Wi-Fi.")
        }[mode.SelectedIndex];
    }
    void RefreshUI(){
        language.Enabled=host==null;
        revoke.Enabled=ready;
        qr.Enabled=ready && mode.SelectedIndex!=2 && mode.SelectedIndex!=4 && addresses.Items.Count>0 &&
            (addresses.Items[0].ToString().StartsWith("https://") || (mode.SelectedIndex==5 && addresses.Items[0].ToString().StartsWith("http://")));
        media.Enabled=chooseApps.Enabled=allowApps.Enabled=host==null;
        toggle.Text=host==null?T("Avvia","Start"):T("Ferma","Stop");mode.Enabled=host==null;
        open.Enabled=renew.Enabled=ready;copy.Enabled=ready&&secret.Length==64;
        addresses.Enabled=ready && addresses.Items.Count>0;
        certificate.Enabled=ready && fingerprint.Length==64;
    }
    void StopBle(){
        var b=ble;ble=null;blePin="";
        if(b==null)return;
        try{b.StandardInput.Close();if(!b.WaitForExit(1500))b.Kill();}catch(InvalidOperationException){}finally{b.Dispose();}
    }
    void StopHost(){
        ClearWatch();StopBle();var p=host;host=null;ready=false;secret="";addresses.Items.Clear();code.Text="";state.Text=T("Fermo. Scegli la connessione e premi Avvia.","Stopped. Select a connection and press Start.");RefreshUI();
        if(p==null)return;
        try{p.StandardInput.Close();if(!p.WaitForExit(1700))p.Kill();}catch(InvalidOperationException){}finally{p.Dispose();}
    }
    void BleLine(Process b,string line){
        if(b!=ble)return;
        if(line==null){StopBle();return;}
        if(line=="REPANEL_BLE_UNSUPPORTED"){
            state.Text=T("Bluetooth BLE periferico non supportato da questo PC. Usa Wi-Fi casa o Bluetooth PAN.","BLE peripheral mode is not supported on this PC. Use Home Wi-Fi or Bluetooth PAN.");
            StopBle();return;
        }
        if(line.StartsWith("REPANEL_BLE_PIN ") && line.Length==24){
            blePin=line.Substring(16);code.Tag=blePin;expiry=DateTime.UtcNow.AddMinutes(5);code.Text="PIN   "+blePin;return;
        }
        if(line=="REPANEL_BLE_READY"){
            addresses.Items.Clear();
            addresses.Items.Add("https://paq1985.github.io/RePanel/ble.html?lang="+T("it","en"));
            addresses.SelectedIndex=0;
            state.Text=T("Bluetooth BLE attivo • Apri la pagina su Android (Chrome/Edge) e inserisci il PIN.","Bluetooth BLE active • Open the page on Android (Chrome/Edge) and enter the PIN.");
            RefreshUI();return;
        }
        if(line=="REPANEL_BLE_PAIRED"){
            code.Tag=null;code.Text=T("Collegato BLE ✓","BLE Connected ✓");
            state.Text=T("Dispositivo collegato via Bluetooth BLE.","Device connected over Bluetooth BLE.");
        }
    }
    void StartBle(string hostPin){
        string exe=Path.Combine(root,@"ble\RePanel.Ble.exe");
        if(!File.Exists(exe)){
            state.Text=T("Modulo Bluetooth BLE assente in questo pacchetto.","Bluetooth BLE module not found in this package.");
            return;
        }
        var b=new Process();
        b.StartInfo=new ProcessStartInfo(exe,"--port 8765"){
            WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
        ble=b;
        b.OutputDataReceived+=(s,e)=>{try{BeginInvoke(new Action(()=>BleLine(b,e.Data)));}catch(InvalidOperationException){}};
        b.ErrorDataReceived+=(s,e)=>{if(e.Data!=null)try{BeginInvoke(new Action(()=>BleLine(b,e.Data)));}catch(InvalidOperationException){}};
        try{
            b.Start();b.BeginOutputReadLine();b.BeginErrorReadLine();
            b.StandardInput.WriteLine("host-pin "+hostPin);
        }catch(Exception){StopBle();state.Text=T("Impossibile avviare il servizio Bluetooth BLE.","Could not start the Bluetooth BLE service.");}
    }
    void Line(Process p,string line){
        if(p!=host)return;
        if(line==null){var reason=error;StopHost();state.Text=reason.Length>0?reason:T("Avvio interrotto. Verifica che la porta 8765 sia libera e che lo ZIP sia estratto completamente.","Startup failed. Check port 8765 and extract the entire ZIP.");return;}
        if(line.StartsWith("REPANEL_PAN_IP ")){
            System.Net.IPAddress ip;
            if(System.Net.IPAddress.TryParse(line.Substring(15),out ip) && ip.AddressFamily==AddressFamily.InterNetwork)homeIp=ip.ToString();
            return;
        }
        if(Regex.IsMatch(line,@"^REPANEL_HOME [0-9A-F]{64}$")){fingerprint=line.Substring(13);return;}
        if(Regex.IsMatch(line,@"^REPANEL_QR [0-9A-F]{48}$")){
            try{
                Process.Start("http://127.0.0.1:8765/?lang="+T("it","en")+"#connect-"+addresses.SelectedIndex+"-"+line.Substring(11));
                state.Text=T("Inquadra il QR e apri il link entro 90 secondi. Il PIN è un’alternativa.","Scan and open the QR within 90 seconds or use the PIN.");
            }catch(Exception){state.Text=T("Apri sul telefono l’indirizzo indicato e usa il PIN.","Open the address on your phone and enter the PIN.");}
            return;
        }
        if(line=="REPANEL_PAIRED" && mode.SelectedIndex!=4){
            code.Tag=null;code.Text=T("Collegato ✓","Connected ✓");state.Text=T("Dispositivo associato. Per aggiungerne un altro genera un nuovo PIN.","Paired. Generate a new PIN for another device.");return;
        }
        if(line.Contains("AddressInUseException") || line.Contains("Failed to bind to address"))error=T("La porta 8765 è già in uso. Chiudi un'altra istanza di RePanel o l'app che la occupa e riprova.","Port 8765 is already in use. Close another RePanel instance or app using it and retry.");
        if(line.Contains("CryptographicException") || line.Contains("certificate password"))error=T("Certificato non valido o password errata. Verifica il file HTTPS e riprova.","Invalid certificate or password. Check your HTTPS file.");
        if(line=="REPANEL_NO_NETWORK") error=T("Nessuna rete privata rilevata. Collega il PC alla rete del telefono e riprova.","No private network found. Connect the PC to the phone's network.");
        if(line=="REPANEL_CERT_ERROR") error=T("Certificato HTTPS non accessibile. Chiedi assistenza IT o scegli Solo questo PC.","Cannot access the HTTPS certificate. Check permissions or use PC only.");
        if(line.Contains("HTTPS required") && error.Length==0)error=T("Nessun certificato HTTPS valido per questa rete. Contatta l’IT o scegli Solo questo PC.","No valid certificate. Try Home Wi-Fi or PC only.");
        if(line=="REPANEL_PAN_ERROR" || (line.Contains("Bluetooth")&&line.Contains("riprova")))error=T("Collega il PC a una sola rete Bluetooth PAN e riprova. Vedi BLUETOOTH.md.","Connect to one Bluetooth PAN and retry. Check the phone's tethering settings.");
        if(mode.SelectedIndex!=2 && mode.SelectedIndex!=4 && (line.Contains("On your tablet: https://") || (mode.SelectedIndex==5 && line.Contains("On your tablet: http://")))){
            addresses.Items.Add(line.Substring(line.IndexOf("http")).Trim());addresses.SelectedIndex=0;
        }
        if(line.Contains("Local notification key:"))secret=line.Substring(line.LastIndexOf(' ')+1);
        var match=Regex.Match(line,@"single use\): (\d{8})");
        if(match.Success){code.Tag=match.Groups[1].Value;expiry=DateTime.UtcNow.AddMinutes(5);}
        if(line=="REPANEL_READY"){
            ready=true;state.Text=addresses.Items.Count==0?T("Attivo solo sul PC. Nessuna rete privata rilevata.","PC only. No private network detected."):T("Attivo   •   PIN monouso valido 5 minuti","Running • One-time PIN valid for 5 minutes");

            RefreshUI();
            if(mode.SelectedIndex==4 && code.Tag!=null){
                state.Text=T("Avvio Bluetooth BLE in corso…","Starting Bluetooth BLE…");
                StartBle(code.Tag.ToString());
                return;
            }
            if(certificate.Enabled){
                state.Text=T("Primo accesso? Premi Certificato telefono. Se già autorizzato, premi Collega dispositivo · QR.","First time? Choose Certificate setup. Already trusted? Choose Connect device.");
                if(!GuideSeen(fingerprint))BeginInvoke(new Action(()=>{if(host==p && certificate.Enabled)certificate.PerformClick();}));
            }else if(qr.Enabled){
                state.Text=T("Preparazione del QR monouso…","Preparing one-time QR…");
                try{ShowQR();}catch(Exception){state.Text=T("Apri il browser sul PC e visita http://127.0.0.1:8765/#connect-0","Open http://127.0.0.1:8765/#connect-0 on this PC.");}
            }else if(mode.SelectedIndex==2)state.Text=T("Solo su questo computer. Premi Apri sul PC. Per il telefono ferma e scegli Wi-Fi casa.","This computer only. Choose Open on PC. For your phone, stop and choose Home Wi-Fi.");
        }
        if(ready && mode.SelectedIndex!=4 && (match.Success||line=="REPANEL_READY")){
            code.Text="PIN   "+code.Tag;
            if(match.Success)state.Text=T("Nuovo PIN monouso pronto. È valido per 5 minuti.","New one-time PIN ready. Valid for 5 minutes.");
        }
    }
    void StartHost(){
        error="";code.Tag=null;state.Text=T("Avvio in corso…","Starting…");
        fingerprint="";homeIp="";
        var args=new[]{"--lan","--bluetooth --home-pan","","--lan","","--lan --allow-http"}[mode.SelectedIndex];
        if(mode.SelectedIndex==0 || mode.SelectedIndex==5){
            homeIp=SelectHomeIp();
            if(homeIp.Length==0){state.Text=T("Nessuna rete privata selezionata. Controlla il Wi-Fi e riprova.","No private network selected. Check Wi-Fi and retry.");return;}
            args+=" --home-ip="+homeIp;
        }
        if(media.Checked)args+=" --media";
        if(allowApps.Checked)args+=" --apps";
        var p=new Process();
        string app=Path.Combine(root,@"app\RePanel.exe");
        p.StartInfo=new ProcessStartInfo(app,"--launcher "+args){
            WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
        
        host=p;
        p.OutputDataReceived+=(s,e)=>{try{BeginInvoke(new Action(()=>Line(p,e.Data)));}catch(InvalidOperationException){}};
        p.ErrorDataReceived+=(s,e)=>{if(e.Data!=null)try{BeginInvoke(new Action(()=>Line(p,e.Data)));}catch(InvalidOperationException){}};
        try{p.Start();p.BeginOutputReadLine();p.BeginErrorReadLine();RefreshUI();}
        catch(Exception){StopHost();state.Text=T("Estrai tutto lo ZIP in una cartella prima di avviare RePanel.","Extract the entire ZIP before starting RePanel.");}
    }
}
