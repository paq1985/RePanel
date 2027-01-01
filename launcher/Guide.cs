using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;

partial class Launcher {
    static readonly string prefs=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RePanel");
    static bool English=ReadLanguage(),switchLanguage;
    Button language;
    static string T(string it,string en){return English?en:it;}
    static bool ReadLanguage(){
        try{return File.ReadAllText(Path.Combine(prefs,"language.txt")).Trim()=="en";}
        catch{return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName!="it";}
    }
    void ChangeLanguage(){
        Directory.CreateDirectory(prefs);
        File.WriteAllText(Path.Combine(prefs,"language.txt"),English?"it":"en");
        English=!English;switchLanguage=true;Close();
    }
    static bool GuideSeen(string hash){return File.Exists(Path.Combine(prefs,hash+".seen"));}
    sealed class CertificateGuide:Form {
        readonly Label title=new Label(),body=new Label();
        readonly Button back=new Button(),next=new Button(),folder=new Button();
        readonly ComboBox device=new ComboBox();
        readonly CheckBox confirm=new CheckBox();
        readonly string file,hash,address;
        int step;
        public CertificateGuide(string path,string fingerprint,string ip){
            file=path;hash=fingerprint;address=ip;
            Text=T("RePanel · Configura il telefono","RePanel · Set up phone");
            StartPosition=FormStartPosition.CenterParent;FormBorderStyle=FormBorderStyle.FixedDialog;
            MaximizeBox=MinimizeBox=false;AutoScaleMode=AutoScaleMode.Dpi;AutoScaleDimensions=new SizeF(96,96);
            Font=new Font("Segoe UI",10);ClientSize=new Size(525,455);BackColor=dark;ForeColor=Color.White;
            title.Font=new Font("Segoe UI",14,FontStyle.Bold);title.ForeColor=mint;title.SetBounds(22,18,484,40);
            device.DropDownStyle=ComboBoxStyle.DropDownList;device.Items.AddRange(new object[]{"Android","iPhone / iPad",T("Altri dispositivi","Other devices")});
            device.SelectedIndex=0;device.SetBounds(22,66,475,32);
            body.SetBounds(22,112,478,206);
            folder.SetBounds(22,320,475,38);folder.Text=T("Mostra RePanel.crt sul PC","Show RePanel.crt on PC");
            folder.Click+=(s,e)=>{try{
                using(var sha=System.Security.Cryptography.SHA256.Create()){
                    if(BitConverter.ToString(sha.ComputeHash(File.ReadAllBytes(file))).Replace("-","")!=hash)throw new IOException();
                }
                Process.Start("explorer.exe","/select,\""+file+"\"");
            }catch{MessageBox.Show(T("File assente o modificato. Riavvia RePanel.","Missing or changed file. Restart RePanel."));}};
            confirm.SetBounds(22,316,475,60);confirm.Text=T("Ho verificato e autorizzato il certificato sul dispositivo.","I verified and trusted the certificate on my device.");
            back.SetBounds(22,390,150,42);next.SetBounds(290,390,207,42);
            foreach(var b in new[]{back,folder,next}){b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;b.Cursor=Cursors.Hand;b.BackColor=b==next?mint:card;b.ForeColor=b==next?dark:Color.White;}
            Controls.AddRange(new Control[]{title,device,body,folder,confirm,back,next});
            device.SelectedIndexChanged+=(s,e)=>{confirm.Checked=false;Render();};
            confirm.CheckedChanged+=(s,e)=>next.Enabled=step!=2||confirm.Checked;
            back.Click+=(s,e)=>{if(step==0)Close();else{step--;Render();}};
            next.Click+=(s,e)=>{
                if(step<2){step++;Render();return;}
                if(!confirm.Checked)return;
                try{File.WriteAllText(Path.Combine(prefs,hash+".seen"),"");}catch(IOException){}catch(UnauthorizedAccessException){}
                DialogResult=DialogResult.OK;
            };
            Render();
        }
        void Render(){
            folder.Visible=step==0;confirm.Visible=step==2;next.Enabled=step!=2||confirm.Checked;
            back.Text=step==0?T("Chiudi","Close"):T("Indietro","Back");
            next.Text=step==2?T("Mostra QR","Show QR"):T("Avanti","Next");
            title.Text=(step+1)+" / 3    "+new[]{T("Trasferisci il certificato","Transfer certificate"),T("Autorizza sul dispositivo","Trust on your device"),T("Collega il dispositivo","Connect device")}[step];
            string formatted=string.Join(":",System.Linq.Enumerable.Range(0,hash.Length/2).Select(i=>hash.Substring(i*2,2)));
            string id="\r\n\r\nSHA-256 · "+address+"\r\n"+formatted.Substring(0,47)+"\r\n"+formatted.Substring(48);
            if(step==0)body.Text=T("Scegli il dispositivo. Trasferisci solo RePanel.crt dal tuo PC tramite un canale fidato, ad esempio Bluetooth se supportato. Una CA cambia la fiducia del dispositivo. Verifica la provenienza e confronta l’impronta prima di autorizzarla.","Choose your device. Transfer only RePanel.crt from your PC over a trusted channel such as paired Bluetooth if supported. Trusting a CA changes device security. Verify its origin and compare the fingerprint before trusting it.")+id;
            if(step==1)body.Text=new[]{
                T("Nelle Impostazioni cerca «Installa certificato CA». Su Samsung cerca anche «Installa da memoria dispositivo». Scegli Certificato CA, seleziona RePanel.crt e conferma con lo sblocco del telefono.","Search Settings for Install CA certificate. On Samsung also look for Install from device storage. Choose CA certificate, select RePanel.crt and confirm with your screen lock."),
                T("Apri RePanel.crt. In Impostazioni > Generali > VPN e gestione dispositivo installa il profilo. In Generali > Info > Impostazioni attendibilità certificati abilita solo la CA RePanel Home verificata.","Open RePanel.crt. Under Settings > General > VPN & Device Management install the profile. Under General > About > Certificate Trust Settings enable only the verified RePanel Home CA."),
                T("Verifica se il dispositivo consente di importare una CA personale. Se non è supportata, usa un certificato già attendibile o Solo questo PC. Non ignorare avvisi HTTPS.","Check whether the device allows user CA imports. If unavailable, use an already trusted certificate or PC only. Do not ignore HTTPS warnings.")}[device.SelectedIndex]+id;
            if(step==2)body.Text=T("Scansiona il QR entro 90 secondi o apri l’indirizzo HTTPS e inserisci il PIN. Se il browser segnala un errore, fermati e verifica rete, IP e certificato.\r\n\r\nLa CA dura 90 giorni per questo IP. Rimuovila dalle credenziali utente o dai profili quando non serve più.","Scan the QR within 90 seconds or open the HTTPS address and enter the PIN. If your browser warns you, stop and check the network, IP and certificate.\r\n\r\nThe CA lasts 90 days for this IP. Remove it from user credentials or profiles when no longer needed.")+"\r\n\r\nhttps://"+address+":8765/";
        }
    }
}
