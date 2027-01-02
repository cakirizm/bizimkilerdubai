package com.cakirizm.bizimkiler;

import android.content.Intent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Android WebView'da navigator.share yok; paylaş düğmesi telefonun paylaşma ekranını buradan açar.
@CapacitorPlugin(name = "Paylas")
public class PaylasPlugin extends Plugin {

    @PluginMethod
    public void metin(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getActivity().startActivity(Intent.createChooser(i, null));
        call.resolve();
    }
}
