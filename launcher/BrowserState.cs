using System;

internal sealed class BrowserState
{
    internal static string Site(string address){
        if(string.IsNullOrWhiteSpace(address))return "";
        Uri uri;
        if(!Uri.TryCreate(address.Contains("://")?address:"https://"+address,UriKind.Absolute,out uri)
           || uri.Scheme!="https" || uri.UserInfo.Length!=0 || !uri.IsDefaultPort)return "";
        return uri.Host=="chatgpt.com"?"ChatGPT":uri.Host=="claude.ai"?"Claude":uri.Host=="gemini.google.com"?"Gemini":
            (uri.Host=="antigravity.google"||uri.Host.EndsWith(".antigravity.google",StringComparison.OrdinalIgnoreCase))?"Antigravity":"";
    }
    internal string Reset(){
        var signal=key.Length==0?null:"browser "+source+" "+key+" lost";
        key="";source="";idle=-1;return signal;
    }
    string key="",source="";
    long idle=-1;
    public string Observe(string site,bool busy,long now){
        if(site!=source){
            var lost=Reset();source=site;
            if(lost!=null)return lost;
        }
        if(site.Length==0)return null;
        if(busy){
            idle=-1;
            if(key.Length>0)return null;
            key=Guid.NewGuid().ToString("N").Substring(0,12);
            return "browser "+site+" "+key+" running";
        }
        if(key.Length==0)return null;
        if(idle<0)idle=now;
        if(now-idle<1600)return null;
        string result="browser "+site+" "+key+" done";
        key="";idle=-1;return result;
    }
}
