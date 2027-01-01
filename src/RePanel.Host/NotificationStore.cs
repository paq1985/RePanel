public record Notice(long Id, string Source, string Title, string Message, DateTimeOffset At);
public sealed class NotificationStore
{
    private readonly object gate = new();
    private readonly Queue<Notice> queue = new();
    private long sequence;
    readonly Dictionary<string,DateTimeOffset> running=new();
    public void Activity(string source,string id,string state){
        lock(gate){
            var key=source+":"+id;
            var now=DateTimeOffset.UtcNow;
            if(state=="running"){
                if(running.TryGetValue(key,out var last)&&now-last<TimeSpan.FromHours(4))return;
                if(running.Count>=256)running.Remove(running.MinBy(entry=>entry.Value).Key);
                running[key]=now;
            }else if(!running.Remove(key))return;
            Add(source,"RP:"+state+":"+id,"");
        }
    }
    public void Add(string source, string title, string message)
    {
        lock (gate)
        {
            queue.Enqueue(new Notice(++sequence, source, title, message, DateTimeOffset.UtcNow));
            while (queue.Count > 30) queue.Dequeue();
        }
    }
    public Notice[] Snapshot() { lock (gate) return queue.Reverse().ToArray(); }
}
