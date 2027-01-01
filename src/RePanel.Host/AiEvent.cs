using System.IO.Pipes;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

internal sealed record AiEvent(string Source,string Id,string State)
{
    const string Pipe="RePanel.AI.Status.v1";
    public bool Valid() => Source is ("ChatGPT" or "Codex" or "Claude" or "Gemini" or "Antigravity")
        && State is ("running" or "done" or "error") && Id!=null && Regex.IsMatch(Id,@"\A[a-f0-9]{12}\z");
    public void Post(NotificationStore notices) => notices.Activity(Source,Id,State);
    public static async Task Bridge(NotificationStore notices,CancellationToken cancel)
    {
        while(!cancel.IsCancellationRequested)
        {
            try{
                using var server=new NamedPipeServerStream(Pipe,PipeDirection.InOut,1,PipeTransmissionMode.Byte,
                    PipeOptions.Asynchronous|PipeOptions.CurrentUserOnly);
                await server.WaitForConnectionAsync(cancel);
                using var timeout=CancellationTokenSource.CreateLinkedTokenSource(cancel);
                timeout.CancelAfter(1500);
                var frame=new byte[128];
                await server.ReadExactlyAsync(frame,timeout.Token);
                var fields=Encoding.ASCII.GetString(frame).TrimEnd('\0').Split('|');
                if(fields.Length!=3)continue;
                var evt=new AiEvent(fields[0],fields[1],fields[2]);
                if(!evt.Valid())continue;
                evt.Post(notices);
                await server.WriteAsync(new byte[]{1},timeout.Token);
            }catch(OperationCanceledException){}catch(IOException){await Task.Delay(100,cancel);}
            catch(UnauthorizedAccessException){return;}
        }
    }
    public static async Task Hook(string source,string state)
    {
        // Never forward hook input, transcript, file paths or original session IDs.
        try{
            string session="local";
            try{
                using var json=await JsonDocument.ParseAsync(Console.OpenStandardInput());
                var root=json.RootElement;
                if(root.ValueKind==JsonValueKind.Object){
                    foreach(var key in new[]{"conversationId","conversation_id","session_id","sessionId","thread_id","thread-id"}){
                        if(root.TryGetProperty(key,out var field)&&field.ValueKind==JsonValueKind.String){
                            var candidate=field.GetString();
                            if(!string.IsNullOrEmpty(candidate)){session=candidate;break;}
                        }
                    }
                }
            }catch(Exception e) when(e is JsonException or IOException or InvalidOperationException){}
            var id=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(source+"|"+session)))[..12].ToLowerInvariant();
            if(!new AiEvent(source,id,state).Valid())return;
            using var pipe=new NamedPipeClientStream(".",Pipe,PipeDirection.InOut,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification);
            using var timeout=new CancellationTokenSource(1000);
            await pipe.ConnectAsync(400,timeout.Token);
            var frame=new byte[128];
            Encoding.ASCII.GetBytes(source+"|"+id+"|"+state).CopyTo(frame,0);
            await pipe.WriteAsync(frame,timeout.Token);
            await pipe.ReadExactlyAsync(new byte[1],timeout.Token);
        }catch(Exception e) when(e is IOException or TimeoutException or OperationCanceledException or JsonException or UnauthorizedAccessException or InvalidOperationException){}
    }
    public static void Templates()
    {
        var path=OperatingSystem.IsWindows()?Environment.ProcessPath!:Environment.ProcessPath!.Replace('\\','/');
        if(path.IndexOfAny(new[]{'$',(char)96,'%','!','"'})>=0)throw new IOException("Choose a simple folder path for RePanel.");
        var dir=Path.Combine(Environment.CurrentDirectory,"AI-Setup");
        Directory.CreateDirectory(dir);
        foreach(var source in new[]{"Codex","Claude","Antigravity"}){
            object[] Action(string state)=>new object[]{new {type="command",command=$"\"{path}\" --ai-hook {source} {state}",timeout=5}};
            object[] Group(string state)=>new object[]{new { hooks=Action(state) }};
            object config=source=="Antigravity" ? new {RePanel=new {PreInvocation=Action("running"),Stop=Action("done")}}
                : new {hooks=new {UserPromptSubmit=Group("running"),Stop=Group("done")}};
            File.WriteAllText(Path.Combine(dir,source+".json"),JsonSerializer.Serialize(config,new JsonSerializerOptions{WriteIndented=true}));
        }
    }
}
