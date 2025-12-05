package com.vprint.kiosk;

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.content.Context;
import android.view.inputmethod.InputMethodManager;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Bridge;
import com.vprint.kiosk.plugins.PrintPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Register custom plugins
        registerPlugin(PrintPlugin.class);
        registerPlugin(com.vprint.kiosk.plugins.KeyboardPlugin.class);
        
        // Prevent keyboard from appearing automatically
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);
    }
    
    @Override
    public void onStart() {
        super.onStart();
        // Hide keyboard when activity starts
        hideKeyboard();
    }
    
    @Override
    public void onResume() {
        super.onResume();
        // Hide keyboard when activity resumes
        hideKeyboard();
        
        // Configure WebView to hide keyboard when it appears
        Bridge bridge = getBridge();
        if (bridge != null) {
            WebView webView = bridge.getWebView();
            if (webView != null) {
                // Make WebView non-focusable to prevent keyboard
                webView.setFocusable(false);
                webView.setFocusableInTouchMode(false);
                
                // Inject JavaScript to prevent keyboard on input focus
                webView.evaluateJavascript(
                    "(function() {" +
                    "  function hideKeyboard() {" +
                    "    var inputs = document.querySelectorAll('input, textarea');" +
                    "    inputs.forEach(function(input) {" +
                    "      input.blur();" +
                    "      input.setAttribute('readonly', 'readonly');" +
                    "      input.setAttribute('tabindex', '-1');" +
                    "    });" +
                    "  }" +
                    "  document.addEventListener('focusin', function(e) {" +
                    "    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {" +
                    "      e.preventDefault();" +
                    "      e.stopImmediatePropagation();" +
                    "      e.target.blur();" +
                    "      hideKeyboard();" +
                    "    }" +
                    "  }, true);" +
                    "  document.addEventListener('touchstart', function(e) {" +
                    "    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {" +
                    "      e.preventDefault();" +
                    "      e.stopImmediatePropagation();" +
                    "      e.target.blur();" +
                    "      hideKeyboard();" +
                    "    }" +
                    "  }, true);" +
                    "  setInterval(hideKeyboard, 100);" +
                    "})();",
                    null
                );
            }
        }
        
        // Continuously monitor and hide keyboard
        final android.os.Handler handler = new android.os.Handler();
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                hideKeyboard();
                handler.postDelayed(this, 100); // Check every 100ms
            }
        }, 100);
    }
    
    private void hideKeyboard() {
        View view = this.getCurrentFocus();
        if (view != null) {
            InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
            }
        }
        
        // Also hide keyboard from WebView
        Bridge bridge = getBridge();
        if (bridge != null) {
            WebView webView = bridge.getWebView();
            if (webView != null) {
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) {
                    imm.hideSoftInputFromWindow(webView.getWindowToken(), 0);
                }
            }
        }
    }
}
