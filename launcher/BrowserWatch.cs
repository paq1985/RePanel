using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows.Automation;

internal static class BrowserWatch {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr handle,out uint pid);
    static Condition AnyName(params string[] labels){
        return new OrCondition(Array.ConvertAll<string,Condition>(labels,x=>new PropertyCondition(AutomationElement.NameProperty,x)));
    }
    static string Origin(AutomationElement root){
        var field=root.FindFirst(TreeScope.Descendants,new AndCondition(
            new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Edit),
            new OrCondition(new PropertyCondition(AutomationElement.ClassNameProperty,"OmniboxViewViews"),
                new PropertyCondition(AutomationElement.AutomationIdProperty,"addressEditBox"),
                AnyName("Address and search bar","Barra degli indirizzi e di ricerca","Search or enter web address","Cerca o immetti indirizzo Web"))));
        object pattern;
        if(field==null || field.Current.HasKeyboardFocus || !field.TryGetCurrentPattern(ValuePattern.Pattern,out pattern))return "";
        return BrowserState.Site(((ValuePattern)pattern).Current.Value);
    }
    internal static Tuple<string,bool> Read(bool chat,bool claude,bool gemini,bool antigravity,bool codex){
        var hwnd=GetForegroundWindow();
        uint pid;
        if(hwnd==IntPtr.Zero || GetWindowThreadProcessId(hwnd,out pid)==0)return null;
        string proc;
        using(var process=Process.GetProcessById((int)pid))proc=process.ProcessName.ToLowerInvariant();
        bool browser=proc=="chrome" || proc=="msedge";
        string desktopSite=proc.Contains("claude")&&claude?"Claude":proc.Contains("codex")&&codex?"Codex":proc.Contains("antigravity")&&antigravity?"Antigravity":"";
        if(!browser && desktopSite.Length==0)return null;
        var root=AutomationElement.FromHandle(hwnd);
        var site=browser?Origin(root):desktopSite;
        if(!((chat&&site=="ChatGPT")||(claude&&site=="Claude")||(gemini&&site=="Gemini")||(antigravity&&site=="Antigravity")||(codex&&site=="Codex")))return null;
        var doc=root.FindFirst(TreeScope.Descendants,new AndCondition(
            new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Document),
            new PropertyCondition(AutomationElement.IsOffscreenProperty,false)));
        var scope=doc??(browser?null:root);
        if(scope==null)return null;
        var labels=browser
            ? new[]{"Stop generating","Stop streaming","Stop response","Stop generating response","Stop agent","Stop task","Interrompi generazione","Interrompi la generazione","Interrompi risposta","Interrompi la risposta","Interrompi streaming","Ferma risposta","Ferma","Stop","Interrompi"}
            : new[]{"Stop generating","Stop streaming","Stop response","Stop generating response","Stop agent","Stop task","Cancel","Cancel generation","Cancel response","Interrupt","Interrompi generazione","Interrompi la generazione","Interrompi risposta","Interrompi la risposta","Interrompi streaming","Ferma risposta","Ferma","Annulla","Stop","Interrompi"};
        var button=scope.FindFirst(TreeScope.Descendants,new AndCondition(
            new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Button),
            new PropertyCondition(AutomationElement.IsOffscreenProperty,false),
            AnyName(labels)));
        if(GetForegroundWindow()!=hwnd || (browser && Origin(root)!=site))return null;
        return Tuple.Create(site,button!=null);
    }
}
