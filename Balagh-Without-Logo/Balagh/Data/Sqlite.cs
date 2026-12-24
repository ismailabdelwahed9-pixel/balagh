using System.Runtime.InteropServices;
using System.Text;

namespace Balagh.Data;

// Small SQLite adapter using the SQLite library supplied with Windows.
// On Linux, install the system sqlite3 library.
internal sealed class Sqlite : IDisposable
{
    private const string Library = "balagh_sqlite";
    private IntPtr db;
    // Choose the native SQLite library available on the host operating system.
    static Sqlite()
    {
        NativeLibrary.SetDllImportResolver(typeof(Sqlite).Assembly, (name, assembly, path) =>
            name == Library ? NativeLibrary.Load(OperatingSystem.IsWindows() ? "winsqlite3.dll" : "libsqlite3.so.0") : IntPtr.Zero);
    }
    // Native functions below open connections, prepare statements and read results.
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_open([MarshalAs(UnmanagedType.LPUTF8Str)] string filename, out IntPtr db);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_close(IntPtr db);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern IntPtr sqlite3_errmsg(IntPtr db);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_prepare_v2(IntPtr db, [MarshalAs(UnmanagedType.LPUTF8Str)] string sql, int length, out IntPtr statement, IntPtr tail);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_bind_text(IntPtr statement, int index, [MarshalAs(UnmanagedType.LPUTF8Str)] string value, int length, IntPtr destructor);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_bind_null(IntPtr statement, int index);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_step(IntPtr statement);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_finalize(IntPtr statement);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_column_count(IntPtr statement);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern IntPtr sqlite3_column_name(IntPtr statement, int column);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern IntPtr sqlite3_column_text(IntPtr statement, int column);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern long sqlite3_last_insert_rowid(IntPtr db);
    [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
    private static extern int sqlite3_busy_timeout(IntPtr db, int milliseconds);
    // Open the database and wait briefly when another connection holds a lock.
    public Sqlite(string path)
    {
        if (sqlite3_open(path, out db) != 0) throw Error();
        sqlite3_busy_timeout(db, 5000);
    }
    private Exception Error() => new InvalidOperationException(Marshal.PtrToStringUTF8(sqlite3_errmsg(db)) ?? "SQLite error");
    // Execute one SQL statement and return each row as a dictionary of text values.
    public List<Dictionary<string, string?>> Query(string sql, params string?[] args)
    {
        if (sqlite3_prepare_v2(db, sql, -1, out var statement, IntPtr.Zero) != 0) throw Error();
        try
        {
            // SQLite placeholders start at 1, while the C# array starts at 0.
            for (int i = 0; i < args.Length; i++)
            {
                int result = args[i] is null ? sqlite3_bind_null(statement, i + 1)
                    : sqlite3_bind_text(statement, i + 1, args[i]!, -1, new IntPtr(-1));
                if (result != 0) throw Error();
            }
            var rows = new List<Dictionary<string, string?>>();
            int step;
            // SQLite returns 100 for a row and 101 when the statement is complete.
            while ((step = sqlite3_step(statement)) == 100)
            {
                var row = new Dictionary<string, string?>();
                for (int i = 0; i < sqlite3_column_count(statement); i++)
                    row[Marshal.PtrToStringUTF8(sqlite3_column_name(statement, i))!] =
                        Marshal.PtrToStringUTF8(sqlite3_column_text(statement, i));
                rows.Add(row);
            }
            if (step != 101) throw Error();
            return rows;
        }
        // Release the native statement even when execution fails.
        finally { sqlite3_finalize(statement); }
    }
    // The last inserted row ID is specific to this connection.
    public long LastId => sqlite3_last_insert_rowid(db);
    public void Dispose() { if (db != IntPtr.Zero) { sqlite3_close(db); db = IntPtr.Zero; } }
}
