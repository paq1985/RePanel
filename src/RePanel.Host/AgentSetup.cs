using System.Text.Json;
using System.Text.Json.Nodes;

internal static class AgentSetup
{
    internal static string Target(string source)
    {
        var home=Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return source switch {
            "Codex"=>Path.Combine(Environment.GetEnvironmentVariable("CODEX_HOME")??Path.Combine(home,".codex"),"hooks.json"),
            "Claude"=>Path.Combine(Environment.GetEnvironmentVariable("CLAUDE_CONFIG_DIR")??Path.Combine(home,".claude"),"settings.json"),
            "Antigravity"=>Path.Combine(home,".gemini","config","hooks.json"),
            _=>throw new ArgumentException()
        };
    }
    // Exit codes: 0 configured, 1 not configured, 2 unsafe/incompatible config.
    internal static int Change(string source,string action,string file,string exe)
    {
        if(action is not ("status" or "enable" or "disable") || !Path.IsPathFullyQualified(file))return 2;
        var path=OperatingSystem.IsWindows()?exe:exe.Replace('\\','/');
        var legacyPath=exe.Replace('\\','/');
        if(path.IndexOfAny(new[]{'$',(char)96,'%','!','"','\n','\r'})>=0)return 2;
        bool exists=File.Exists(file);
        if(exists && (File.GetAttributes(file).HasFlag(FileAttributes.ReparsePoint)||new FileInfo(file).Length>2097152))return 2;
        var original=exists?File.ReadAllText(file):"{}";
        var root=JsonNode.Parse(original)?.AsObject()??throw new JsonException();
        bool ag=source=="Antigravity";
        string group=ag?"RePanel":"hooks";
        if(root.ContainsKey(group)&&root[group] is not JsonObject)return 2;
        var hooks=root[group]?.AsObject()??new JsonObject();
        int found=0;
        foreach(var pair in new[]{(ag?"PreInvocation":"UserPromptSubmit","running"),("Stop","done")}){
            var name=pair.Item1;
            var command=$"\"{path}\" --ai-hook {source} {pair.Item2}";
            var legacyCommand=$"\"{legacyPath}\" --ai-hook {source} {pair.Item2}";
            if(hooks.ContainsKey(name)&&hooks[name] is not JsonArray)return 2;
            var events=hooks[name]?.AsArray()??new JsonArray();
            bool present=false,upgraded=false;
            for(int i=events.Count-1;i>=0;i--){
                var entry=events[i]?.AsObject()??throw new JsonException();
                var commands=ag?null:entry["hooks"]?.AsArray();
                if(!ag && commands==null)return 2;
                for(int j=(ag?1:commands!.Count)-1;j>=0;j--){
                    var item=ag?entry:commands![j]!.AsObject();
                    var line=item["command"]?.ToString();
                    bool isCurrent=line==command;
                    bool isLegacy=!isCurrent && line==legacyCommand;
                    if(!isCurrent && !isLegacy){
                        if(line?.Contains(" --ai-hook "+source+" ",StringComparison.Ordinal)==true)return 2;
                        continue;
                    }
                    if(action=="disable"){
                        present=true;
                        if(ag)events.RemoveAt(i);
                        else {commands!.RemoveAt(j);if(commands.Count==0)events.RemoveAt(i);}
                    }else if(isLegacy && action=="enable"){
                        item["command"]=command;
                        present=true;upgraded=true;
                    }else if(isCurrent){
                        present=true;
                    }
                }
            }
            if(present&&!upgraded)found++;
            if(action=="enable"&&!present){
                if(ag&&root.ContainsKey(group)&&!hooks.ContainsKey(name))return 2;
                var entry=new JsonObject{["type"]="command",["command"]=command,["timeout"]=5};
                if(ag)events.Add(entry);
                else events.Add(new JsonObject{["hooks"]=new JsonArray(entry)});
                if(!hooks.ContainsKey(name))hooks[name]=events;
            }
            if(action=="disable"&&present&&events.Count==0)hooks.Remove(name);
        }
        if(action=="status")return found==2?0:found==0?1:2;
        if(action=="disable"&&found==0)return 1;
        if(action=="enable"&&found==2)return 0;
        if(!root.ContainsKey(group))root[group]=hooks;
        if(hooks.Count==0)root.Remove(group);
        var dir=Path.GetDirectoryName(file)!;
        Directory.CreateDirectory(dir);
        var tmp=file+".repanel-"+Guid.NewGuid().ToString("N");
        try{
            File.WriteAllText(tmp,root.ToJsonString(new JsonSerializerOptions{WriteIndented=true})+Environment.NewLine);
            if(exists){
                if(File.ReadAllText(file)!=original)return 2;
                File.Replace(tmp,file,tmp+".bak");
            }else File.Move(tmp,file);
        }finally{if(File.Exists(tmp))File.Delete(tmp);}
        return action=="enable"?0:1;
    }
}
