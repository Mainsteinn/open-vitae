// Open Vitae · Copyright (c) 2026 Mainstein · MIT License · https://github.com/Mainsteinn/open-vitae
package dev.mainstein.openvitae;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/**
 * Open Vitae, fully offline. The website is packed into the APK (assets/www) and served to
 * the WebView from there under a local address; every other request is refused, and the app
 * holds no INTERNET permission, so Android itself blocks any connection. CVs live in this
 * app's private storage, which is excluded from backups.
 */
public final class MainActivity extends Activity {
    /** Android's reserved address for in-app content; it never reaches the network. */
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/";
    /** Shared links point at the public site; their CV is in the fragment after #. */
    static final String PUBLIC_HOST = "open-vitae.pages.dev";
    private static final int PICK_FILE = 1;

    private WebView web;
    private AppBridge bridge;
    private LocalSite site;
    private ValueCallback<Uri[]> pending;
    private OnBackInvokedCallback backCallback;

    static boolean isOurs(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equalsIgnoreCase(u.getHost()) && u.getPort() == -1;
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        site = new LocalSite(getAssets());

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.navy));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        // Android 15 and later draw apps edge to edge: keep the page clear of the system bars.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int l, t, r, b;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else {
                l = insets.getSystemWindowInsetLeft(); t = insets.getSystemWindowInsetTop();
                r = insets.getSystemWindowInsetRight(); b = insets.getSystemWindowInsetBottom();
            }
            v.setPadding(l, t, r, b);
            return insets;
        });
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        CookieManager.getInstance().setAcceptCookie(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        bridge = new AppBridge(this);
        web.addJavascriptInterface(bridge, "OpenVitaeApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                // Every request, including scripts, fonts and workers, is answered from the APK.
                // This runs on a WebView thread: an exception here would close the app.
                try {
                    return site.serve(req.getUrl());
                } catch (RuntimeException e) {
                    return LocalSite.failed();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (isOurs(u)) return false;
                openOutside(u);
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                bridge.setAllowed(isOurs(Uri.parse(url)));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                bridge.setAllowed(isOurs(Uri.parse(url)));
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // The page's renderer stopped (crash or memory pressure): start over cleanly.
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                // Importing a CV (PDF, Word, JSON) or picking a photo: the system file picker.
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (ActivityNotFoundException e) {
                    pending = null;
                    return false;
                }
                return true;
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = () -> {
                if (web.canGoBack()) web.goBack(); else finish();
            };
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }

        if (state == null || web.restoreState(state) == null) web.loadUrl(startUrl(getIntent()));
    }

    /** A shared link from the public site opens the same CV here, from the local copy. */
    private static String sharedUrl(Intent intent) {
        Uri data = intent == null ? null : intent.getData();
        if (data == null || !"https".equals(data.getScheme()) || !PUBLIC_HOST.equalsIgnoreCase(data.getHost())) return null;
        String frag = data.getEncodedFragment();
        return frag != null && frag.startsWith("cv=") && frag.length() < 16000 ? HOME + "#" + frag : null;
    }

    private static String startUrl(Intent intent) {
        String shared = sharedUrl(intent);
        return shared != null ? shared : HOME;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String shared = sharedUrl(intent);
        if (shared != null) web.loadUrl(shared);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PICK_FILE && pending != null) {
            pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            pending = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    /** Links that leave the app (none in the app itself today) go to the browser, never load here. */
    private void openOutside(Uri u) {
        String scheme = u.getScheme();
        if (!"https".equals(scheme) && !"mailto".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ignored) {
            // No app can open it.
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, android.view.KeyEvent event) {
        // Android 12 and earlier; later versions use the callback registered in onCreate.
        if (keyCode == android.view.KeyEvent.KEYCODE_BACK && Build.VERSION.SDK_INT < 33 && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        if (pending != null) {
            pending.onReceiveValue(null);
            pending = null;
        }
        if (web != null) {
            web.removeJavascriptInterface("OpenVitaeApp");
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
