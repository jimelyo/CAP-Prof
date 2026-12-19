// Lanzador de CAP Prof para Windows.
// Inicia el proceso de Electron ("CAP Prof Electron.exe") con --no-sandbox.
// Motivo: en algunos Windows 10 22H2 y Windows 11, Chromium se cierra al instante
// (código 0x80000003) si arranca con su sandbox activo. La app solo carga contenido
// local propio, así que se arranca sin sandbox. Se compila con csc.exe (incluido en
// Windows) mediante tools/build-launcher.ps1 y se copia con tools/after-pack.cjs.
using System;
using System.Diagnostics;
using System.IO;
using System.Text;

static class CapProfLauncher
{
    [STAThread]
    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string target = Path.Combine(dir, "CAP Prof Electron.exe");
        if (!File.Exists(target))
        {
            return 1;
        }

        StringBuilder extra = new StringBuilder("--no-sandbox");
        foreach (string arg in args)
        {
            extra.Append(' ');
            if (arg.Length > 0 && arg.IndexOfAny(new[] { ' ', '\t', '"' }) >= 0)
            {
                extra.Append('"').Append(arg.Replace("\"", "\\\"")).Append('"');
            }
            else
            {
                extra.Append(arg);
            }
        }

        ProcessStartInfo psi = new ProcessStartInfo(target);
        psi.UseShellExecute = false;
        psi.WorkingDirectory = dir;
        psi.Arguments = extra.ToString();

        Process child = Process.Start(psi);
        if (child == null)
        {
            return 1;
        }
        child.WaitForExit();
        return child.ExitCode;
    }
}
