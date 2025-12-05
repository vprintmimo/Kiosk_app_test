package com.vprint.kiosk.plugins;

import android.content.Context;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.app.Activity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.Bridge;

@CapacitorPlugin(name = "Keyboard")
public class KeyboardPlugin extends Plugin {

    @PluginMethod
    public void hide(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            View view = activity.getCurrentFocus();
            if (view == null) {
                view = activity.getWindow().getDecorView();
            }
            
            InputMethodManager imm = (InputMethodManager) activity.getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
            }
            
            // Also hide from WebView
            Bridge bridge = getBridge();
            if (bridge != null && bridge.getWebView() != null) {
                imm.hideSoftInputFromWindow(bridge.getWebView().getWindowToken(), 0);
            }
        }
        
        call.resolve();
    }
    
    @PluginMethod
    public void show(PluginCall call) {
        // Not used in kiosk mode, but required for interface
        call.resolve();
    }
}



