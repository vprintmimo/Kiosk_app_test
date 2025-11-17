package com.vprint.kiosk.plugins;

import android.content.Context;
import android.os.Build;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintJob;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.net.Uri;
import android.util.Log;
import android.view.ViewGroup;
import android.view.View;
import java.io.File;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.HashMap;
import java.util.Map;

@CapacitorPlugin(name = "Print")
public class PrintPlugin extends Plugin {
    
    private static final String TAG = "PrintPlugin";
    private PrintManager printManager;
    private Map<String, PrintJob> printJobs = new HashMap<>();

    @Override
    public void load() {
        super.load();
        printManager = (PrintManager) getContext().getSystemService(Context.PRINT_SERVICE);
        Log.d(TAG, "PrintPlugin loaded, PrintManager: " + (printManager != null ? "available" : "null"));
    }

    @PluginMethod
    public void print(PluginCall call) {
        String documentUrl = call.getString("documentUrl");
        String documentName = call.getString("documentName", "Document");
        JSObject settings = call.getObject("settings");

        Log.d(TAG, "print() called - documentUrl: " + documentUrl + ", documentName: " + documentName);

        if (documentUrl == null || documentUrl.isEmpty()) {
            Log.e(TAG, "Document URL is empty");
            call.reject("Document URL is required");
            return;
        }

        if (printManager == null) {
            Log.e(TAG, "PrintManager is null");
            call.reject("Print service is not available");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                // Convert path to proper file:// URL
                String urlToLoad = documentUrl;
                
                // Check if it's already a file:// or http:// URL
                if (documentUrl.startsWith("file://") || documentUrl.startsWith("http://") || documentUrl.startsWith("https://")) {
                    // Already a proper URL, use as-is
                    urlToLoad = documentUrl;
                    Log.d(TAG, "Using provided URL as-is: " + urlToLoad);
                } else if (documentUrl.startsWith("/")) {
                    // Absolute path - convert to file:// URL
                    File file = new File(documentUrl);
                    if (file.exists()) {
                        urlToLoad = Uri.fromFile(file).toString();
                        Log.d(TAG, "Converted absolute path to file URI: " + urlToLoad);
                    } else {
                        Log.e(TAG, "File does not exist: " + documentUrl);
                        call.reject("File does not exist: " + documentUrl);
                        return;
                    }
                } else {
                    // Relative path - might be from Filesystem plugin (like "vprint_xxx.pdf")
                    // Try to resolve it in cache directory first
                    File cacheDir = getContext().getCacheDir();
                    File file = new File(cacheDir, documentUrl);
                    if (file.exists()) {
                        urlToLoad = Uri.fromFile(file).toString();
                        Log.d(TAG, "Resolved cache file to URI: " + urlToLoad);
                    } else {
                        // Try as absolute path
                        file = new File(documentUrl);
                        if (file.exists()) {
                            urlToLoad = Uri.fromFile(file).toString();
                            Log.d(TAG, "Resolved absolute path to URI: " + urlToLoad);
                        } else {
                            Log.e(TAG, "Could not resolve file path: " + documentUrl);
                            Log.e(TAG, "Tried cache dir: " + cacheDir.getAbsolutePath() + "/" + documentUrl);
                            Log.e(TAG, "Tried absolute path: " + documentUrl);
                            call.reject("Could not resolve file path: " + documentUrl);
                            return;
                        }
                    }
                }

                Log.d(TAG, "Loading URL in WebView: " + urlToLoad);

                // Create and configure WebView for PDF loading
                WebView webView = new WebView(getContext());
                
                // Fix GPUAUX error: Force software rendering to completely eliminate GPU issues
                // Software rendering avoids all GPU buffer issues and is more stable for printing
                webView.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
                
                // Make WebView invisible (we only need it for printing, not display)
                webView.setVisibility(View.INVISIBLE);
                
                // Add to a parent view to ensure proper initialization
                // This prevents the GPUAUX null buffer error
                ViewGroup parentView = (ViewGroup) getActivity().findViewById(android.R.id.content);
                if (parentView != null) {
                    ViewGroup.LayoutParams params = new ViewGroup.LayoutParams(1, 1);
                    webView.setLayoutParams(params);
                    parentView.addView(webView);
                }
                
                WebSettings webSettings = webView.getSettings();
                webSettings.setJavaScriptEnabled(true);
                webSettings.setAllowFileAccess(true);
                webSettings.setAllowContentAccess(true);
                webSettings.setDomStorageEnabled(true);
                
                // Disable hardware acceleration in WebSettings if GPU issues persist
                // This can help prevent GPUAUX errors
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                    webSettings.setRenderPriority(WebSettings.RenderPriority.HIGH);
                }
                
                // Enable file access from file URLs
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                    webSettings.setAllowFileAccessFromFileURLs(true);
                    webSettings.setAllowUniversalAccessFromFileURLs(true);
                }

                webView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        Log.d(TAG, "WebView page finished loading: " + url);
                        
