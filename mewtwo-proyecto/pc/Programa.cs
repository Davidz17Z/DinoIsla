using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Aventura
{
    /// Abre la ventana. Las piezas de WebView2 van dentro del .exe: se sacan de ahí la primera vez que hacen falta.
    static class Programa
    {
        public static readonly string Carpeta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Aventura-juego");

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SetCurrentProcessExplicitAppUserModelID(string id);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr v);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr v, int como);

        [STAThread]
        static void Main()
        {
            using (var uno = new Mutex(true, "Local\\Aventura-juego", out bool primero))
            {
                SetCurrentProcessExplicitAppUserModelID("Aventura.Juego");   // en la barra de tareas es un programa, no «una ventana de otro»
                if (!primero) { TraeLaOtra(); return; }   // ya está abierto: dos a la vez se pisarían la partida
                AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
                {
                    byte[] b = Lee("pieza/" + new AssemblyName(e.Name).Name + ".dll");
                    return b == null ? null : Assembly.Load(b);
                };
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                try { Abre(); }
                catch (Exception e) { MessageBox.Show("El juego no se ha podido abrir.\n\n" + e.Message, "Aventura", MessageBoxButtons.OK, MessageBoxIcon.Error); }
            }
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static void Abre()
        {
            Directory.CreateDirectory(Carpeta);
            string arq = RuntimeInformation.ProcessArchitecture.ToString().ToLowerInvariant(), sitio = Path.Combine(Carpeta, "piezas", arq), dll = Path.Combine(sitio, "WebView2Loader.dll");
            byte[] n = Lee("nativa/" + arq);
            if (n == null) throw new NotSupportedException("Este tipo de procesador no sirve: " + arq);
            if (!File.Exists(dll) || new FileInfo(dll).Length != n.Length) { Directory.CreateDirectory(sitio); File.WriteAllBytes(dll, n); }
            CoreWebView2Environment.SetLoaderDllFolderPath(sitio);
            Application.Run(new Ventana());
        }

        static void TraeLaOtra()
        {
            int yo = Process.GetCurrentProcess().Id;
            foreach (var p in Process.GetProcesses())   // el archivo puede llamarse Aventura-v47.exe, Aventura (1).exe…
                if (p.Id != yo && p.ProcessName.StartsWith("Aventura", StringComparison.OrdinalIgnoreCase) && p.MainWindowHandle != IntPtr.Zero) { ShowWindow(p.MainWindowHandle, 5); SetForegroundWindow(p.MainWindowHandle); }
        }

        static byte[] Lee(string nombre)
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(nombre))
            {
                if (s == null) return null;
                var b = new byte[s.Length];
                for (int i = 0, k; i < b.Length && (k = s.Read(b, i, b.Length - i)) > 0; i += k) { }
                return b;
            }
        }
    }

    /// La ventana del juego. El juego va dentro del .exe y se abre con una dirección inventada que nunca sale a internet.
    class Ventana : Form
    {
        const string Casa = "aventura.invalid", Inicio = "https://" + Casa + "/index.html";
        static readonly Dictionary<string, string> Tipos = new Dictionary<string, string> { { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".webp", "image/webp" }, { ".mp3", "audio/mpeg" }, { ".bin", "application/octet-stream" } };
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(11, 18, 38) };
        readonly string recuerda = Path.Combine(Programa.Carpeta, "ventana.txt");
        // El icono, en los dos tamaños que pide Windows: el de la barra de tareas y el pequeño de la ventana
        readonly Icon grande = Dibujo(SystemInformation.IconSize), chico = Dibujo(SystemInformation.SmallIconSize);
        bool completa, puedeCerrar;

        [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr v, int que, IntPtr a, IntPtr b);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr v, IntPtr tras, int x, int y, int an, int al, uint como);
        [DllImport("user32.dll")] static extern bool RedrawWindow(IntPtr v, IntPtr r, IntPtr z, uint como);

        static Icon Dibujo(Size t)
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("icono")) return new Icon(s, t);
        }

        void PonIcono()
        {
            const int WM_SETICON = 0x80;
            if (!IsHandleCreated) return;
            for (int k = 0; k < 2; k++)   // primero se quita: si le llega el mismo, Windows no vuelve a pintar el marco
            {
                SendMessage(Handle, WM_SETICON, new IntPtr(k), IntPtr.Zero);
                SendMessage(Handle, WM_SETICON, new IntPtr(k), k == 0 ? chico.Handle : grande.Handle);
            }
            SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x37);   // el marco ha cambiado; sin moverla, ni darle otro tamaño, ni activarla
            RedrawWindow(Handle, IntPtr.Zero, IntPtr.Zero, 0x401);
        }

        public Ventana()
        {
            Text = "Aventura";
            BackColor = Color.FromArgb(11, 18, 38);
            Icon = grande;
            StartPosition = FormStartPosition.CenterScreen;
            MinimumSize = new Size(800, 480);
            var zona = Screen.PrimaryScreen.WorkingArea;
            ClientSize = new Size(Math.Min(1280, zona.Width * 4 / 5), Math.Min(720, zona.Height * 4 / 5));
            Controls.Add(web);
            web.KeyDown += (s, e) =>
            {
                if (e.KeyCode == Keys.F11 || e.KeyCode == Keys.Enter && e.Alt) { e.Handled = true; Completa(!completa); }
            };
            Completa(!(File.Exists(recuerda) && File.ReadAllText(recuerda).Trim() == "ventana"));
            Shown += (s, e) => PonIcono();
            Load += async (s, e) => { try { await Prepara(); } catch (Exception x) { Falla(x); } };
        }

        void Completa(bool si)
        {
            completa = si;
            if (si) { WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; }
            else { WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.Sizable; }
            if (IsHandleCreated) BeginInvoke((Action)PonIcono);   // al cambiar el marco, Windows lo olvida
            try { File.WriteAllText(recuerda, si ? "completa" : "ventana"); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }

        async Task Prepara()
        {
            // AVENTURA_PRUEBA: con qué más se abre en las pruebas (herramientas/probar-exe.mjs); normalmente no existe
            // La partida se guarda en la carpeta del usuario: cambiar el .exe por otro más nuevo no la toca
            var opciones = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required " + Environment.GetEnvironmentVariable("AVENTURA_PRUEBA"), "es");
            var entorno = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Programa.Carpeta, "datos"), opciones);
            await web.EnsureCoreWebView2Async(entorno);
            var c = web.CoreWebView2;
            var a = c.Settings;
            a.AreDefaultContextMenusEnabled = false;
            a.AreBrowserAcceleratorKeysEnabled = false;   // Ctrl+W, F5… no cierran ni recargan el juego
            a.IsStatusBarEnabled = false;
            a.IsZoomControlEnabled = false;
            a.IsSwipeNavigationEnabled = false;
            a.IsGeneralAutofillEnabled = false;
            a.IsPasswordAutosaveEnabled = false;
            a.IsReputationCheckingRequired = false;       // nada que mirar en internet
            a.AreDevToolsEnabled = false;
            c.AddWebResourceRequestedFilter("http://*", CoreWebView2WebResourceContext.All);
            c.AddWebResourceRequestedFilter("https://*", CoreWebView2WebResourceContext.All);
            c.WebResourceRequested += (s, e) => e.Response = Responde(entorno, new Uri(e.Request.Uri));
            // Los enlaces de los créditos se abren en el navegador de siempre
            c.NewWindowRequested += (s, e) => { e.Handled = true; Fuera(e.Uri); };
            c.NavigationStarting += (s, e) => { if (new Uri(e.Uri).Host != Casa) { e.Cancel = true; Fuera(e.Uri); } };
            c.WebMessageReceived += (s, e) => { if (e.TryGetWebMessageAsString() == "sal") Close(); };
            // Si se cierra la parte que dibuja (poca memoria, la gráfica…), el juego se vuelve a abrir con la partida guardada
            c.ProcessFailed += (s, e) =>
            {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) c.Reload();
                else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { puedeCerrar = true; Application.Restart(); }
            };
            c.Navigate(Inicio);
            web.Focus();
        }

        static CoreWebView2WebResourceResponse Responde(CoreWebView2Environment entorno, Uri u)
        {
            Stream s = null;
            if (u.Host == Casa && Tipos.TryGetValue(Path.GetExtension(u.AbsolutePath), out string tipo))
                s = Assembly.GetExecutingAssembly().GetManifestResourceStream("juego" + u.AbsolutePath);
            else tipo = "text/plain";
            return s == null ? entorno.CreateWebResourceResponse(null, 404, "Not Found", "") : entorno.CreateWebResourceResponse(s, 200, "OK", "Content-Type: " + tipo + "\r\nContent-Length: " + s.Length);
        }

        static void Fuera(string uri)
        {
            if (!uri.StartsWith("https://", StringComparison.Ordinal) && !uri.StartsWith("http://", StringComparison.Ordinal)) return;
            try { Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true }); } catch (System.ComponentModel.Win32Exception) { }
        }

        void Falla(Exception x)
        {
            if (x is WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show("Falta «WebView2», una pieza gratuita de Microsoft con la que se dibuja el juego.\n\n¿Abrir la página de Microsoft para descargarla?", "Aventura", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                    Fuera("https://developer.microsoft.com/microsoft-edge/webview2/");
            }
            else MessageBox.Show("El juego no se ha podido abrir.\n\n" + x.Message, "Aventura", MessageBoxButtons.OK, MessageBoxIcon.Error);
            puedeCerrar = true;
            Close();
        }

        // Antes de cerrar se guarda la partida (como mucho se espera un segundo)
        protected override async void OnFormClosing(FormClosingEventArgs e)
        {
            base.OnFormClosing(e);
            if (puedeCerrar || web.CoreWebView2 == null) return;
            e.Cancel = true;
            puedeCerrar = true;
            try { await Task.WhenAny(web.ExecuteScriptAsync("window.appFuera&&appFuera()"), Task.Delay(1000)); await Task.Delay(150); } catch (Exception) { /* ya se estaba cerrando */ }
            Close();
        }
    }
}
