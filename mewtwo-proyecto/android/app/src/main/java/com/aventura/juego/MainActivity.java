package com.aventura.juego;

import android.app.Activity;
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
        TIPOS.put("html", "text/html"); TIPOS.put("js", "text/javascript"); TIPOS.put("webp", "image/webp"); TIPOS.put("mp3", "audio/mpeg");
    }

    private WebView web;
    private ValueCallback<Uri[]> elegido;   // la página espera a que se elija un archivo
    private String porGuardar;
    private Prisa prisa;
    private volatile String ritmo = "sin medir";
    private int forma = 0;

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

    // Cada teléfono hace caso a una manera distinta de pedir la velocidad máxima. Se mide a cuánto deja ir de verdad a la app y, si es menos de lo que da
    // la pantalla, se prueba la siguiente; se queda la que mejor vaya. Lo que sale va en el diagnóstico del juego
    private class Afina implements Runnable, Choreographer.FrameCallback {
        private final StringBuilder t = new StringBuilder();
        private long desde = 0;
        private int n = 0, k = 0, mejor = 0;
        private float ido = 0;
        @Override public void run() { if (isFinishing() || !hasWindowFocus()) { web.postDelayed(this, 4000); return; } pon(k); desde = n = 0; web.postDelayed(() -> Choreographer.getInstance().postFrameCallback(this), 700); }
        @Override public void doFrame(long ahora) {
            if (desde == 0) desde = ahora;
            n++;
            if (ahora - desde < 1_200_000_000L) { Choreographer.getInstance().postFrameCallback(this); return; }
            float v = (n - 1) * 1e9f / (ahora - desde);
            t.append(k == 0 ? "" : ", ").append((char) ('A' + k)).append(' ').append(Math.round(v));
            if (v > ido * 1.08f) { ido = v; mejor = k; }
            if (ido < hz() * .9f && k < 4) { k++; run(); return; }
            if (mejor != k) pon(mejor);
            ritmo = t + " (queda " + (char) ('A' + mejor) + ")";
        }
    }
    private void pon(int f) {
        forma = f;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = f == 0 || f == 3 ? masRapido() : 0;
        p.preferredRefreshRate = f == 1 || f == 4 ? hz() : 0;
        getWindow().setAttributes(p);
        if (prisa != null) { prisa.setVisibility(f == 2 || f == 4 ? View.GONE : View.VISIBLE); prisa.pide(prisa.getHolder()); }
        if (Build.VERSION.SDK_INT >= 35) try {
            View.class.getMethod("setRequestedFrameRate", float.class).invoke(getWindow().getDecorView(), f == 3 ? -4f : hz());   // -4: «alta», sin número
        } catch (ReflectiveOperationException | RuntimeException e) { /* este teléfono no lo tiene */ }
    }

    // Con pantalla «adaptable», Android mira a cuántos cuadros va la app y baja la pantalla hasta ahí: si el juego arranca a 60, se queda en 60
    // para siempre. Dos puntos en una esquina que piden la velocidad máxima bastan para que no la baje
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
            if (Build.VERSION.SDK_INT < 30) return;
            try {
                android.graphics.Canvas c = h.lockCanvas();
                if (c != null) { c.drawColor(0x01000000, android.graphics.PorterDuff.Mode.SRC); h.unlockCanvasAndPost(c); }
                if (Build.VERSION.SDK_INT >= 31) h.getSurface().setFrameRate(hz(), forma == 3 ? Surface.FRAME_RATE_COMPATIBILITY_FIXED_SOURCE : Surface.FRAME_RATE_COMPATIBILITY_DEFAULT, Surface.CHANGE_FRAME_RATE_ALWAYS);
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
        if (Build.VERSION.SDK_INT >= 30) caja.addView(prisa = new Prisa(), new FrameLayout.LayoutParams(2, 2));
        setContentView(caja);
        web.postDelayed(new Afina(), 9000);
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
            if (v == web && !isFinishing()) { v.destroy(); abre(); }
            return true;
        }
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
            return Math.round(d.getRefreshRate()) + " Hz ahora, máximo " + Math.round(hz()) + " Hz · la app va a " + ritmo + " · Android " + Build.VERSION.RELEASE + " · ahorro de batería " + (e.isPowerSaveMode() ? "sí" : "no")
                + (Build.VERSION.SDK_INT >= 29 ? " · calor " + e.getCurrentThermalStatus() + " de 6" : "");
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
