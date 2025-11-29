// Popup script for printer management UI

let defaultPrinterId = null;
let printers = [];

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  await loadPrinters();
  await updateStatus();
  
  // Refresh button
  document.getElementById('refreshBtn').addEventListener('click', async () => {
    await loadPrinters();
    await updateStatus();
  });
  
  // Auto-refresh every 5 seconds
  setInterval(async () => {
    await updateStatus();
  }, 5000);
});

// Load available printers
async function loadPrinters() {
  const loadingEl = document.getElementById('loading');
  const listEl = document.getElementById('printerList');
  const errorEl = document.getElementById('error');
  
  loadingEl.style.display = 'block';
  listEl.style.display = 'none';
  errorEl.style.display = 'none';
  
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getPrinters' });
    
    if (response.success) {
      printers = response.printers || [];
      defaultPrinterId = (await chrome.storage.local.get(['defaultPrinter'])).defaultPrinter;
      
      if (printers.length === 0) {
        loadingEl.textContent = 'No printers found';
        return;
      }
      
      renderPrinters();
      loadingEl.style.display = 'none';
      listEl.style.display = 'block';
    } else {
      throw new Error(response.error || 'Failed to load printers');
    }
  } catch (error) {
    loadingEl.style.display = 'none';
    errorEl.textContent = `Error: ${error.message}`;
    errorEl.style.display = 'block';
  }
}

// Render printer list
function renderPrinters() {
  const listEl = document.getElementById('printerList');
  listEl.innerHTML = '';
  
  printers.forEach(printer => {
    const item = document.createElement('div');
    item.className = `printer-item ${printer.id === defaultPrinterId ? 'selected' : ''}`;
    
    item.innerHTML = `
      <div class="printer-name">${printer.name}</div>
      <div class="printer-status">${printer.status || 'Unknown'}</div>
    `;
    
    item.addEventListener('click', async () => {
      await setDefaultPrinter(printer.id);
    });
    
    listEl.appendChild(item);
  });
}

// Set default printer
async function setDefaultPrinter(printerId) {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'setDefaultPrinter',
      printerId
    });
    
    if (response.success) {
      defaultPrinterId = printerId;
      renderPrinters();
      await updateStatus();
    }
  } catch (error) {
    console.error('Error setting default printer:', error);
  }
}

// Update status
async function updateStatus() {
  const statusEl = document.getElementById('status');
  
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getPrinterStatus' });
    
    if (response.success) {
      const status = response.status || 'disconnected';
      const printer = printers.find(p => p.id === response.defaultPrinter);
      
      statusEl.className = `status ${status}`;
      
      if (status === 'connected' && printer) {
        statusEl.textContent = `✅ Connected: ${printer.name}`;
      } else if (status === 'printing' && printer) {
        statusEl.textContent = `🖨️ Printing: ${printer.name}`;
      } else if (status === 'disconnected') {
        statusEl.textContent = '❌ No printer connected';
      } else {
        statusEl.textContent = `⚠️ Status: ${status}`;
      }
    }
  } catch (error) {
    statusEl.className = 'status disconnected';
    statusEl.textContent = '❌ Error checking status';
  }
}






