public record Notice(long Id, string Source, string Title, string Message, DateTimeOffset At);
public sealed class NotificationStore
{
    private readonly object gate = new();
    private readonly Queue<Notice> queue = new();
    private long sequence;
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
