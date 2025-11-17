package com.vprint.kiosk;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.vprint.kiosk.plugins.PrintPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Register custom plugins
        registerPlugin(PrintPlugin.class);
    }
}
