// The browser decides when the install action is available. No extra permissions.
const status = document.querySelector('#offline-status');
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
    .then(() => { if (status) status.textContent = 'Ready offline'; })
    .catch(() => { if (status) status.textContent = 'Offline setup unavailable'; });
}
