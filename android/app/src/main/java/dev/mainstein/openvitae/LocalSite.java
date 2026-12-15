// Open Vitae · Copyright (c) 2026 Mainstein · MIT License · https://github.com/Mainsteinn/open-vitae
package dev.mainstein.openvitae;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Serves the website from assets/www for the local address, and answers every other
 * request with an empty 403, so nothing the page asks for can go to the network.
 */
final class LocalSite {
    /** The same policy as the website (public/_headers), enforced by the WebView. */
    private static final String CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
            + "font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; "
            + "base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

    private final AssetManager assets;

    LocalSite(AssetManager assets) {
        this.assets = assets;
    }

    WebResourceResponse serve(Uri u) {
        if (!MainActivity.isOurs(u)) return refuse();
        String path = u.getPath();
        if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
        if (path.contains("..") || path.contains("\\") || path.contains("//")) return refuse();
        InputStream in = open(path);
        // Paths without a file extension belong to the single-page app.
        if (in == null && path.lastIndexOf('.') < path.lastIndexOf('/')) {
            path = "/index.html";
            in = open(path);
        }
        if (in == null) return status(404, "Not Found");
        Map<String, String> h = new HashMap<>();
        h.put("Content-Security-Policy", CSP);
        h.put("X-Content-Type-Options", "nosniff");
        h.put("Referrer-Policy", "no-referrer");
        h.put("Cache-Control", "no-store");
        String mime = mime(path);
        String enc = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("xml") ? "utf-8" : null;
        return new WebResourceResponse(mime, enc, 200, "OK", h, in);
    }

    private InputStream open(String path) {
        try {
            return assets.open("www" + path);
        } catch (IOException e) {
            return null;
        }
    }

    static WebResourceResponse failed() {
        return status(500, "Internal Server Error");
    }

    private static WebResourceResponse refuse() {
        return status(403, "Forbidden");
    }

    private static WebResourceResponse status(int code, String reason) {
        return new WebResourceResponse("text/plain", "utf-8", code, reason, new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT);
        switch (ext) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "ttf": return "font/ttf";
            case "woff2": return "font/woff2";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "wasm": return "application/wasm";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }
}
