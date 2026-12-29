package com.itsaathi.store;

import android.app.Activity;
import android.content.Intent;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;

@CapacitorPlugin(name = "BillFiles")
public class BillFilesPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name", "");
        String data = call.getString("data", "");
        if (!name.matches("IT-Saathi-[a-zA-Z0-9_-]+[.]pdf") || !data.startsWith("JVBERi0")) {
            call.reject("Invalid PDF");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && name.equals("IT-Saathi-Cart-estimate.pdf")) {
            getBridge().execute(() -> saveEstimate(call, data));
            return;
        }
        chooseDestination(call, name);
    }

    @android.annotation.TargetApi(29)
    private void saveEstimate(PluginCall call, String data) {
        ContentResolver resolver = getContext().getContentResolver();
        String name = "IT-Saathi-Estimate-" + System.currentTimeMillis() + ".pdf";
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        values.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/IT Saathi");
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = null;
        try {
            byte[] pdf = Base64.decode(data, Base64.DEFAULT);
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new java.io.IOException("Downloads unavailable");
            try (OutputStream out = resolver.openOutputStream(uri, "w")) {
                if (out == null) throw new java.io.IOException("Cannot open download");
                out.write(pdf);
            }
            values.clear();
            values.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (resolver.update(uri, values, null, null) != 1) throw new java.io.IOException("Cannot publish download");
        } catch (Exception error) {
            if (uri != null) {
                try { resolver.delete(uri, null, null); } catch (RuntimeException ignored) {}
            }
            getActivity().runOnUiThread(() -> chooseDestination(call, name));
            return;
        }
        call.resolve(new JSObject().put("saved", true).put("location", "Downloads/IT Saathi/" + name));
    }

    private void chooseDestination(PluginCall call, String name) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/pdf")
            .putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(call, intent, "writePdf");
        } catch (RuntimeException e) {
            call.reject("Cannot open file picker", e);
        }
    }

    @ActivityCallback
    private void writePdf(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            call.reject("Invalid destination");
            return;
        }
        getBridge().execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new java.io.IOException("Cannot open file");
                out.write(Base64.decode(call.getString("data"), Base64.DEFAULT));
            } catch (Exception e) {
                call.reject("Could not save PDF", e);
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        });
    }
}
