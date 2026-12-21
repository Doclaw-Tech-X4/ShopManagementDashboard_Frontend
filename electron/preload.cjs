const { contextBridge } = require('electron');

const port = process.env.SHOPMANAGEMENT_PORT || '8765';
const apiBase = process.env.SHOPMANAGEMENT_API_BASE || `http://127.0.0.1:${port}`;

contextBridge.exposeInMainWorld('desktopConfig', {
  apiBase,
  platform: process.platform,
  isDesktop: true,
});
