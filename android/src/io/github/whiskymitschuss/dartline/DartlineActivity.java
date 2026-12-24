package io.github.whiskymitschuss.dartline;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/** Offline launcher for the same Dartline bundle used by the browser. */
public final class DartlineActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int PICK_FILE = 31, SAVE_CSV = 32;
    private WebView board;
    private WebView report;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingCsv;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(9, 13, 18));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        board = localView();
        board.setBackgroundColor(Color.rgb(9, 13, 18));
        board.getSettings().setJavaScriptEnabled(true);
        board.getSettings().setDomStorageEnabled(true);
        board.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                String[] types = params.getAcceptTypes();
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(types.length > 0 && types[0].startsWith("image/") ? "image/*" : "audio/*");
                try {
                    startActivityForResult(pick, PICK_FILE);
                } catch (ActivityNotFoundException ex) {
                    fileCallback = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        board.addJavascriptInterface(new Exports(), "DartlineAndroid");
        root.addView(board);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        board.loadUrl(ORIGIN + "index.html");
    }

    private WebView localView() {
        WebView view = new WebView(this);
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return true; // All screens, dialogs and navigation stay in index.html.
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (uri.toString().startsWith(ORIGIN) && path != null
                        && path.matches("/(?:icons/|fonts/)?[A-Za-z0-9_-]+[.][a-z0-9]+")) {
                    String mime;
                    switch (path.substring(path.lastIndexOf('.') + 1)) {
                        case "html": mime = "text/html"; break;
                        case "js": mime = "application/javascript"; break;
                        case "css": mime = "text/css"; break;
                        case "woff2": mime = "font/woff2"; break;
                        case "png": mime = "image/png"; break;
                        case "svg": mime = "image/svg+xml"; break;
                        case "webmanifest": mime = "application/manifest+json"; break;
                        default: return missing();
                    }
                    try {
                        return new WebResourceResponse(mime, null, getAssets().open(path.substring(1)));
                    } catch (IOException ignored) {
                        return missing();
                    }
                }
                return missing();
            }
        });
        return view;
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void back() {
        board.evaluateJavascript("typeof appBack === 'function' && appBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override public void onBackPressed() { back(); }

    // Only the packaged app can reach this interface. Export destinations are
    // selected in the system UI, never supplied by a script.
    private final class Exports {
        @JavascriptInterface public void saveCsv(String text) {
            runOnUiThread(() -> {
                if (pendingCsv != null) return;
                pendingCsv = text;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("text/csv")
                        .putExtra(Intent.EXTRA_TITLE, "Dartline.csv"), SAVE_CSV);
                } catch (ActivityNotFoundException ex) {
                    pendingCsv = null;
                    exportError();
                }
            });
        }

        @JavascriptInterface public void printReport(String html) {
            runOnUiThread(() -> {
                if (report != null) report.destroy();
                report = localView();
                // This separate, script-free view keeps the print layout alive
                // while Android generates the preview or saves the PDF.
                report.setWebViewClient(new WebViewClient() {
                    @Override public void onPageFinished(WebView page, String url) {
                        PrintManager manager = getSystemService(PrintManager.class);
                        if (manager == null) { exportError(); return; }
                        manager.print("Dartline", page.createPrintDocumentAdapter("Dartline"),
                            new PrintAttributes.Builder().build());
                    }
                });
                report.loadDataWithBaseURL(ORIGIN,
                    "<!doctype html><meta charset=utf-8><style>body{font:14px sans-serif}"
                    + "button,svg,img,i,.track{display:none}.metrics{display:flex;flex-wrap:wrap}"
                    + ".metrics div{padding:10px;width:25%}h3{margin:6px 0}.rate *{margin-right:12px}"
                    + ".statsName{border-top:1px solid;padding-top:12px}</style>" + html,
                    "text/html", "UTF-8", null);
            });
        }
    }

    private void exportError() {
        Toast.makeText(this, "Dartline · Export ✕", Toast.LENGTH_LONG).show();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        Uri file = resultCode == RESULT_OK && result != null ? result.getData() : null;
        if (file != null && !"content".equals(file.getScheme())) file = null;
        if (requestCode == PICK_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(file == null ? null : new Uri[]{file});
            fileCallback = null;
        } else if (requestCode == SAVE_CSV && pendingCsv != null) {
            String text = pendingCsv;
            pendingCsv = null;
            if (file == null) return;
            final Uri dest = file;
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(dest, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                } catch (IOException | SecurityException ex) {
                    runOnUiThread(this::exportError);
                }
            }).start();
        }
    }

    @Override protected void onPause() {
        board.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        board.onResume();
    }
    @Override protected void onDestroy() {
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        if (report != null) report.destroy();
        board.destroy();
        super.onDestroy();
    }
}
