package com.aventura.juego;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.ComponentName;
import android.app.ApplicationExitInfo;
import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.SystemClock;
import android.view.Choreographer;
import android.view.Display;
import android.view.Surface;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

/**
 * La ventana del juego. El juego va dentro de la app, en assets/juego (lo pone herramientas/app.mjs), y se abre con una dirección inventada
 * que nunca sale a internet: así el navegador lo trata como una página segura y guarda bien la partida.
 */
public class MainActivity extends Activity {
    // Dirección que Google reserva para esto: no existe en internet
    private static final String CASA = "appassets.androidplatform.net", INICIO = "https://" + CASA + "/index.html";
    private static final int ABRE = 1, GUARDA = 2;
    private static final Map<String, String> TIPOS = new HashMap<>();
    static {
        TIPOS.put("html", "text/html"); TIPOS.put("js", "text/javascript"); TIPOS.put("webp", "image/webp"); TIPOS.put("mp3", "audio/mpeg"); TIPOS.put("bin", "application/octet-stream");
    }

    private WebView web;
    private ValueCallback<Uri[]> elegido;   // la página espera a que se elija un archivo
    private String porGuardar;
    private Prisa prisa;
    private Vigila vigila;
    private volatile int forma = 0;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        p.preferredDisplayModeId = masRapido();
        getWindow().setAttributes(p);
        abre();
    }

    // La misma resolución de ahora, con la mayor cantidad de cuadros por segundo que dé la pantalla
    private int masRapido() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode mejor = d.getMode();
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == mejor.getPhysicalWidth() && m.getPhysicalHeight() == mejor.getPhysicalHeight() && m.getRefreshRate() > mejor.getRefreshRate()) mejor = m;
        return mejor.getModeId();
    }

    private float hz() {
        float m = 60;
        for (Display.Mode x : getWindowManager().getDefaultDisplay().getSupportedModes()) m = Math.max(m, x.getRefreshRate());
        return m;
    }

    // Con pantalla «adaptable», Android mira a cuántos cuadros va cada cosa que hay en pantalla y baja la pantalla hasta ahí: si el juego anda un rato
    // cerca de 60, se queda en 60 para siempre. Lo que pide cada superficie cuenta según lo que ocupa: por eso esta es una franja transparente grande
    // (dos puntos en una esquina no pesaban nada). El vigilante mira cada poco a cuánto deja ir de verdad el teléfono y, si baja, lo vuelve a pedir
    // de otra manera. Lo que va pasando sale en Ajustes → Imagen y en el diagnóstico
    private class Vigila implements Runnable, Choreographer.FrameCallback {
        private final long inicio = SystemClock.elapsedRealtime();
        private final ArrayList<String> pasos = new ArrayList<>();
        private final long[] huecos = new long[40];
        private long desde, antes, plan, calma = 0;
        private int n, malas = 0, intentos = 0;
        private float ultima = 0;
        private volatile float real = 0;

        @Override public void run() {
            if (isFinishing() || vigila != this) return;   // si se volvió a abrir el juego, hay otro vigilante
            if (!hasWindowFocus()) { web.postDelayed(this, 3000); return; }
            desde = antes = 0; n = 0; plan = 0;
            if (Build.VERSION.SDK_INT >= 33) Choreographer.getInstance().postVsyncCallback(d -> {   // cada cuánto piensa Android enseñar un cuadro nuestro, vaya como vaya el juego
                Choreographer.FrameTimeline[] l = d.getFrameTimelines();
                for (int i = 1; i < l.length; i++) {
                    long h = l[i].getExpectedPresentationTimeNanos() - l[i - 1].getExpectedPresentationTimeNanos();
                    if (h > 2_000_000L && (plan == 0 || h < plan)) plan = h;
                }
            });
            Choreographer.getInstance().postFrameCallback(this);
        }
        @Override public void doFrame(long ahora) {
            if (desde == 0) desde = ahora;
            else if (n < huecos.length && ahora > antes) huecos[n++] = ahora - antes;
            antes = ahora;
            if (n < huecos.length && ahora - desde < 600_000_000L) { Choreographer.getInstance().postFrameCallback(this); return; }
            if (n > 5) {
                // el más corto de cada cuatro, y no la media: así un cuadro que tarda en dibujarse no parece un tope del teléfono
                Arrays.sort(huecos, 0, n);
                mide(1e9f / (plan > 0 ? Math.min(plan, huecos[n / 4]) : huecos[n / 4]));
            }
            web.postDelayed(this, 2500);
        }
        private void mide(float v) {
            real = v;
            long t = SystemClock.elapsedRealtime();
            boolean bien = v > hz() * .88f;
            if (Math.abs(v - ultima) > ultima * .15f) {
                apunta(t, Math.round(v) + " (pantalla " + Math.round(getWindowManager().getDefaultDisplay().getRefreshRate()) + ")");
                if (bien) web.evaluateJavascript("window.appPrisa&&appPrisa()", null);   // otra vez deprisa: que el juego vuelva a intentar pasar de 60
                ultima = v;
            }
            if (bien) { malas = 0; if (t - calma > 20000) intentos = 0; return; }
            if (++malas < 2 || t < calma) return;
            malas = 0;
            if (++intentos % 5 == 0) calma = t + Math.min(300_000L, 20_000L * intentos / 5);   // si nada sirve, no se insiste sin parar: cada cambio puede dar un tironcito
            pon((forma + 1) % 5);
            apunta(t, "pide " + (char) ('A' + forma));
        }
        private synchronized void apunta(long t, String q) {
            if (pasos.size() > 13) pasos.remove(3);
            pasos.add((t - inicio) / 1000 + " s: " + q);
        }
        synchronized String cuenta() { return pasos.isEmpty() ? "sin medir" : Math.round(real) + " (" + (char) ('A' + forma) + "; " + String.join(", ", pasos) + ")"; }
    }

    // Las cinco maneras de pedirlo: A y C, el modo de pantalla más rápido; B y D, la velocidad; E, solo la franja. C lleva la franja a pantalla entera y D va sin ella
    private void pon(int f) {
        forma = f;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = f == 0 || f == 2 ? masRapido() : 0;
        p.preferredRefreshRate = f == 1 || f == 3 ? hz() : 0;
        getWindow().setAttributes(p);
        if (prisa != null) {
            prisa.setLayoutParams(franja());
            prisa.setVisibility(f == 3 ? View.GONE : View.VISIBLE);
            prisa.pide(prisa.getHolder());
        }
        if (Build.VERSION.SDK_INT >= 35) try {
            View.class.getMethod("setRequestedFrameRate", float.class).invoke(getWindow().getDecorView(), f == 4 ? -4f : hz());   // -4: «alta», sin número
        } catch (ReflectiveOperationException | RuntimeException e) { /* este teléfono no lo tiene */ }
    }
    private FrameLayout.LayoutParams franja() {
        return new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, forma == 2 ? FrameLayout.LayoutParams.MATCH_PARENT : Math.max(64, Math.min(getResources().getDisplayMetrics().heightPixels, getResources().getDisplayMetrics().widthPixels) / 4));
    }

    // La franja: no se ve, no se toca y se dibuja una sola vez
    private class Prisa extends SurfaceView implements SurfaceHolder.Callback {
        Prisa() {
            super(MainActivity.this);
            setZOrderOnTop(true);
            getHolder().setFormat(PixelFormat.TRANSLUCENT);
            getHolder().addCallback(this);
        }
        @Override public void surfaceCreated(SurfaceHolder h) { pide(h); }
        @Override public void surfaceChanged(SurfaceHolder h, int f, int a, int b) { pide(h); }
        @Override public void surfaceDestroyed(SurfaceHolder h) { }
        private void pide(SurfaceHolder h) {
            if (Build.VERSION.SDK_INT < 30 || !h.getSurface().isValid()) return;
            try {
                android.graphics.Canvas c = h.lockCanvas();
                if (c != null) { c.drawColor(0, android.graphics.PorterDuff.Mode.CLEAR); h.unlockCanvasAndPost(c); }
                if (Build.VERSION.SDK_INT >= 31) h.getSurface().setFrameRate(hz(), forma == 2 ? Surface.FRAME_RATE_COMPATIBILITY_FIXED_SOURCE : Surface.FRAME_RATE_COMPATIBILITY_DEFAULT, Surface.CHANGE_FRAME_RATE_ALWAYS);
                else h.getSurface().setFrameRate(hz(), Surface.FRAME_RATE_COMPATIBILITY_DEFAULT);
            } catch (RuntimeException e) { /* sin esto se juega igual */ }
        }
    }

    private void abre() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 18, 38));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                    // donde se guarda la partida
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);                              // la letra grande del teléfono no descoloca los menús
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Puente(), "AppAndroid");
        web.setWebViewClient(new Cliente());
        web.setWebChromeClient(new Ventana());
        FrameLayout caja = new FrameLayout(this);
        caja.addView(web);
        prisa = null;
        if (Build.VERSION.SDK_INT >= 30) caja.addView(prisa = new Prisa(), franja());
        setContentView(caja);
        if (vigila != null) web.removeCallbacks(vigila);
        web.postDelayed(vigila = new Vigila(), 2500);
        if (Build.VERSION.SDK_INT >= 35) try {   // lo mismo, dicho como lo entiende Android 15
            View.class.getMethod("setRequestedFrameRate", float.class).invoke(web, hz());
            getWindow().getClass().getMethod("setFrameRatePowerSavingsBalanced", boolean.class).invoke(getWindow(), false);
        } catch (ReflectiveOperationException | RuntimeException e) { /* este teléfono no lo tiene */ }
        pantallaCompleta();
        web.loadUrl(INICIO);
    }

    private class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!CASA.equals(u.getHost())) return "https".equals(u.getScheme()) || "http".equals(u.getScheme()) ? falta() : null;
            String ruta = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", ""), tipo = TIPOS.get(ruta.substring(ruta.lastIndexOf('.') + 1));
            if (tipo == null || ruta.contains("..")) return falta();
            try {
                return new WebResourceResponse(tipo, tipo.startsWith("text/") ? "utf-8" : null, getAssets().open("juego/" + ruta));
            } catch (IOException e) {
                return falta();
            }
        }
        private WebResourceResponse falta() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
        // Los enlaces de los créditos se abren en el navegador, no dentro del juego
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (CASA.equals(r.getUrl().getHost())) return false;
            String e = r.getUrl().getScheme();
            if ("https".equals(e) || "http".equals(e)) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException x) { /* no hay navegador */ }
            return true;
        }
        // Android puede cerrar la parte que dibuja si falta memoria: se vuelve a abrir el juego, con la partida guardada
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web || isFinishing()) return true;
            String que = d.didCrash() ? "la página del juego se cayó" : "Android cerró la página del juego para tener memoria";
            if (hasWindowFocus() && reinicia(que)) return true;
            apunta(que, !hasWindowFocus());
            v.destroy();
            abre();
            return true;
        }
    }

    private SharedPreferences cortes() { return getSharedPreferences("cortes", MODE_PRIVATE); }

    // Se escribe en el momento: justo después la app se cierra
    private void apunta(String que, boolean fondo) {
        cortes().edit().putLong("t", System.currentTimeMillis()).putString("que", que).putBoolean("fondo", fondo).commit();
    }

    // Cierra la app entera y la abre otra vez: es la única manera segura de recuperar los gráficos y la memoria. false: ya van varias seguidas, no insiste
    private boolean reinicia(String que) {
        long ahora = System.currentTimeMillis();
        boolean seguido = ahora - cortes().getLong("desde", 0) < 240_000;
        int n = seguido ? cortes().getInt("n", 0) + 1 : 1;
        if (n > 4) return false;
        SharedPreferences.Editor e = cortes().edit().putInt("n", n);
        if (!seguido) e.putLong("desde", ahora);
        e.commit();
        apunta(que, false);
        startActivity(Intent.makeRestartActivityTask(new ComponentName(this, MainActivity.class)));
        Runtime.getRuntime().exit(0);
        return true;
    }

    private class Ventana extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (elegido != null) elegido.onReceiveValue(null);
            elegido = cb;
            try {
                startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ABRE);
            } catch (ActivityNotFoundException e) {
                elegido = null;
                return false;
            }
            return true;
        }
        @Override public boolean onConsoleMessage(ConsoleMessage m) {
            if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) android.util.Log.e("Aventura", m.message() + " · " + m.sourceId() + ":" + m.lineNumber());
            else if (m.message().startsWith("AVENTURA")) android.util.Log.i("Aventura", m.message());
            return true;
        }
    }

    // Lo que la página no puede hacer sola (la usa aventura/app.js)
    private class Puente {
        // Para el diagnóstico: a cuánto va la pantalla de verdad y si el teléfono está ahorrando o caliente
        @JavascriptInterface public String pantalla() {
            Display d = getWindowManager().getDefaultDisplay();
            PowerManager e = getSystemService(PowerManager.class);
            return Math.round(d.getRefreshRate()) + " Hz ahora, máximo " + Math.round(hz()) + " Hz · la app va a " + vigila.cuenta() + " · Android " + Build.VERSION.RELEASE + " · ahorro de batería " + (e.isPowerSaveMode() ? "sí" : "no")
                + (Build.VERSION.SDK_INT >= 29 ? " · calor " + e.getCurrentThermalStatus() + " de 6" : "");
        }
        // Cuánto se calienta, de 0 a 6 (Android 10 o más; si no lo dice, 0): con calor, el juego baja la calidad antes de que el teléfono se frene solo
        @JavascriptInterface public int calor() {
            return Build.VERSION.SDK_INT >= 29 ? getSystemService(PowerManager.class).getCurrentThermalStatus() : 0;
        }
        // Lo pide la página si se corta la gráfica (aventura/cortes.js) o si no puede abrirse (aventura/carga.html)
        @JavascriptInterface public boolean reabre(String que) { return hasWindowFocus() && reinicia(que); }
        // Por qué se cerró la última vez, si no lo cuenta la propia página. Solo se dice una vez
        @JavascriptInterface public String corte() {
            SharedPreferences p = cortes();
            String que = p.getString("que", null);
            if (que == null) return "";
            String r = "{\"t\":" + p.getLong("t", 0) + ",\"que\":" + org.json.JSONObject.quote(que) + ",\"fondo\":" + p.getBoolean("fondo", false) + "}";
            p.edit().remove("que").apply();
            return r;
        }
        @JavascriptInterface public String memoria() {
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            getSystemService(ActivityManager.class).getMemoryInfo(m);
            return "teléfono: " + (m.availMem >> 20) + " MB libres de " + (m.totalMem >> 20) + (m.lowMemory ? " (justo de memoria)" : "");
        }
        // Lo que Android apuntó de los últimos cierres de la app: motivo y memoria que ocupaba
        @JavascriptInterface public String salidas() {
            if (Build.VERSION.SDK_INT < 30) return "";
            StringBuilder s = new StringBuilder();
            try {
                for (ApplicationExitInfo i : getSystemService(ActivityManager.class).getHistoricalProcessExitReasons(getPackageName(), 0, 5))
                    s.append(s.length() > 0 ? " | " : "").append(new java.text.SimpleDateFormat("d/M HH:mm", java.util.Locale.ROOT).format(new java.util.Date(i.getTimestamp())))
                        .append(" motivo ").append(i.getReason()).append(" (").append(i.getDescription()).append("), ").append(i.getRss() >> 10).append(" MB");
            } catch (RuntimeException e) { /* este teléfono no lo da */ }
            return s.toString();
        }
        @JavascriptInterface public void copia(String t) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Aventura", t)));
        }
        @JavascriptInterface public void guarda(String nombre, String t) {
            runOnUiThread(() -> {
                porGuardar = t;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, nombre), GUARDA);
                } catch (ActivityNotFoundException e) { porGuardar = null; avisa("No se puede guardar aquí. Usa «Copiar»."); }
            });
        }
    }

    private void avisa(String t) { web.evaluateJavascript("window.appAvisa&&appAvisa(" + org.json.JSONObject.quote(t) + ")", null); }

    @Override protected void onActivityResult(int que, int ok, Intent d) {
        Uri u = ok == RESULT_OK && d != null ? d.getData() : null;
        if (que == ABRE && elegido != null) {
            elegido.onReceiveValue(u == null ? null : new Uri[]{u});
            elegido = null;
        } else if (que == GUARDA && porGuardar != null) {
            String t = porGuardar;
            porGuardar = null;
            if (u != null) try (OutputStream s = getContentResolver().openOutputStream(u)) {
                s.write(t.getBytes(StandardCharsets.UTF_8));
                avisa("Partida guardada en ese archivo.");
            } catch (IOException | RuntimeException e) { avisa("No se pudo guardar el archivo."); }
        }
    }

    private void pantallaCompleta() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override public void onWindowFocusChanged(boolean si) { super.onWindowFocusChanged(si); if (si) pantallaCompleta(); }
    @Override protected void onPause() { web.evaluateJavascript("window.appFuera&&appFuera()", null); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    // «Atrás» hace lo mismo que Escape: abre la pausa o vuelve un menú atrás. En la portada, sale
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.appAtras?appAtras():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
}
