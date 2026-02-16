// PhishShield background (fixed)
// Compact, cleaned implementation

const tabStates = new Map();
const MAX_HISTORY_ITEMS = 10;

function getDomain(url) { try { return new URL(url).hostname; } catch (e) { return url; } }

function storeScanHistory(result) {
  chrome.storage.local.get(['scanHistory'], (res) => {
    const history = res.scanHistory || [];
    history.unshift({ url: result.url, isPhishing: result.isPhishing, timestamp: new Date().toLocaleString(), reported: false });
    if (history.length > MAX_HISTORY_ITEMS) history.pop();
    chrome.storage.local.set({ scanHistory: history });
  });
}

function makeHTML(type, hostname) {
  // Modern gradient card layout. Use concatenated strings to avoid template literal issues.
  if (type === 'phish') {
    return '' +
      '<div id="phishing-warning-popup" style="position:fixed;top:20px;right:20px;z-index:2147483647;font-family:Inter, Arial, sans-serif;">' +
        '<div style="width:420px;background:linear-gradient(180deg,#fff,#fafafa);border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,0.18);overflow:hidden;border-left:6px solid #e53935;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:linear-gradient(90deg,#ff6b6b,#ff3b3b);color:#fff;">' +
            '<div style="display:flex;gap:12px;align-items:center;">' +
              '<div style="width:36px;height:36px;border-radius:8px;background:rgba(255,255,255,0.12);display:flex;align-items:center;justify-content:center;font-size:18px;">⚠️</div>' +
              '<div>' +
                '<div style="font-weight:700;font-size:15px;">Phishing URL Checker</div>' +
                '<div style="font-size:12px;opacity:0.95;">' + hostname + '</div>' +
              '</div>' +
            '</div>' +
            '<button id="close-popup-btn" style="background:transparent;border:none;color:rgba(255,255,255,0.95);font-size:18px;cursor:pointer;">×</button>' +
          '</div>' +
          '<div style="padding:12px 16px;background:linear-gradient(180deg,#fff,#fbfbfb);">' +
            '<div style="display:flex;align-items:center;gap:12px;">' +
              '<div style="width:10px;height:40px;background:#e53935;border-radius:4px;"></div>' +
              '<div style="flex:1;">' +
                '<div style="color:#b71c1c;font-weight:700;">Phishing</div>' +
                '<div style="font-size:13px;color:#333;margin-top:6px;word-break:break-all;">' + hostname + '</div>' +
                '<div style="margin-top:10px;display:flex;gap:8px;">' +
                  '<button id="close-tab-btn" style="flex:1;padding:10px;border-radius:8px;border:none;background:linear-gradient(90deg,#fff,#f1f1f1);color:#c62828;font-weight:600;cursor:pointer;">Close Tab</button>' +
                  '<button id="report-btn" style="flex:1;padding:10px;border-radius:8px;border:1px solid #f4a5a5;background:transparent;color:#e53935;font-weight:600;cursor:pointer;">Report</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  if (type === 'same') {
    return '<div id="same-page-indicator" style="position:fixed;top:24px;right:24px;z-index:2147483647;">' +
      '<div style="padding:8px 12px;border-radius:10px;background:linear-gradient(90deg,#1976d2,#42a5f5);color:#fff;box-shadow:0 8px 20px rgba(33,150,243,0.16);font-family:Inter, Arial;font-weight:600;">🔄 Same Website <button id="close-samepage-btn" style="margin-left:8px;background:transparent;border:none;color:#fff;font-weight:700;">×</button></div>' +
      '</div>';
  }

  // safe (teal gradient)
  return '<div id="safe-url-indicator" style="position:fixed;top:24px;right:24px;z-index:2147483647;">' +
    '<div style="padding:10px 14px;border-radius:10px;background:linear-gradient(90deg,#00b894,#00cec9);color:#fff;box-shadow:0 8px 20px rgba(0,206,201,0.12);font-family:Inter, Arial;font-weight:600;">✓ Safe <button id="close-tick-btn" style="margin-left:8px;background:transparent;border:none;color:#fff;font-weight:700;">×</button></div>' +
    '</div>';
}

function injectPopup(tabId, url, isPhishing, isSamePage = false) {
  const hostname = getDomain(url);
  const type = isPhishing ? 'phish' : (isSamePage ? 'same' : 'safe');
  const html = makeHTML(type, hostname);
  chrome.scripting.executeScript({ target: { tabId }, func: (html) => {
    ['phishing-warning-popup','same-page-indicator','safe-url-indicator'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
    const wrapper = document.createElement('div'); wrapper.innerHTML = html; document.body.appendChild(wrapper);
    const close = document.getElementById('close-popup-btn') || document.getElementById('close-samepage-btn') || document.getElementById('close-tick-btn'); if (close) close.addEventListener('click', () => wrapper.remove());
    const closeTab = document.getElementById('close-tab-btn'); if (closeTab) closeTab.addEventListener('click', () => window.close());
    const report = document.getElementById('report-btn') || document.getElementById('report-safe-btn'); if (report) report.addEventListener('click', () => window.open('https://safebrowsing.google.com/safebrowsing/report_phish/?url=' + encodeURIComponent(window.location.href), '_blank'));
  }, args: [html] });
}

async function checkForPhishing(url, tabId, isReload = false) {
  try {
    const domain = getDomain(url);
    const history = await new Promise((resolve) => chrome.storage.local.get(['scanHistory'], (res) => resolve(res.scanHistory || [])));
    if (history.length && getDomain(history[0].url) === domain) { if (isReload) injectPopup(tabId, url, history[0].isPhishing, false); tabStates.set(tabId, { domain, previousUrl: url }); return history[0]; }
    const trusted = ['google.com','openai.com','microsoft.com','github.com','stackoverflow.com','youtube.com','wikipedia.org','apple.com','cloudflare.com'];
    if (trusted.some(td => domain.includes(td))) { const r = { url, isPhishing: false, timestamp: new Date().toLocaleString() }; storeScanHistory(r); injectPopup(tabId, url, false, false); tabStates.set(tabId, { domain, previousUrl: url }); return r; }
    const resp = await fetch('http://127.0.0.1:8000/predict_url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
    if (!resp.ok) throw new Error('Status ' + resp.status);
    const data = await resp.json(); const isPhish = data.prediction === 0;
    const result = { url, isPhishing: isPhish, timestamp: new Date().toLocaleString() };
    storeScanHistory(result); injectPopup(tabId, url, isPhish, false); tabStates.set(tabId, { domain, previousUrl: url }); return result;
  } catch (e) { console.error('Scan error:', e); return { error: e.message }; }
}

function debounce(f, w) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), w); }; }
const debouncedCheck = debounce(checkForPhishing, 500);

chrome.webNavigation.onCommitted.addListener((d) => { if (d.frameId === 0) debouncedCheck(d.url, d.tabId, d.transitionType === 'reload'); });
chrome.tabs.onActivated.addListener((info) => chrome.tabs.get(info.tabId, (tab) => { if (tab && tab.url) debouncedCheck(tab.url, info.tabId, false); }));
chrome.tabs.onRemoved.addListener((tabId) => tabStates.delete(tabId));

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === 'getCurrentStatus') { chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => { const url = tabs[0].url; const res = await checkForPhishing(url, tabs[0].id, false); sendResponse(res); }); return true; }
  if (req.action === 'getHistory') { chrome.storage.local.get(['scanHistory'], (res) => sendResponse(res.scanHistory || [])); return true; }
});

setInterval(() => tabStates.clear(), 30 * 60 * 1000);
console.log('PhishShield background started');
