// DiskQueue.cs - every file the write queue keeps (journal, parked writes, owed match count) is written by ONE background
// thread, in the order asked for: a slow disk never stops the game.
// What the crash safety needs is the ORDER between the files and the database, not that the game waits: UcoDb waits for
// Flushed() in the background before it sends (a write is in the journal before the database gets it, the "-" line of a
// landed write is there before its marker is deleted).
// "On the disk" = fsync, not only handed to the system: after a power cut the journal must not come back older than
// the database, its landed writes would be sent again. A file that could not be written (disk full) = Flushed() says
// false until the whole file is written again or deleted.
using System.Collections.Concurrent;

namespace UCOLoader;

internal sealed class DiskQueue
{
    private enum Kind { Append, Write, Delete, Mark }

    private sealed record Op(Kind Kind, string Path, Func<string>? Text, TaskCompletionSource<bool>? Done);

    private readonly BlockingCollection<Op> _ops = new();
    private readonly Thread _thread;
    private readonly HashSet<string> _unsynced = new();   // appended, not fsynced yet (this thread only)
    private readonly HashSet<string> _broken = new();     // a line of it is missing: not true again before a whole write / delete
    private readonly Action<string, string> _error;   // (file, message), called on this thread

    public DiskQueue(string name, Action<string, string> error)
    {
        _error = error;
        _thread = new Thread(Run) { IsBackground = true, Name = name };
        _thread.Start();
    }

    /// <summary>lines at the end of a file; the text (with its line ends) is made on the disk thread too</summary>
    public void Append(string path, Func<string> text) => Add(new Op(Kind.Append, path, text, null));

    /// <summary>the whole file: .tmp, then renamed over it - on an error the old file stays and no .tmp is left</summary>
    public void Write(string path, Func<string> text) => Add(new Op(Kind.Write, path, text, null));

    public void Delete(string path) => Add(new Op(Kind.Delete, path, null, null));

    /// <summary>done when everything asked for until now was tried; true = all of it is on the disk, false = a file
    /// misses a line (see the log)</summary>
    public Task<bool> Flushed()
    {
        var t = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        Add(new Op(Kind.Mark, "", null, t));
        return t.Task;
    }

    /// <summary>plugin unload: write what is left, at most this long; false = the disk did not answer in time</summary>
    public bool Close(int ms)
    {
        if (!_ops.IsAddingCompleted)
            _ops.CompleteAdding();
        return _thread.Join(ms);
    }

    private void Add(Op op)
    {
        if (_ops.IsAddingCompleted)
            Do([op]);   // after Close (nothing should come any more): written here rather than lost
        else
            _ops.Add(op);
    }

    private void Run()
    {
        var group = new List<Op>();
        foreach (var first in _ops.GetConsumingEnumerable())
        {
            group.Clear();
            group.Add(first);
            while (group.Count < 1024 && _ops.TryTake(out var more))
                group.Add(more);
            Do(group);
        }
    }

    private void Do(List<Op> ops)
    {
        for (var i = 0; i < ops.Count; i++)
        {
            var op = ops[i];
            try
            {
                switch (op.Kind)
                {
                    case Kind.Append:
                        // lines for the same file that wait behind each other = one write
                        var text = op.Text!();
                        if (i + 1 < ops.Count && ops[i + 1].Kind == Kind.Append && ops[i + 1].Path == op.Path)
                        {
                            var all = new System.Text.StringBuilder(text);
                            while (i + 1 < ops.Count && ops[i + 1].Kind == Kind.Append && ops[i + 1].Path == op.Path)
                                all.Append(ops[++i].Text!());
                            text = all.ToString();
                        }
                        // after a line that was cut off in the middle: a new line first, or this one is lost with it
                        if (_broken.Contains(op.Path))
                            text = "\n" + text;
                        _unsynced.Add(op.Path);
                        File.AppendAllText(op.Path, text);
                        break;
                    case Kind.Write:
                        var tmp = op.Path + ".tmp";
                        try
                        {
                            File.WriteAllText(tmp, op.Text!());
                            Sync(tmp);
                            File.Move(tmp, op.Path, overwrite: true);
                            _unsynced.Remove(op.Path);
                            _broken.Remove(op.Path);
                        }
                        catch (Exception)
                        {
                            // a half / not moved .tmp must not stay: it would be taken for the file at the next start
                            TryDelete(tmp);
                            throw;
                        }
                        break;
                    case Kind.Delete:
                        // a delete can be undone by a power cut: then the file comes back with its last lines in it
                        if (_unsynced.Remove(op.Path) && File.Exists(op.Path))
                            Sync(op.Path);
                        File.Delete(op.Path);
                        _broken.Remove(op.Path);
                        break;
                    case Kind.Mark:
                        foreach (var path in _unsynced.ToArray())
                        {
                            _unsynced.Remove(path);
                            try
                            {
                                Sync(path);
                            }
                            catch (Exception e)
                            {
                                _broken.Add(path);
                                _error(Path.GetFileName(path), e.Message);
                            }
                        }
                        op.Done!.TrySetResult(_broken.Count == 0);
                        break;
                }
            }
            catch (Exception e)
            {
                if (op.Kind != Kind.Mark)
                    _broken.Add(op.Path);
                _error(Path.GetFileName(op.Path), e.Message);
            }
        }
    }

    private static void Sync(string path)
    {
        using var h = File.OpenHandle(path, FileMode.Open, FileAccess.Write, FileShare.ReadWrite | FileShare.Delete);
        RandomAccess.FlushToDisk(h);
    }

    private static void TryDelete(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception)
        {
            // deleted with the file itself (UcoDb.CompactJournalIfNeeded)
        }
    }
}
