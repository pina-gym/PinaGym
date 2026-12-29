# Daftar semua jendela tingkat atas milik PinaGym.exe (dipakai uji otomatis).
Add-Type -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public static class PgWin {
  delegate bool P(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(P p, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);
  [StructLayout(LayoutKind.Sequential)] struct R { public int L, T, Rt, B; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  public static List<string> List(int[] pids) {
    var o = new List<string>(); var set = new HashSet<int>(pids);
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (set.Contains((int)p)) {
      var t = new StringBuilder(256); var c = new StringBuilder(256); GetWindowTextW(h, t, 256); GetClassNameW(h, c, 256); R r; GetWindowRect(h, out r);
      o.Add(string.Format("{0}|{1}|{2}|{3}x{4}|{5}|{6}", p, IsWindowVisible(h) ? "tampil" : "tersembunyi", IsIconic(h) ? "kecil" : "-", r.Rt - r.L, r.B - r.T, t, c)); }
      return true; }, IntPtr.Zero);
    return o;
  }
}
'@
function Get-JendelaPinaGym { $p = @(Get-Process PinaGym -ErrorAction SilentlyContinue | ForEach-Object Id); if ($p.Count) { [PgWin]::List([int[]]$p) } }
# jendela utama: tampil, berjudul PinaGym, dan berukuran wajar
function Test-JendelaTampil { @(Get-JendelaPinaGym | Where-Object { $_ -match '^\d+\|tampil\|-\|(\d+)x(\d+)\|PinaGym\|' -and [int]$Matches[1] -gt 300 -and [int]$Matches[2] -gt 300 }).Count -gt 0 }
