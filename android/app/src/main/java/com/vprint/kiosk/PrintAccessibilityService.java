package com.vprint.kiosk;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.os.Handler;
import android.util.Log;

public class PrintAccessibilityService extends AccessibilityService {
    
    private static final String TAG = "PrintAccessibility";
    private static final String PRINT_DIALOG_PACKAGE = "com.android.printspooler";
    private Handler handler = new Handler();
    private boolean isPrinting = false;
    
    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            String packageName = event.getPackageName() != null ? event.getPackageName().toString() : "";
            
            // Detect Android print dialog
            if (PRINT_DIALOG_PACKAGE.equals(packageName) && !isPrinting) {
                Log.d(TAG, "Print dialog detected!");
                isPrinting = true;
                
                // Wait for dialog to fully load
                handler.postDelayed(() -> {
                    autoPrint();
                }, 800);
            }
        }
        
        // Reset flag when dialog closes
        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            String packageName = event.getPackageName() != null ? event.getPackageName().toString() : "";
            if (!PRINT_DIALOG_PACKAGE.equals(packageName)) {
                isPrinting = false;
            }
        }
    }
    
    private void autoPrint() {
        AccessibilityNodeInfo rootNode = getRootInActiveWindow();
        if (rootNode == null) {
            Log.w(TAG, "Root node is null");
            isPrinting = false;
            return;
        }
        
        try {
            Log.d(TAG, "Starting auto-print process");
            
            // First, check if Brother printer is already selected
            boolean brotherSelected = isBrotherPrinterSelected(rootNode);
            
            if (!brotherSelected) {
                Log.d(TAG, "Brother printer not selected, attempting to select");
                selectBrotherPrinter(rootNode);
                
                // Wait for selection, then click print
                handler.postDelayed(() -> {
                    AccessibilityNodeInfo newRoot = getRootInActiveWindow();
                    if (newRoot != null) {
                        clickPrintButton(newRoot);
                        newRoot.recycle();
                    }
                    isPrinting = false;
                }, 500);
            } else {
                Log.d(TAG, "Brother printer already selected, clicking print");
                clickPrintButton(rootNode);
                isPrinting = false;
            }
            
        } catch (Exception e) {
            Log.e(TAG, "Error auto-printing", e);
            isPrinting = false;
        } finally {
            rootNode.recycle();
        }
    }
    
    private boolean isBrotherPrinterSelected(AccessibilityNodeInfo node) {
        if (node == null) return false;
        
        // Check current node
        String text = node.getText() != null ? node.getText().toString().toLowerCase() : "";
        String contentDesc = node.getContentDescription() != null ? 
                            node.getContentDescription().toString().toLowerCase() : "";
        
        if (text.contains("brother") || text.contains("hl-l5210dn") ||
            contentDesc.contains("brother") || contentDesc.contains("hl-l5210dn")) {
            Log.d(TAG, "Found Brother printer indicator: " + text);
            return true;
        }
        
        // Check children
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                boolean found = isBrotherPrinterSelected(child);
                child.recycle();
                if (found) return true;
            }
        }
        
        return false;
    }
    
    private void selectBrotherPrinter(AccessibilityNodeInfo node) {
        if (node == null) return;
        
        String className = node.getClassName() != null ? node.getClassName().toString() : "";
        
        // Look for printer selection dropdown/spinner
        if (className.contains("Spinner") || className.contains("Dropdown")) {
            Log.d(TAG, "Found spinner/dropdown, clicking to expand");
            node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            
            // Wait for dropdown to open, then select Brother
            handler.postDelayed(() -> {
                AccessibilityNodeInfo root = getRootInActiveWindow();
                if (root != null) {
                    selectBrotherFromDropdown(root);
                    root.recycle();
                }
            }, 400);
            return;
        }
        
        // Recursively search children
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                selectBrotherPrinter(child);
                child.recycle();
            }
        }
    }
    
    private void selectBrotherFromDropdown(AccessibilityNodeInfo node) {
        if (node == null) return;
        
        String text = node.getText() != null ? node.getText().toString().toLowerCase() : "";
        String contentDesc = node.getContentDescription() != null ? 
                            node.getContentDescription().toString().toLowerCase() : "";
        String className = node.getClassName() != null ? node.getClassName().toString() : "";
        
        // Look for Brother printer in list items
        if ((className.contains("TextView") || className.contains("CheckedTextView") || 
             className.contains("LinearLayout")) &&
            (text.contains("brother") || text.contains("hl-l5210dn") ||
             contentDesc.contains("brother") || contentDesc.contains("hl-l5210dn"))) {
            
            Log.d(TAG, "Found Brother printer in dropdown: " + text);
            
            // Click the parent if this is just text
            AccessibilityNodeInfo clickable = node;
            while (clickable != null && !clickable.isClickable()) {
                AccessibilityNodeInfo parent = clickable.getParent();
                clickable.recycle();
                clickable = parent;
            }
            
            if (clickable != null && clickable.isClickable()) {
                clickable.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                Log.d(TAG, "Brother printer selected");
                clickable.recycle();
                return;
            }
        }
        
        // Search children recursively
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                selectBrotherFromDropdown(child);
                child.recycle();
            }
        }
    }
    
    private void clickPrintButton(AccessibilityNodeInfo node) {
        if (node == null) return;
        
        String text = node.getText() != null ? node.getText().toString() : "";
        String contentDesc = node.getContentDescription() != null ? 
                            node.getContentDescription().toString() : "";
        String className = node.getClassName() != null ? 
                          node.getClassName().toString() : "";
        String resourceId = node.getViewIdResourceName() != null ?
                           node.getViewIdResourceName() : "";
        
        // Look for Print button
        // Common identifiers: "Print", "print_button", button with "Print" text
        if (className.contains("Button") && 
            (text.equalsIgnoreCase("Print") || 
             contentDesc.equalsIgnoreCase("Print") ||
             resourceId.contains("print"))) {
            
            Log.d(TAG, "Found Print button: " + text + ", clicking...");
            boolean clicked = node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            Log.d(TAG, "Print button click result: " + clicked);
            
            if (clicked) {
                return;
            }
        }
        
        // Also check for floating action button (FAB) which might be the print button
        if (className.contains("FloatingActionButton") || className.contains("ImageButton")) {
            String desc = contentDesc.toLowerCase();
            if (desc.contains("print") || desc.contains("ok") || desc.contains("done")) {
                Log.d(TAG, "Found FAB/ImageButton, clicking: " + contentDesc);
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                return;
            }
        }
        
        // Search children recursively
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                clickPrintButton(child);
                child.recycle();
            }
        }
    }
    
    @Override
    public void onInterrupt() {
        Log.d(TAG, "Service interrupted");
        isPrinting = false;
    }
    
    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        
        AccessibilityServiceInfo info = new AccessibilityServiceInfo();
        info.eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED | 
                         AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED;
        info.feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC;
        info.notificationTimeout = 100;
        info.flags = AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;
        
        // Only monitor print spooler
        info.packageNames = new String[]{PRINT_DIALOG_PACKAGE};
        
        setServiceInfo(info);
        
        Log.d(TAG, "VPrint Accessibility service connected and configured");
    }
    
    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "Service destroyed");
        isPrinting = false;
    }
}





