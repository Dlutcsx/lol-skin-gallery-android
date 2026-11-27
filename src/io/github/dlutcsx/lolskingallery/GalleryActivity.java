package io.github.dlutcsx.lolskingallery;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class GalleryActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + ASSET_HOST + "/index.html";
    private static final String RELEASE = "https://github.com/Dlutcsx/lol-skin-gallery-android/releases/latest";
    private static final String AUTHOR = "https://space.bilibili.com/2008664369";
    private static final Uri AUTHOR_IN_APP = Uri.parse("bilibili://space/2008664369");
    private static final int PICK_WORKBOOK = 1;
    private static final int BACKGROUND = Color.rgb(243, 248, 252);
    private static final Map<String, String> ASSETS = new HashMap<>();
    private static final String[] WORKBOOK_TYPES = {
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
        "application/vnd.ms-excel",
        "application/vnd.ms-excel.sheet.macroEnabled.12",
        "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
        "text/csv",
        "text/comma-separated-values",
        "text/plain",
        "application/octet-stream"
    };

    static {
        ASSETS.put("/index.html", "text/html");
        ASSETS.put("/gallery.css", "text/css");
        for (String path : Arrays.asList("/catalog.js", "/gallery.js", "/app.js", "/vendor/xlsx.full.min.js")) {
            ASSETS.put(path, "text/javascript");
        }
    }

    private WebView webView;
    private ValueCallback<Uri[]> pendingFile;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(BACKGROUND);
        configureInsets(frame);
        webView = new WebView(this);
        webView.setBackgroundColor(BACKGROUND);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        webView.setWebViewClient(new GalleryClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                chooseWorkbook(callback);
                return true;
            }
        });
        frame.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) frame.requestApplyInsets();
        webView.loadUrl(HOME);
    }

    private void configureInsets(FrameLayout frame) {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                return WindowInsets.CONSUMED;
            });
        } else {
            window.setStatusBarColor(BACKGROUND);
            window.setNavigationBarColor(BACKGROUND);
            window.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private final class GalleryClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if ("https".equals(uri.getScheme()) && uri.getPort() == -1) {
                String host = uri.getHost();
                if (ASSET_HOST.equals(host)) {
                    String path = uri.getPath();
                    String mime = ASSETS.get(path);
                    if (mime != null) {
                        try {
                            return new WebResourceResponse(mime, "UTF-8", 200, "OK",
                                Collections.singletonMap("Cache-Control", "no-store"),
                                getAssets().open(path.substring(1)));
                        } catch (IOException error) {
                            return emptyResponse(404, "Not Found");
                        }
                    }
                    return emptyResponse(404, "Not Found");
                }
                if ("game.gtimg.cn".equals(host) || "raw.communitydragon.org".equals(host)) {
                    return null;
                }
            }
            return emptyResponse(403, "Forbidden");
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame()) return true;
            Uri uri = request.getUrl();
            if (HOME.equals(uri.buildUpon().fragment(null).build().toString())) return false;
            String link = uri.toString();
            if (request.hasGesture() && (RELEASE.equals(link) || AUTHOR.equals(link))) {
                openExternalLink(uri);
            }
            return true;
        }
    }

    private void openExternalLink(Uri uri) {
        if (AUTHOR.equals(uri.toString()) && tryOpen(new Intent(Intent.ACTION_VIEW, AUTHOR_IN_APP)
                .setPackage("tv.danmaku.bili"))) {
            return;
        }
        if (!tryOpen(new Intent(Intent.ACTION_VIEW, uri))) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show();
        }
    }

    private boolean tryOpen(Intent intent) {
        try {
            startActivity(intent.addCategory(Intent.CATEGORY_BROWSABLE));
            return true;
        } catch (ActivityNotFoundException error) {
            return false;
        }
    }

    private static WebResourceResponse emptyResponse(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason, Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private void chooseWorkbook(ValueCallback<Uri[]> callback) {
        finishFile(null);
        pendingFile = callback;
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
            .putExtra(Intent.EXTRA_MIME_TYPES, WORKBOOK_TYPES)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            startActivityForResult(picker, PICK_WORKBOOK);
        } catch (ActivityNotFoundException error) {
            finishFile(null);
            Toast.makeText(this, R.string.no_picker, Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != PICK_WORKBOOK) return;
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        finishFile(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
    }

    private void finishFile(Uri[] chosen) {
        ValueCallback<Uri[]> callback = pendingFile;
        pendingFile = null;
        if (callback != null) callback.onReceiveValue(chosen);
    }

    @Override
    protected void onDestroy() {
        finishFile(null);
        if (webView != null) {
            if (webView.getParent() instanceof FrameLayout) {
                ((FrameLayout) webView.getParent()).removeView(webView);
            }
            webView.destroy();
        }
        super.onDestroy();
    }
}
