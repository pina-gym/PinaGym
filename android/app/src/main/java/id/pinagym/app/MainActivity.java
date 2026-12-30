/*
 * PinaGym untuk Android. Powered by PinaPOS.
 *
 * Pembungkus WebView: menjalankan aplikasi web PinaGym dari dalam APK, tanpa server.
 * Data tersimpan di penyimpanan aplikasi (IndexedDB).
 */
package id.pinagym.app;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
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

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/www/index.html";
    private static final int FILE_REQUEST = 7;
    private static final int BT_REQUEST = 8;
    private static final int CAM_REQUEST = 9;
    private static final int STORE_REQUEST = 10;
    private static final String GTTS = "com.google.android.tts";   // Speech Services by Google
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    private WebView web;
    private FrameLayout root;
    private PermissionRequest camRequest;
    private ValueCallback<Uri[]> fileCallback;
    private Runnable storeOk;
    private String[] updWait;                 // pembaruan yang menunggu izin pemasangan
    private volatile boolean updRun;
    private TextToSpeech tts;                // suara check-in; baru dinyalakan saat dipakai
    private volatile String ttsState = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#111314"));
        root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        // Android 15+: layar selalu penuh sampai tepi, jadi beri jarak untuk status bar, navigasi, dan keyboard
        if (Build.VERSION.SDK_INT >= 35) {
            ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
                Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
        }
        barColor(Color.parseColor("#111314"));
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);   // bunyi bip dan kamera check-in

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) { return false; }
                openExternal(u.toString());
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            /** Kamera untuk scan QR: minta izin Android dulu, lalu izinkan halaman aplikasi sendiri. */
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean video = false;
                    for (String r : request.getResources()) { if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) { video = true; } }
                    if (!video || !HOST.equals(request.getOrigin().getHost())) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        if (camRequest != null) { camRequest.deny(); }
                        camRequest = request;
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, CAM_REQUEST);
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) { fileCallback.onReceiveValue(null); }
                fileCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_REQUEST);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    toast("Tidak ada aplikasi untuk memilih berkas.");
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "PinaGymAndroid");
        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) { web.loadUrl(HOME); }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (updWait != null && canInstall()) {
            String[] w = updWait;
            updWait = null;
            upd("lanjut", "");
            startUpdate(w[0], w[1]);
        }
        js("window.pgTts && window.pgTts()");
    }

    private boolean googleTts() {
        try { getPackageManager().getPackageInfo(GTTS, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    /** Menyiapkan suara bahasa Indonesia, mengutamakan mesin suara Google. Hasilnya dikabarkan lewat window.pgTts. */
    private synchronized void ttsStart() {
        if (tts != null) { return; }
        ttsState = "memuat";
        tts = new TextToSpeech(getApplicationContext(), st -> web.post(() -> {
            String r = "tidak";
            try {
                if (st == TextToSpeech.SUCCESS && tts != null && tts.setLanguage(new Locale("id", "ID")) >= TextToSpeech.LANG_AVAILABLE) { r = "siap"; }
            } catch (Exception ignored) { }
            ttsState = r;
            js("window.pgTts && window.pgTts()");
        }), googleTts() ? GTTS : null);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { }
            @Override public void onError(String id) { js("window.pgTtsErr && window.pgTtsErr()"); }
        });
    }

    private boolean canInstall() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }
    private void upd(String stage, String m) { js("window.pgUpd && window.pgUpd(" + JSONObject.quote(stage) + "," + JSONObject.quote(m) + ")"); }

    /** Unduh APK resmi dari Releases, cocokkan sidik jarinya, lalu buka layar pemasangan Android. */
    private void startUpdate(final String url, final String sha256) {
        if (updRun) { return; }
        updRun = true;
        new Thread(() -> {
            try {
                File dir = new File(getCacheDir(), "apk");
                if (!dir.exists() && !dir.mkdirs()) { throw new IOException("folder sementara tidak dapat dibuat"); }
                File[] old = dir.listFiles();
                if (old != null) { for (File f : old) { f.delete(); } }
                File out = new File(dir, "PinaGym.apk");
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(20000);
                c.setReadTimeout(30000);
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                try {
                    if (c.getResponseCode() != 200) { throw new IOException("server menjawab " + c.getResponseCode()); }
                    int total = c.getContentLength(), done = 0, last = -1, n;
                    byte[] buf = new byte[32768];
                    try (InputStream in = c.getInputStream(); FileOutputStream os = new FileOutputStream(out)) {
                        while ((n = in.read(buf)) > 0) {
                            os.write(buf, 0, n);
                            md.update(buf, 0, n);
                            done += n;
                            int p = total > 0 ? (int) Math.min(99L, done * 100L / total) : 0;
                            if (p != last) { last = p; upd("unduh", String.valueOf(p)); }
                        }
                    }
                } finally { c.disconnect(); }
                StringBuilder h = new StringBuilder();
                for (byte b : md.digest()) { h.append(String.format("%02x", b)); }
                if (!h.toString().equals(sha256)) { out.delete(); throw new IOException("berkas tidak utuh, coba lagi"); }
                final Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", out);
                runOnUiThread(() -> {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setDataAndType(uri, "application/vnd.android.package-archive");
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                        upd("pasang", "");
                    } catch (Exception e) { upd("gagal", "Layar pemasangan tidak dapat dibuka."); }
                });
            } catch (Exception e) {
                upd("gagal", "Pembaruan gagal: " + e.getMessage());
            } finally { updRun = false; }
        }).start();
    }

    private void back() {
        if (web.canGoBack()) { web.goBack(); } else { finish(); }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }

    /** Warna bilah status dan navigasi mengikuti tema aplikasi. */
    @SuppressWarnings("deprecation")
    private void barColor(int c) {
        root.setBackgroundColor(c);
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        boolean light = (0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c)) / 255.0 > 0.6;
        WindowInsetsControllerCompat w = new WindowInsetsControllerCompat(getWindow(), root);
        w.setAppearanceLightStatusBars(light);
        w.setAppearanceLightNavigationBars(light);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_REQUEST && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        final boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (requestCode == CAM_REQUEST && camRequest != null) {
            if (ok) { camRequest.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); } else { camRequest.deny(); }
            camRequest = null;
        }
        if (requestCode == STORE_REQUEST) {
            Runnable next = storeOk;
            storeOk = null;
            if (ok && next != null) { new Thread(next).start(); }
            if (!ok) { saved(false, "Izin penyimpanan ditolak. Aktifkan di Setelan > Aplikasi > PinaGym > Izin."); }
        }
        if (requestCode == BT_REQUEST) { js("window.pgBtPerm && window.pgBtPerm(" + ok + ")"); }
    }

    private void js(final String code) { web.post(() -> web.evaluateJavascript(code, null)); }
    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }
    private void saved(boolean ok, String m) { js("window.pgSaved && window.pgSaved(" + ok + "," + JSONObject.quote(m) + ")"); }
    private void bt(boolean ok, String m) { js("window.pgBt && window.pgBt(" + ok + "," + JSONObject.quote(m) + ")"); }

    private void openExternal(String url) {
        try {
            Intent i;
            if (url.startsWith("intent:")) {
                i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
            } else if (url.matches("(?i)^(https?|mailto|tel|whatsapp):.*")) {
                i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            } else {
                return;
            }
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            toast(url.contains("rawbt") ? "Aplikasi RawBT belum terpasang." : "Tidak ada aplikasi untuk membuka tautan ini.");
        } catch (Exception e) {
            toast("Tidak dapat membuka: " + e.getMessage());
        }
    }

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) getSystemService(BLUETOOTH_SERVICE);
        return m == null ? null : m.getAdapter();
    }

    private boolean btAllowed() {
        return Build.VERSION.SDK_INT < 31 || checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
    }

    private void askBt() {
        if (Build.VERSION.SDK_INT >= 31) { runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.BLUETOOTH_CONNECT}, BT_REQUEST)); }
    }

    private File shareFile(String name, String b64) throws IOException {
        File dir = new File(getCacheDir(), "share");
        if (!dir.exists() && !dir.mkdirs()) { throw new IOException("folder sementara tidak dapat dibuat"); }
        File[] old = dir.listFiles();
        if (old != null) { for (File f : old) { if (System.currentTimeMillis() - f.lastModified() > 86400000L) { f.delete(); } } }
        File out = new File(dir, new File(name).getName());
        try (FileOutputStream os = new FileOutputStream(out)) { os.write(Base64.decode(b64, Base64.DEFAULT)); }
        return out;
    }

    /** Cetak halaman, lalu beri tahu halaman setelah dialog cetak selesai supaya kotak cetaknya dibersihkan. */
    private class PagePrint extends PrintDocumentAdapter {
        private final PrintDocumentAdapter in;
        PagePrint(PrintDocumentAdapter in) { this.in = in; }
        @Override public void onStart() { in.onStart(); }
        @Override public void onLayout(PrintAttributes a, PrintAttributes b, CancellationSignal c, LayoutResultCallback cb, Bundle x) { in.onLayout(a, b, c, cb, x); }
        @Override public void onWrite(PageRange[] p, ParcelFileDescriptor d, CancellationSignal c, WriteResultCallback cb) { in.onWrite(p, d, c, cb); }
        @Override public void onFinish() { in.onFinish(); js("window.pgPrinted && window.pgPrinted()"); }
    }

    /** Jembatan yang dipanggil dari halaman web (window.PinaGymAndroid). */
    private class Bridge {

        @JavascriptInterface
        public String version() { return BuildConfig.VERSION_NAME; }

        /** Pembaruan dari dalam aplikasi. Kabarnya lewat window.pgUpd. */
        @JavascriptInterface
        public void update(final String url, final String sha256) {
            if (url == null || !url.matches("https://github\\.com/pina-gym/PinaGym/releases/download/android-v\\d+\\.\\d+\\.\\d+/PinaGym-\\d+\\.\\d+\\.\\d+\\.apk")
                    || sha256 == null || !sha256.matches("[0-9a-f]{64}")) { upd("gagal", "Alamat unduhan tidak dikenali."); return; }
            if (canInstall()) { startUpdate(url, sha256); return; }
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                    updWait = new String[]{url, sha256};
                    upd("izin", "");
                } catch (Exception e) { upd("gagal", "Izinkan pemasangan aplikasi dari PinaGym di Setelan, lalu coba lagi."); }
            });
        }

        /** "siap", "memuat", atau "tidak" (perangkat belum punya suara bahasa Indonesia). */
        @JavascriptInterface
        public String speakStatus() {
            if (ttsState.isEmpty()) { ttsState = "memuat"; runOnUiThread(MainActivity.this::ttsStart); }
            return ttsState;
        }

        @JavascriptInterface
        public void speak(final String text, final float rate, final float volume) {
            runOnUiThread(() -> {
                if (tts == null || !"siap".equals(ttsState) || text == null) { return; }
                Bundle b = new Bundle();
                b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, Math.max(0f, Math.min(1f, volume)));
                tts.setSpeechRate(rate);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, "pinagym");
            });
        }

        @JavascriptInterface
        public void speakStop() { runOnUiThread(() -> { if (tts != null) { tts.stop(); } }); }

        @JavascriptInterface
        public boolean speakGoogle() { return googleTts(); }

        /** Google belum terpasang: buka Play Store. Sudah: setelan suara Android; sekembalinya dari sana suara diperiksa lagi. */
        @JavascriptInterface
        public void speakSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(googleTts() ? new Intent("com.android.settings.TTS_SETTINGS") : new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + GTTS)));
                    if (tts != null) { tts.shutdown(); tts = null; }
                    ttsState = "";
                } catch (Exception e) { toast(googleTts() ? "Buka Setelan Android, lalu cari Text-to-speech." : "Pasang Speech Services by Google dari Play Store."); }
            });
        }

        @JavascriptInterface
        public void bar(final String hex) {
            runOnUiThread(() -> { try { barColor(Color.parseColor(hex)); } catch (IllegalArgumentException ignored) { } });
        }

        /** Cetak halaman lewat layanan cetak Android (printer, RawBT, atau Simpan sebagai PDF). */
        @JavascriptInterface
        public void print(final String job) {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                if (pm == null) { toast("Layanan cetak tidak tersedia di perangkat ini."); js("window.pgPrinted && window.pgPrinted()"); return; }
                String name = job == null || job.isEmpty() ? "PinaGym" : job;
                pm.print(name, new PagePrint(web.createPrintDocumentAdapter(name)), new PrintAttributes.Builder().build());
            });
        }

        /** Simpan berkas (kartu PDF, Excel, backup) ke Download/PinaGym. Hasil lewat window.pgSaved. */
        @JavascriptInterface
        public void saveB64(final String name, final String mime, final String b64) {
            final Runnable job = () -> doSave(new File(name).getName(), mime, b64);
            if (Build.VERSION.SDK_INT >= 29 || checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED) { new Thread(job).start(); return; }
            runOnUiThread(() -> { storeOk = job; requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, STORE_REQUEST); });
        }

        @SuppressWarnings("deprecation")
        private void doSave(String name, String mime, String b64) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/PinaGym");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) { throw new IOException("penyimpanan tidak tersedia"); }
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(bytes); }
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "PinaGym");
                    if (!dir.exists() && !dir.mkdirs()) { throw new IOException("folder tidak dapat dibuat"); }
                    File f = new File(dir, name);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                    MediaScannerConnection.scanFile(MainActivity.this, new String[]{f.getAbsolutePath()}, new String[]{mime}, null);
                }
                saved(true, "Download/PinaGym/" + name);
            } catch (Exception e) {
                saved(false, "Gagal menyimpan: " + e.getMessage());
            }
        }

        /** Bagikan berkas lewat menu Android (pilih WhatsApp lalu kontaknya). */
        @JavascriptInterface
        public void shareB64(final String name, final String mime, final String b64, final String text) {
            try {
                final Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", shareFile(name, b64));
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                if (text != null && !text.isEmpty()) { i.putExtra(Intent.EXTRA_TEXT, text); }
                i.setClipData(ClipData.newRawUri("", uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                open(i);
            } catch (Exception e) {
                saved(false, "Gagal membagikan: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public void shareText(final String text) {
            open(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text));
        }

        private void open(final Intent i) {
            runOnUiThread(() -> { try { startActivity(Intent.createChooser(i, "Kirim lewat")); } catch (Exception e) { toast("Gagal membagikan: " + e.getMessage()); } });
        }

        /** Daftar perangkat Bluetooth yang sudah dipasangkan. Meminta izin "Perangkat di sekitar" bila belum ada. */
        @JavascriptInterface
        public String btDevices() {
            try {
                BluetoothAdapter ad = adapter();
                if (ad == null) { return "{\"ok\":false,\"err\":\"nobt\"}"; }
                if (!btAllowed()) { askBt(); return "{\"ok\":false,\"err\":\"perm\"}"; }
                if (!ad.isEnabled()) { return "{\"ok\":false,\"err\":\"off\"}"; }
                JSONArray arr = new JSONArray();
                Set<BluetoothDevice> bonded = ad.getBondedDevices();
                if (bonded != null) {
                    for (BluetoothDevice d : bonded) { arr.put(new JSONObject().put("name", d.getName() == null ? d.getAddress() : d.getName()).put("addr", d.getAddress())); }
                }
                return new JSONObject().put("ok", true).put("list", arr).toString();
            } catch (Exception e) {
                return "{\"ok\":false,\"err\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
            }
        }

        /** Kirim data ESC/POS (base64) ke printer Bluetooth klasik (SPP). Hasil lewat window.pgBt. */
        @JavascriptInterface
        public void btPrint(final String addr, final String b64) {
            new Thread(() -> {
                BluetoothSocket sock = null;
                try {
                    BluetoothAdapter ad = adapter();
                    if (ad == null || !ad.isEnabled()) { bt(false, "Bluetooth belum menyala"); return; }
                    if (!btAllowed()) { askBt(); bt(false, "Izinkan akses \"Perangkat di sekitar\", lalu coba lagi"); return; }
                    byte[] data = Base64.decode(b64, Base64.DEFAULT);
                    BluetoothDevice dev = ad.getRemoteDevice(addr);
                    try {
                        sock = dev.createRfcommSocketToServiceRecord(SPP);
                        sock.connect();
                    } catch (IOException first) {
                        try { if (sock != null) { sock.close(); } } catch (IOException ignored) { }
                        // cadangan untuk printer murah yang tidak mengiklankan layanan SPP
                        sock = (BluetoothSocket) dev.getClass().getMethod("createRfcommSocket", int.class).invoke(dev, 1);
                        sock.connect();
                    }
                    OutputStream os = sock.getOutputStream();
                    for (int off = 0; off < data.length; off += 512) {
                        os.write(data, off, Math.min(512, data.length - off));
                        os.flush();
                        Thread.sleep(30);
                    }
                    Thread.sleep(500);   // beri waktu printer menerima sisa data sebelum sambungan ditutup
                    bt(true, "ok");
                } catch (SecurityException e) {
                    bt(false, "Izin Bluetooth ditolak. Aktifkan \"Perangkat di sekitar\" untuk PinaGym di Setelan");
                } catch (Exception e) {
                    bt(false, "Tidak tersambung. Pastikan printer menyala, dekat, dan tidak dipakai aplikasi lain");
                } finally {
                    try { if (sock != null) { sock.close(); } } catch (IOException ignored) { }
                }
            }).start();
        }

        @JavascriptInterface
        public void btSettings() {
            runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)); } catch (Exception e) { toast("Tidak dapat membuka setelan Bluetooth."); } });
        }
    }
}
