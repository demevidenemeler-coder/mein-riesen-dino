package de.meinriesendino.app;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

/** Zeigt das fertige Spiel aus der App im Vollbild. Das Spiel selbst steckt ganz in assets/index.html. */
public class Spiel extends Activity {
    private static final String SEITE = "file:///android_asset/index.html";
    private WebView web;
    private int neustarts;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        // Beim Spielen geht der Bildschirm nicht aus; die Lautstärketasten regeln immer das Spiel
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams l = getWindow().getAttributes();
            l.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(l);
        }
        starten();
    }

    private void starten() {
        try { web = new WebView(this); } catch (RuntimeException e) { hinweis(); return; }
        web.setBackgroundColor(Color.rgb(0x8f, 0xd0, 0xea));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        // Langes Drücken darf kein Menü und kein Brummen auslösen
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // Spielstand
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setTextZoom(100); // große Systemschrift verschiebt sonst den Elternbereich
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setBlockNetworkLoads(true);
        // nur in der Prüf-Fassung (tools/apk.sh pruef) darf der Rechner in das Spiel hineinsehen
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; } // niemals hinaus
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Das Tablet hat dem Spiel den Speicher genommen: neu laden statt abstürzen
                if (v != web) return true;
                web = null;
                v.destroy();
                if (++neustarts > 3) hinweis(); else starten();
                return true;
            }
        });
        setContentView(web);
        web.requestFocus();
        vollbild();
        web.loadUrl(SEITE);
    }

    private void hinweis() {
        TextView t = new TextView(this);
        t.setText(R.string.alt);
        t.setTextSize(22);
        t.setTextColor(Color.rgb(0x1d, 0x5f, 0x66));
        t.setGravity(Gravity.CENTER);
        t.setPadding(80, 80, 80, 80);
        setContentView(t);
    }

    @SuppressWarnings("deprecation")
    private void vollbild() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean da) { super.onWindowFocusChanged(da); if (da) vollbild(); }

    // Im Hintergrund ist das Spiel still, rechnet nicht und hat vorher gespeichert (macht es selbst, sobald es unsichtbar wird)
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); vollbild(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    /** Zurück tut absichtlich nichts, sonst fliegt das Kind beim Wischen am Rand aus dem Spiel. Hinaus geht es über „Startbildschirm“. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { }
}