                        try {
                            // Small delay to ensure WebView is fully initialized
                            // This helps prevent GPUAUX null buffer errors
                            view.postDelayed(() -> {
                                try {
                                    createPrintJob(view, url);
                                } catch (Exception e) {
                                    Log.e(TAG, "Error in delayed print job creation: " + e.getMessage(), e);
                                    call.reject("Error creating print job: " + e.getMessage());
                                }
                            }, 100);
                        } catch (Exception e) {
                            Log.e(TAG, "Error scheduling print job: " + e.getMessage(), e);
                            call.reject("Error creating print job: " + e.getMessage());
                        }
                    }
                    
                    private void createPrintJob(WebView webView, String url) {
                        try {
                            // Create print adapter
                            PrintDocumentAdapter printAdapter = webView.createPrintDocumentAdapter(documentName);
                            
                            // Build print attributes
                            PrintAttributes.Builder attributesBuilder = new PrintAttributes.Builder();
                            
                            // Set media size (paper size) and orientation
                            String paperSize = settings != null ? settings.getString("paperSize", "A4") : "A4";
                            String orientation = settings != null ? settings.getString("orientation", "portrait") : "portrait";
                            PrintAttributes.MediaSize mediaSize = null;
                            
                            // Get the base media size first
                            if ("Letter".equals(paperSize)) {
                                mediaSize = PrintAttributes.MediaSize.NA_LETTER;
                            } else if ("A3".equals(paperSize)) {
                                mediaSize = PrintAttributes.MediaSize.ISO_A3;
                            } else {
                                mediaSize = PrintAttributes.MediaSize.ISO_A4;
                            }
                            
                            // Apply landscape orientation if needed (swap width and height)
                            if ("landscape".equals(orientation) && mediaSize != null) {
                                // Create a simple label based on paper size
                                String label = paperSize + " Landscape";
                                attributesBuilder.setMediaSize(
                                    new PrintAttributes.MediaSize(
                                        mediaSize.getId() + "_landscape",
                                        label,
                                        mediaSize.getHeightMils(),
                                        mediaSize.getWidthMils()
                                    )
                                );
                            } else if (mediaSize != null) {
                                // Portrait - use original size
                                attributesBuilder.setMediaSize(mediaSize);
                            }
                            
                            // Set color mode
                            boolean color = settings != null && settings.getBoolean("color", false);
                            attributesBuilder.setColorMode(
                                color ? PrintAttributes.COLOR_MODE_COLOR : PrintAttributes.COLOR_MODE_MONOCHROME
                            );
                            
                            // Set duplex mode
                            boolean duplex = settings != null && settings.getBoolean("duplex", false);
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                attributesBuilder.setDuplexMode(
                                    duplex ? PrintAttributes.DUPLEX_MODE_LONG_EDGE : PrintAttributes.DUPLEX_MODE_NONE
                                );
                            }
                            
                            PrintAttributes attributes = attributesBuilder.build();
                            
                            Log.d(TAG, "Creating print job with attributes - Paper: " + paperSize + ", Orientation: " + orientation + ", Color: " + color);
                            
                            // Print the document
                            PrintJob printJob = printManager.print(documentName, printAdapter, attributes);
                            
                            if (printJob != null) {
                                printJobs.put(documentName, printJob);
                                Log.d(TAG, "Print job created successfully - JobId: " + printJob.getId());
                                
                                JSObject result = new JSObject();
                                result.put("success", true);
                                result.put("jobId", printJob.getId().toString());
                                call.resolve(result);
                                
                                // Clean up WebView after print job is created
                                // Remove from parent to prevent memory leaks
                                ViewGroup parent = (ViewGroup) webView.getParent();
                                if (parent != null) {
                                    parent.removeView(webView);
                                }
                                webView.destroy();
                            } else {
                                Log.e(TAG, "Failed to create print job - PrintManager returned null");
                                call.reject("Failed to create print job");
                                
                                // Clean up on error
                                ViewGroup parent = (ViewGroup) webView.getParent();
                                if (parent != null) {
                                    parent.removeView(webView);
                                }
                                webView.destroy();
                            }
                        } catch (Exception e) {
                            Log.e(TAG, "Error creating print job: " + e.getMessage(), e);
                            call.reject("Error creating print job: " + e.getMessage());
                            
                            // Clean up on error
                            try {
                                ViewGroup parent = (ViewGroup) webView.getParent();
                                if (parent != null) {
                                    parent.removeView(webView);
                                }
                                webView.destroy();
                            } catch (Exception cleanupError) {
                                Log.e(TAG, "Error cleaning up WebView: " + cleanupError.getMessage());
                            }
                        }
                    }
                    
                    @Override
                    public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                        Log.e(TAG, "WebView error - Code: " + errorCode + ", Description: " + description + ", URL: " + failingUrl);
                        call.reject("Failed to load document: " + description + " (Code: " + errorCode + ")");
                        
                        // Clean up on error
                        try {
                            ViewGroup parent = (ViewGroup) view.getParent();
                            if (parent != null) {
                                parent.removeView(view);
                            }
                            view.destroy();
                        } catch (Exception cleanupError) {
                            Log.e(TAG, "Error cleaning up WebView on error: " + cleanupError.getMessage());
                        }
                    }
                });
                
                // Load the URL
                // Ensure WebView is properly initialized before loading
                webView.loadUrl(urlToLoad);
                
            } catch (Exception e) {
                Log.e(TAG, "Print error: " + e.getMessage(), e);
                call.reject("Print error: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void getPrinters(PluginCall call) {
        // Android doesn't provide direct access to printer list
        // The system handles printer discovery
        JSObject result = new JSObject();
        result.put("printers", new String[]{"System Printers"});
        call.resolve(result);
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", printManager != null);
        call.resolve(result);
    }
}

