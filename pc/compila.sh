#!/bin/sh
# Compila o .exe no Linux ou no Mac com o zig (pip install ziglang). No Windows, use compila.bat.
set -e
cd "$(dirname "$0")"
Z="${ZIG:-python3 -m ziglang}"
python3 empacota.py
$Z rc /:auto-includes gnu recurso.rc recurso.res
$Z c++ -target x86_64-windows-gnu -std=c++17 -O2 -s -municode -Wl,--subsystem,windows -static \
  -isystem sdk -isystem sdk/gnu mare.cpp recurso.res -o MareDeSal.exe \
  -lws2_32 -lole32 -lshell32 -lshlwapi -lgdiplus -ldwmapi -luser32 -lgdi32 -ladvapi32 -luuid
ls -la MareDeSal.exe
