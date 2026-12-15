// Open Vitae · Copyright (c) 2026 Mainstein · MIT License · https://github.com/Mainsteinn/open-vitae
package dev.mainstein.openvitae;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.regex.Pattern;

/**
 * The two things the page cannot do inside an app: save an export to Downloads and open the
 * share sheet. Every call is refused unless the page shown is the app's own, and every
 * argument is checked. Nothing here reads data or sends anything anywhere.
 */
final class AppBridge {
    // Android's regex engine matches \p{L} (any letter, e.g. Turkish) as is; it does not support
    // the UNICODE_CHARACTER_CLASS flag and throws when given it.
    private static final Pattern NAME = Pattern.compile("[\\p{L}\\p{N}._ ()-]{1,100}\\.(pdf|docx|json)");
    private static final int MAX_BYTES = 32 * 1024 * 1024;

    private final Activity activity;
    private volatile boolean allowed;

    AppBridge(Activity activity) {
        this.activity = activity;
    }

    void setAllowed(boolean on) {
        allowed = on;
    }

    /** Saves a PDF, Word or JSON export to the Downloads folder. */
    @JavascriptInterface
    public boolean saveFile(String name, String mimeIgnored, String base64) {
        if (!allowed || name == null || base64 == null || !NAME.matcher(name).matches() || base64.length() > MAX_BYTES / 3 * 4 + 4) return false;
        byte[] bytes;
        try {
            bytes = Base64.decode(base64, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            return false;
        }
        // The type follows from the checked name, not from what the page says.
        String mime = name.endsWith(".pdf") ? "application/pdf"
                : name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : "application/json";
        boolean ok = write(name, mime, bytes);
        activity.runOnUiThread(() -> Toast.makeText(activity,
                ok ? activity.getString(R.string.saved, name) : activity.getString(R.string.save_failed), Toast.LENGTH_LONG).show());
        return ok;
    }

    private boolean write(String name, String mime, byte[] bytes) {
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = activity.getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.IS_PENDING, 1);
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return false;
                try (OutputStream out = cr.openOutputStream(uri)) {
                    if (out == null) return false;
                    out.write(bytes);
                }
                v.clear();
                v.put(MediaStore.Downloads.IS_PENDING, 0);
                cr.update(uri, v, null, null);
                return true;
            }
            // Android 8 and 9: the app's own Downloads folder, which needs no permission.
            File dir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null || (!dir.isDirectory() && !dir.mkdirs())) return false;
            try (OutputStream out = new FileOutputStream(new File(dir, name))) {
                out.write(bytes);
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Opens the system share sheet for a CV link; the app itself sends nothing. */
    @JavascriptInterface
    public void share(String url) {
        if (!allowed || url == null || !url.startsWith("https://" + MainActivity.PUBLIC_HOST + "/#cv=") || url.length() > 16000) return;
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url);
        activity.runOnUiThread(() -> activity.startActivity(Intent.createChooser(send, activity.getString(R.string.share))));
    }
}
