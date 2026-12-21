# Doclawtech POS (Frontend + Desktop Shell)

This folder contains the React/Vite frontend and the Electron desktop shell.

## Web/dev
```bash
npm install
npm run dev
```

## Desktop (Windows, local backend on same device)
See `../DESKTOP_BUILD.md` for full steps (build backend exe with PyInstaller, then package Electron to MSI/MSIX).

Quick commands (after backend exe is built):
```bash
npm install
npm run desktop:dist:msi
npm run desktop:dist:store
```
