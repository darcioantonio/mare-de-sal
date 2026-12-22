@echo off
rem Compila o MareDeSal.exe no Windows.
rem Precisa do Visual Studio (ou do Build Tools) com C++ e do Python 3.
setlocal
cd /d "%~dp0"
where cl >nul 2>nul && goto pronto
set "VSW=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
for /f "usebackq tokens=*" %%i in (`"%VSW%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VS=%%i"
if not defined VS (
  echo Nao achei o Visual Studio com C++.
  exit /b 1
)
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1
:pronto
python empacota.py || exit /b 1
rc /nologo /fo recurso.res recurso.rc || exit /b 1
cl /nologo /std:c++17 /O2 /MT /EHsc /utf-8 /W3 /DUNICODE /D_UNICODE /D_CRT_SECURE_NO_WARNINGS /external:I sdk /external:W0 mare.cpp recurso.res /Fe:MareDeSal.exe /link /SUBSYSTEM:WINDOWS /MANIFEST:NO ws2_32.lib ole32.lib shell32.lib shlwapi.lib gdiplus.lib dwmapi.lib user32.lib gdi32.lib advapi32.lib uuid.lib || exit /b 1
del mare.obj recurso.res >nul 2>nul
dir MareDeSal.exe | find "MareDeSal"
