package com.cakirizm.bizimkiler;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PaylasPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Geri tuşu: www/app.js içindeki geriTusu() bir adım geri gider. Gidecek yer yoksa uygulama arka plana geçer.
        getOnBackPressedDispatcher()
            .addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        if (getBridge() == null) {
                            moveTaskToBack(true);
                            return;
                        }
                        getBridge()
                            .getWebView()
                            .evaluateJavascript("!!(window.geriTusu && window.geriTusu())", (sonuc) -> {
                                if (!"true".equals(sonuc)) moveTaskToBack(true);
                            });
                    }
                }
            );
    }
}
