@echo off
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
set ELECTRON_CACHE=%~dp0electron-cache
set ELECTRON_BUILDER_CACHE=%~dp0electron-builder-cache
npm install --no-audit --no-fund
