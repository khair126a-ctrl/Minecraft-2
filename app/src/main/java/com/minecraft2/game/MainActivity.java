package com.minecraft2.game;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLConnection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public class MainActivity extends Activity {
    private static final String APP_HOST = "minecraft2.local";
    private static final int FILE_CHOOSER_REQUEST_CODE = 1001;
    private static final int STORAGE_PERM_REQUEST_CODE = 1002;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    private static class PendingMediaSave {
        final OutputStream stream;
        final Uri uri;
        final File legacyFile;
        final String mimeType;
        final String filename;

        PendingMediaSave(OutputStream stream, Uri uri, File legacyFile, String mimeType, String filename) {
            this.stream = stream;
            this.uri = uri;
            this.legacyFile = legacyFile;
            this.mimeType = mimeType;
            this.filename = filename;
        }
    }

    private final Map<String, PendingMediaSave> pendingSaves = new ConcurrentHashMap<>();
    private volatile Uri lastSavedVideoUri = null;
    private volatile String lastSavedVideoMime = "video/mp4";

    private class AndroidMediaBridge {
        @JavascriptInterface
        public boolean canSaveDirectly() {
            return true;
        }

        @JavascriptInterface
        public boolean hasStoragePermission() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                return true;
            }
            return checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                    == PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public void requestStoragePermission() {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                runOnUiThread(() -> requestPermissions(
                        new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE},
                        STORAGE_PERM_REQUEST_CODE
                ));
            }
        }

        @JavascriptInterface
        public String beginSave(String filename, String mimeType) {
            String safeName = sanitizeFilename(filename);
            String safeMime = (mimeType != null && !mimeType.isEmpty()) ? mimeType : "video/mp4";
            String baseMime = safeMime.split(";")[0].trim().toLowerCase();
            boolean isBm2OrDoc = safeName.toLowerCase().endsWith(".bm2")
                    || safeName.toLowerCase().endsWith(".m2s")
                    || safeName.toLowerCase().endsWith(".json")
                    || baseMime.equals("application/json")
                    || baseMime.equals("application/octet-stream");
            if (!isBm2OrDoc && !baseMime.startsWith("video/") && !baseMime.startsWith("image/")) {
                baseMime = safeName.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4";
            }

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, isBm2OrDoc ? "application/octet-stream" : baseMime);
                    Uri collection;
                    if (isBm2OrDoc) {
                        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Minecraft2");
                        collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                    } else if (baseMime.startsWith("image/")) {
                        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Minecraft2");
                        collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                    } else {
                        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Minecraft2");
                        collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                    }
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);

                    Uri itemUri = resolver.insert(collection, values);
                    if (itemUri == null) return "";
                    OutputStream os = resolver.openOutputStream(itemUri);
                    if (os == null) {
                        resolver.delete(itemUri, null, null);
                        return "";
                    }
                    String token = UUID.randomUUID().toString();
                    pendingSaves.put(token, new PendingMediaSave(os, itemUri, null, isBm2OrDoc ? "application/octet-stream" : baseMime, safeName));
                    return token;
                } else {
                    if (!hasStoragePermission()) {
                        requestStoragePermission();
                        return "NEED_PERMISSION";
                    }
                    String publicDirType = isBm2OrDoc
                            ? Environment.DIRECTORY_DOWNLOADS
                            : baseMime.startsWith("image/")
                                    ? Environment.DIRECTORY_PICTURES
                                    : Environment.DIRECTORY_MOVIES;
                    File dir = new File(Environment.getExternalStoragePublicDirectory(publicDirType), "Minecraft2");
                    if (!dir.exists() && !dir.mkdirs()) {
                        return "";
                    }
                    File outFile = new File(dir, safeName);
                    OutputStream os = new FileOutputStream(outFile);
                    String token = UUID.randomUUID().toString();
                    pendingSaves.put(token, new PendingMediaSave(os, null, outFile, isBm2OrDoc ? "application/octet-stream" : baseMime, safeName));
                    return token;
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean appendChunk(String token, String base64Chunk) {
            if (token == null || base64Chunk == null) return false;
            PendingMediaSave save = pendingSaves.get(token);
            if (save == null) return false;
            try {
                byte[] bytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                save.stream.write(bytes);
                return true;
            } catch (Exception e) {
                cancelSave(token);
                return false;
            }
        }

        @JavascriptInterface
        public boolean finishSave(String token) {
            if (token == null) return false;
            PendingMediaSave save = pendingSaves.remove(token);
            if (save == null) return false;
            try {
                save.stream.flush();
                save.stream.close();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && save.uri != null) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(save.uri, values, null, null);
                    lastSavedVideoUri = save.uri;
                    lastSavedVideoMime = save.mimeType;
                } else if (save.legacyFile != null) {
                    MediaScannerConnection.scanFile(
                            MainActivity.this,
                            new String[]{save.legacyFile.getAbsolutePath()},
                            new String[]{save.mimeType},
                            (path, uri) -> {
                                if (uri != null) {
                                    lastSavedVideoUri = uri;
                                    lastSavedVideoMime = save.mimeType;
                                }
                            }
                    );
                    lastSavedVideoUri = Uri.fromFile(save.legacyFile);
                    lastSavedVideoMime = save.mimeType;
                }
                final String msg = save.filename.toLowerCase().endsWith(".m2s")
                        ? "Saved skin model to Downloads/Minecraft2/" + save.filename
                        : save.filename.toLowerCase().endsWith(".bm2") || save.mimeType.equals("application/octet-stream")
                                ? "Saved film to Downloads/Minecraft2/" + save.filename
                                : save.mimeType.startsWith("image/")
                                        ? "Saved to Gallery (Pictures/Minecraft2)"
                                        : "Saved to Gallery (Movies/Minecraft2)";
                runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show());
                return true;
            } catch (Exception e) {
                cleanupFailedSave(save);
                return false;
            }
        }

        @JavascriptInterface
        public void cancelSave(String token) {
            if (token == null) return;
            PendingMediaSave save = pendingSaves.remove(token);
            if (save != null) {
                cleanupFailedSave(save);
            }
        }

        @JavascriptInterface
        public boolean shareLastSavedVideo() {
            Uri uri = lastSavedVideoUri;
            if (uri == null) return false;
            String mime = lastSavedVideoMime != null ? lastSavedVideoMime : "video/mp4";
            runOnUiThread(() -> {
                try {
                    Intent shareIntent = new Intent(Intent.ACTION_SEND);
                    shareIntent.setType(mime);
                    shareIntent.putExtra(Intent.EXTRA_STREAM, uri);
                    shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(shareIntent, "Share Video"));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Could not open share menu", Toast.LENGTH_SHORT).show();
                }
            });
            return true;
        }
    }

    private String sanitizeFilename(String filename) {
        String raw = (filename == null || filename.trim().isEmpty())
                ? ("minecraft2-" + System.currentTimeMillis() + ".mp4")
                : filename.trim();
        return raw.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private void cleanupFailedSave(PendingMediaSave save) {
        try {
            save.stream.close();
        } catch (Exception ignored) {
            // ignore
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && save.uri != null) {
                getContentResolver().delete(save.uri, null, null);
            } else if (save.legacyFile != null && save.legacyFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                save.legacyFile.delete();
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF121418);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);
        webView.setHapticFeedbackEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);
        applyImmersiveFullscreen();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

        webView.addJavascriptInterface(new AndroidMediaBridge(), "AndroidMediaBridge");
        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(
                    String url,
                    String userAgent,
                    String contentDisposition,
                    String mimetype,
                    long contentLength
            ) {
                if (url == null || url.startsWith("blob:") || url.startsWith("data:")) {
                    return;
                }
                try {
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setMimeType(mimetype);
                    String filename = URLUtil.guessFileName(url, contentDisposition, mimetype);
                    req.setTitle(filename);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(req);
                        Toast.makeText(MainActivity.this, "Downloading " + filename, Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Use Save to Gallery inside the app", Toast.LENGTH_SHORT).show();
                }
            }
        });

        final AssetManager assets = getAssets();
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                }
                filePathCallback = callback;

                Intent intent = null;
                try {
                    intent = fileChooserParams.createIntent();
                } catch (Exception ignored) {
                    // Fallback below
                }
                if (intent == null) {
                    intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                }
                String[] acceptTypes = fileChooserParams != null ? fileChooserParams.getAcceptTypes() : null;
                boolean wantsImage = false;
                boolean wantsFilm = false;
                if (acceptTypes != null) {
                    for (String t : acceptTypes) {
                        if (t == null) continue;
                        String lt = t.toLowerCase();
                        if (lt.contains("image")) wantsImage = true;
                        if (lt.contains("bm2") || lt.contains("m2s") || lt.contains("json") || lt.contains("octet-stream") || lt.equals("*/*")) {
                            wantsFilm = true;
                        }
                    }
                }
                if (wantsImage && !wantsFilm) {
                    intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                } else if (wantsFilm) {
                    intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                }

                try {
                    startActivityForResult(Intent.createChooser(intent, "Select File"), FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (ActivityNotFoundException e) {
                    if (filePathCallback != null) {
                        filePathCallback.onReceiveValue(null);
                        filePathCallback = null;
                    }
                    return false;
                }
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view,
                    WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.equals("/") || path.isEmpty()) {
                        path = "/index.html";
                    }
                    if (path.startsWith("/")) {
                        path = path.substring(1);
                    }
                    if (path.contains("..")) {
                        return null;
                    }
                    String assetPath = "www/" + path;
                    try {
                        InputStream stream = assets.open(assetPath);
                        String mime = resolveMimeType(path);
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Access-Control-Allow-Origin", "*");
                        return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, stream);
                    } catch (IOException ignored) {
                        try {
                            InputStream fallback = assets.open("www/index.html");
                            return new WebResourceResponse("text/html", "UTF-8", fallback);
                        } catch (IOException ignoredAgain) {
                            return null;
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean onRenderProcessGone(
                    WebView view,
                    RenderProcessGoneDetail detail
            ) {
                if (view != null) {
                    view.loadUrl("https://" + APP_HOST + "/index.html");
                    return true;
                }
                return super.onRenderProcessGone(view, detail);
            }
        });

        webView.loadUrl("https://" + APP_HOST + "/index.html");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST_CODE) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                String dataString = data.getDataString();
                if (dataString != null) {
                    results = new Uri[]{Uri.parse(dataString)};
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                } else if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = data.getClipData().getItemAt(i).getUri();
                    }
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private String resolveMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/manifest+json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".wasm")) return "application/wasm";
        String guessed = URLConnection.guessContentTypeFromName(lower);
        return guessed != null ? guessed : "application/octet-stream";
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveFullscreen();
        }
    }

    @SuppressWarnings("deprecation")
    private void applyImmersiveFullscreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        for (PendingMediaSave save : pendingSaves.values()) {
            cleanupFailedSave(save);
        }
        pendingSaves.clear();
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
