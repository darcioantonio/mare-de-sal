// Maré de Sal para Windows.
//
// O .exe é uma janela em C++ com o jogo inteiro embutido. O desenho fica por conta do WebView2,
// o motor do Edge que já vem no Windows, aqui configurado para jogo: placa de vídeo dedicada,
// tela cheia sem borda, sem atalhos de navegador e sem nada em volta.
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include "servidor.hpp"
#include <windows.h>
#include <objbase.h>
#include <objidl.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <windowsx.h>
#include <dwmapi.h>
#include <gdiplus.h>
#include <chrono>
#include <cstdio>
#include <functional>
#include <string>
#include "WebView2.h"

#define VERSAO L"1.0.0"
static const wchar_t *TITULO = L"Mar\u00e9 de Sal";
static const COLORREF FUNDO = RGB(6, 28, 32);

// ---------------------------------------------------------------- utilidades
static std::wstring largo(const std::string &s) {
  int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), nullptr, 0);
  std::wstring r(static_cast<size_t>(n), L'\0');
  MultiByteToWideChar(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), &r[0], n);
  return r;
}
static std::string estreito(const std::wstring &s) {
  int n = WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), nullptr, 0, nullptr, nullptr);
  std::string r(static_cast<size_t>(n), '\0');
  WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), &r[0], n, nullptr, nullptr);
  return r;
}
static std::wstring pastaDados() {
  static std::wstring p = [] {
    PWSTR a = nullptr;
    std::wstring r;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &a))) r = std::wstring(a) + L"\\MareDeSal";
    CoTaskMemFree(a);
    if (!r.empty()) CreateDirectoryW(r.c_str(), nullptr);
    return r;
  }();
  return p;
}
// registro curto do que aconteceu, para descobrir por que não abriu num PC
static void anota(const std::string &t) {
  static bool primeira = true;
  FILE *f = _wfopen((pastaDados() + L"\\registro.txt").c_str(), primeira ? L"wb" : L"ab");
  primeira = false;
  if (!f) return;
  SYSTEMTIME h;
  GetLocalTime(&h);
  std::fprintf(f, "%02d:%02d:%02d.%03d  %s\r\n", h.wHour, h.wMinute, h.wSecond, h.wMilliseconds, t.c_str());
  std::fclose(f);
}
static std::string hexa(HRESULT h) {
  char b[16];
  std::snprintf(b, sizeof b, "0x%08lX", static_cast<unsigned long>(h));
  return b;
}
static std::pair<const void *, size_t> recurso(const wchar_t *nome) {
  HRSRC r = FindResourceW(nullptr, nome, RT_RCDATA);
  HGLOBAL g = r ? LoadResource(nullptr, r) : nullptr;
  return {g ? LockResource(g) : nullptr, r ? SizeofResource(nullptr, r) : 0};
}

// ---------------------------------------------------------------- COM: identificadores e avisos do WebView2
static constexpr int dig(char c) { return c >= 'a' ? c - 'a' + 10 : c >= 'A' ? c - 'A' + 10 : c - '0'; }
static constexpr unsigned long long num(const char *s, int n) {
  unsigned long long v = 0;
  for (int i = 0; i < n; i++) v = v * 16 + static_cast<unsigned>(dig(s[i]));
  return v;
}
static constexpr GUID guia(const char (&s)[37]) {
  GUID g{};
  g.Data1 = static_cast<unsigned long>(num(s, 8));
  g.Data2 = static_cast<unsigned short>(num(s + 9, 4));
  g.Data3 = static_cast<unsigned short>(num(s + 14, 4));
  g.Data4[0] = static_cast<unsigned char>(num(s + 19, 2));
  g.Data4[1] = static_cast<unsigned char>(num(s + 21, 2));
  for (int i = 0; i < 6; i++) g.Data4[2 + i] = static_cast<unsigned char>(num(s + 24 + i * 2, 2));
  return g;
}
template <class I> struct Id;
#define ID_DE(I, s) template <> struct Id<I> { static constexpr GUID v = guia(s); };
ID_DE(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler, "4e8a3389-c9d8-4bd2-b6b5-124fee6cc14d")
ID_DE(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler, "6c4819f3-c9b7-4260-8127-c9f5bde7f68c")
ID_DE(ICoreWebView2WebMessageReceivedEventHandler, "57213f19-00e6-49fa-8e07-898ea01ecbd2")
ID_DE(ICoreWebView2NavigationCompletedEventHandler, "d33a35bf-1c49-4f98-93ab-006e0533fe1c")
ID_DE(ICoreWebView2NavigationStartingEventHandler, "9adbe429-f36d-432b-9ddc-f8881fbd76e3")
ID_DE(ICoreWebView2NewWindowRequestedEventHandler, "d4c185fe-c81c-4989-97af-2d3fa7ab5651")
ID_DE(ICoreWebView2ProcessFailedEventHandler, "79e0aea4-990b-42d9-aa1d-0fcc2e5bc7f1")
ID_DE(ICoreWebView2AcceleratorKeyPressedEventHandler, "b29c7e28-fa79-41a8-8e44-65811c76dcb2")
ID_DE(ICoreWebView2ContainsFullScreenElementChangedEventHandler, "e45d98b1-afef-45be-8baf-6c7728867f73")
ID_DE(ICoreWebView2WindowCloseRequestedEventHandler, "5c19e9e0-092f-486b-affa-ca8231913039")
ID_DE(ICoreWebView2PermissionRequestedEventHandler, "15e1c6a3-c72a-4df3-91d7-d097fbec6bfd")
ID_DE(ICoreWebView2CapturePreviewCompletedHandler, "697e05e9-3d8f-45fa-96f4-8ffe1ededaf5")
ID_DE(ICoreWebView2ExecuteScriptCompletedHandler, "49511172-cc67-4bca-9923-137112f4c4cc")
ID_DE(ICoreWebView2EnvironmentOptions, "2fde08a8-1e9a-4766-8c05-95a9ceb9d1c5")

template <class I, class A, class B> class Aviso final : public I {
  std::atomic<ULONG> refs{1};
  std::function<HRESULT(A, B)> f;

public:
  explicit Aviso(std::function<HRESULT(A, B)> g) : f(std::move(g)) {}
  HRESULT STDMETHODCALLTYPE Invoke(A a, B b) override { return f(a, b); }
  ULONG STDMETHODCALLTYPE AddRef() override { return ++refs; }
  ULONG STDMETHODCALLTYPE Release() override {
    ULONG n = --refs;
    if (!n) delete this;
    return n;
  }
  HRESULT STDMETHODCALLTYPE QueryInterface(REFIID id, void **p) override {
    if (IsEqualIID(id, Id<I>::v) || IsEqualIID(id, IID_IUnknown)) {
      *p = this;
      AddRef();
      return S_OK;
    }
    *p = nullptr;
    return E_NOINTERFACE;
  }
};
// cria o aviso, passa adiante e solta a nossa referência
template <class I, class A, class B, class Usa> static HRESULT com(std::function<HRESULT(A, B)> f, Usa usa) {
  auto *a = new Aviso<I, A, B>(std::move(f));
  HRESULT h = usa(static_cast<I *>(a));
  a->Release();
  return h;
}
template <class T> struct Guarda { // ponteiro COM que se solta sozinho
  T *p = nullptr;
  ~Guarda() { solta(); }
  void solta() { if (p) { p->Release(); p = nullptr; } }
  T *operator->() const { return p; }
  explicit operator bool() const { return p != nullptr; }
};

// interfaces mais novas que o cabeçalho incluído: só o que o jogo usa, na ordem oficial
struct ICor { BYTE A, R, G, B; };
struct IControle2 : ICoreWebView2Controller {
  virtual HRESULT STDMETHODCALLTYPE get_DefaultBackgroundColor(ICor *) = 0;
  virtual HRESULT STDMETHODCALLTYPE put_DefaultBackgroundColor(ICor) = 0;
};
struct IAjustes3 : ICoreWebView2Settings {
  virtual HRESULT STDMETHODCALLTYPE get_UserAgent(LPWSTR *) = 0;
  virtual HRESULT STDMETHODCALLTYPE put_UserAgent(LPCWSTR) = 0;
  virtual HRESULT STDMETHODCALLTYPE get_AreBrowserAcceleratorKeysEnabled(BOOL *) = 0;
  virtual HRESULT STDMETHODCALLTYPE put_AreBrowserAcceleratorKeysEnabled(BOOL) = 0;
};
static constexpr GUID ID_CONTROLE2 = guia("c979903e-d4ca-4228-92eb-47ee3fa96eab");
static constexpr GUID ID_AJUSTES3 = guia("fdb5ab74-af33-4854-84f0-0a631deb5eba");

class Opcoes final : public ICoreWebView2EnvironmentOptions {
  std::atomic<ULONG> refs{1};
  std::wstring args;
  static HRESULT copia(const std::wstring &s, LPWSTR *v) {
    size_t n = (s.size() + 1) * sizeof(wchar_t);
    *v = static_cast<LPWSTR>(CoTaskMemAlloc(n));
    if (!*v) return E_OUTOFMEMORY;
    std::memcpy(*v, s.c_str(), n);
    return S_OK;
  }

public:
  explicit Opcoes(std::wstring a) : args(std::move(a)) {}
  HRESULT STDMETHODCALLTYPE get_AdditionalBrowserArguments(LPWSTR *v) override { return copia(args, v); }
  HRESULT STDMETHODCALLTYPE put_AdditionalBrowserArguments(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_Language(LPWSTR *v) override { return copia(L"pt-BR", v); }
  HRESULT STDMETHODCALLTYPE put_Language(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_TargetCompatibleBrowserVersion(LPWSTR *v) override { return copia(L"100.0.1185.36", v); }
  HRESULT STDMETHODCALLTYPE put_TargetCompatibleBrowserVersion(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_AllowSingleSignOnUsingOSPrimaryAccount(BOOL *v) override { *v = FALSE; return S_OK; }
  HRESULT STDMETHODCALLTYPE put_AllowSingleSignOnUsingOSPrimaryAccount(BOOL) override { return S_OK; }
  ULONG STDMETHODCALLTYPE AddRef() override { return ++refs; }
  ULONG STDMETHODCALLTYPE Release() override {
    ULONG n = --refs;
    if (!n) delete this;
    return n;
  }
  HRESULT STDMETHODCALLTYPE QueryInterface(REFIID id, void **p) override {
    if (IsEqualIID(id, Id<ICoreWebView2EnvironmentOptions>::v) || IsEqualIID(id, IID_IUnknown)) {
      *p = static_cast<ICoreWebView2EnvironmentOptions *>(this);
      AddRef();
      return S_OK;
    }
    *p = nullptr;
    return E_NOINTERFACE;
  }
};

// ---------------------------------------------------------------- acha e liga o WebView2 do Windows
#ifndef CARREGADOR_OFICIAL
static std::wstring pastaMotor() {
  const wchar_t *chave = L"SOFTWARE\\Microsoft\\EdgeUpdate\\ClientState\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
  for (HKEY raiz : {HKEY_LOCAL_MACHINE, HKEY_CURRENT_USER}) {
    HKEY k;
    if (RegOpenKeyExW(raiz, chave, 0, KEY_READ | KEY_WOW64_32KEY, &k) != ERROR_SUCCESS) continue;
    wchar_t v[MAX_PATH * 2];
    DWORD n = sizeof v;
    LSTATUS r = RegGetValueW(k, nullptr, L"EBWebView", RRF_RT_REG_SZ, nullptr, v, &n);
    RegCloseKey(k);
    if (r == ERROR_SUCCESS && v[0]) return v;
  }
  return {};
}
static HRESULT criaMotor(const wchar_t *dados, ICoreWebView2EnvironmentOptions *o, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *f) {
  std::wstring p = pastaMotor();
  if (p.empty()) return HRESULT_FROM_WIN32(ERROR_FILE_NOT_FOUND);
  p += L"\\EBWebView\\x64\\EmbeddedBrowserWebView.dll";
  HMODULE d = LoadLibraryExW(p.c_str(), nullptr, LOAD_WITH_ALTERED_SEARCH_PATH);
  if (!d) return HRESULT_FROM_WIN32(GetLastError());
  using Cria = HRESULT(STDMETHODCALLTYPE *)(bool, int, PCWSTR, IUnknown *, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);
  auto cria = reinterpret_cast<Cria>(reinterpret_cast<void *>(GetProcAddress(d, "CreateWebViewEnvironmentWithOptionsInternal")));
  return cria ? cria(true, 0, dados, o, f) : HRESULT_FROM_WIN32(ERROR_PROC_NOT_FOUND);
}
#else
STDAPI CreateCoreWebView2EnvironmentWithOptions(PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions *, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);
static HRESULT criaMotor(const wchar_t *dados, ICoreWebView2EnvironmentOptions *o, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *f) {
  return CreateCoreWebView2EnvironmentWithOptions(nullptr, dados, o, f);
}
#endif

// ---------------------------------------------------------------- o programa
struct Programa {
  HWND janela = nullptr;
  Pacote pacote;
  Servidor servidor;
  std::wstring casa, teste, extra, roteiro;
  bool cheia = true, abriu = false, seguro = false;
  int espera = 0;
  WINDOWPLACEMENT antes{};
  Guarda<ICoreWebView2Environment> motor;
  Guarda<ICoreWebView2Controller> controle;
  Guarda<ICoreWebView2> pagina;
  Gdiplus::Bitmap *abertura = nullptr;
} G;

static void falha(const std::wstring &t) {
  anota("falha: " + estreito(t));
  if (G.teste.empty()) MessageBoxW(G.janela, t.c_str(), TITULO, MB_ICONERROR | MB_OK);
  else ExitProcess(3);
}

static void telaCheia(bool liga) {
  HWND h = G.janela;
  LONG_PTR e = GetWindowLongPtrW(h, GWL_STYLE);
  if (liga) {
    G.antes.length = sizeof G.antes;
    GetWindowPlacement(h, &G.antes);
    MONITORINFO m{};
    m.cbSize = sizeof m;
    GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &m);
    SetWindowLongPtrW(h, GWL_STYLE, (e & ~static_cast<LONG_PTR>(WS_OVERLAPPEDWINDOW)) | WS_POPUP);
    SetWindowPos(h, HWND_TOP, m.rcMonitor.left, m.rcMonitor.top, m.rcMonitor.right - m.rcMonitor.left, m.rcMonitor.bottom - m.rcMonitor.top, SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  } else {
    SetWindowLongPtrW(h, GWL_STYLE, (e & ~static_cast<LONG_PTR>(WS_POPUP)) | WS_OVERLAPPEDWINDOW);
    SetWindowPlacement(h, &G.antes);
    SetWindowPos(h, nullptr, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  }
  G.cheia = liga;
}
static void encaixa() {
  if (!G.controle) return;
  RECT r;
  GetClientRect(G.janela, &r);
  G.controle->put_Bounds(r);
}
static void foca() {
  if (G.controle && G.abriu) G.controle->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
}
static void mostra() {
  if (G.abriu || !G.controle) return;
  G.abriu = true;
  G.controle->put_IsVisible(TRUE);
  foca();
}
static void abreFora(const std::wstring &u) { // links dos créditos vão para o navegador da pessoa
  if (u.rfind(L"https://", 0) == 0) ShellExecuteW(nullptr, L"open", u.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
}

// foto da tela, usada pelos testes automáticos
static void fotografa() {
  IStream *s = nullptr;
  if (FAILED(SHCreateStreamOnFileEx(G.teste.c_str(), STGM_CREATE | STGM_WRITE, FILE_ATTRIBUTE_NORMAL, TRUE, nullptr, &s))) ExitProcess(4);
  struct Fim final : ICoreWebView2CapturePreviewCompletedHandler {
    IStream *s;
    explicit Fim(IStream *x) : s(x) {}
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT h) override {
      s->Commit(STGC_DEFAULT);
      s->Release();
      anota("foto " + hexa(h));
      PostMessageW(G.janela, WM_CLOSE, 0, 0);
      return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return 1; }
    ULONG STDMETHODCALLTYPE Release() override { return 1; }
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **p) override { *p = this; return S_OK; }
  };
  static Fim fim(s);
  G.pagina->CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, s, &fim);
}

// roteiro em JavaScript que joga sozinho, usado pelos testes automáticos
static void rodaRoteiro() {
  if (G.roteiro.empty()) return;
  std::string txt;
  if (FILE *f = _wfopen(G.roteiro.c_str(), L"rb")) {
    char b[4096];
    for (size_t n; (n = fread(b, 1, sizeof b, f)) > 0;) txt.append(b, n);
    fclose(f);
  }
  struct Fim final : ICoreWebView2ExecuteScriptCompletedHandler {
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT h, LPCWSTR) override {
      anota("roteiro " + hexa(h));
      return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return 1; }
    ULONG STDMETHODCALLTYPE Release() override { return 1; }
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **p) override { *p = this; return S_OK; }
  };
  static Fim fim;
  G.pagina->ExecuteScript(largo(txt).c_str(), &fim);
}

static void recado(const std::wstring &t) {
  if (t == L"pronto") {
    anota("jogo carregado");
    mostra();
    if (!G.teste.empty()) {
      rodaRoteiro();
      SetTimer(G.janela, 7, static_cast<UINT>(G.espera), nullptr);
    }
  } else if (t == L"tela") telaCheia(!G.cheia);
  else if (t == L"sair") PostMessageW(G.janela, WM_CLOSE, 0, 0);
  else if (t.rfind(L"info:", 0) == 0) anota(estreito(t.substr(5, 600)));
}

static HRESULT prepara(HRESULT h, ICoreWebView2Controller *c) {
  if (FAILED(h) || !c) {
    falha(L"N\u00e3o deu para abrir a janela do jogo (" + largo(hexa(h)) + L").");
    PostMessageW(G.janela, WM_CLOSE, 0, 0);
    return h;
  }
  G.controle.p = c;
  c->AddRef();
  c->get_CoreWebView2(&G.pagina.p);
  c->put_IsVisible(FALSE);
  Guarda<IControle2> c2;
  if (SUCCEEDED(c->QueryInterface(ID_CONTROLE2, reinterpret_cast<void **>(&c2.p)))) c2->put_DefaultBackgroundColor({255, 6, 28, 32});
  Guarda<ICoreWebView2Settings> a;
  if (SUCCEEDED(G.pagina->get_Settings(&a.p))) {
    a->put_AreDefaultContextMenusEnabled(FALSE);
    a->put_AreDevToolsEnabled(FALSE);
    a->put_IsStatusBarEnabled(FALSE);
    a->put_IsZoomControlEnabled(FALSE);
    a->put_IsBuiltInErrorPageEnabled(FALSE);
    Guarda<IAjustes3> a3;
    if (SUCCEEDED(a->QueryInterface(ID_AJUSTES3, reinterpret_cast<void **>(&a3.p)))) a3->put_AreBrowserAcceleratorKeysEnabled(FALSE);
  }
  encaixa();
  EventRegistrationToken t;
  ICoreWebView2 *w = G.pagina.p;
  com<ICoreWebView2WebMessageReceivedEventHandler, ICoreWebView2 *, ICoreWebView2WebMessageReceivedEventArgs *>(
      [](ICoreWebView2 *, ICoreWebView2WebMessageReceivedEventArgs *e) {
        LPWSTR s = nullptr, u = nullptr;
        e->get_Source(&u);
        if (u && std::wstring(u).rfind(G.casa, 0) == 0 && SUCCEEDED(e->TryGetWebMessageAsString(&s)) && s) recado(s);
        CoTaskMemFree(s);
        CoTaskMemFree(u);
        return S_OK;
      },
      [&](auto *f) { return w->add_WebMessageReceived(f, &t); });
  com<ICoreWebView2NavigationStartingEventHandler, ICoreWebView2 *, ICoreWebView2NavigationStartingEventArgs *>(
      [](ICoreWebView2 *, ICoreWebView2NavigationStartingEventArgs *e) {
        LPWSTR u = nullptr;
        e->get_Uri(&u);
        if (u && std::wstring(u).rfind(G.casa, 0) != 0) {
          e->put_Cancel(TRUE);
          abreFora(u);
        }
        CoTaskMemFree(u);
        return S_OK;
      },
      [&](auto *f) { return w->add_NavigationStarting(f, &t); });
  com<ICoreWebView2NewWindowRequestedEventHandler, ICoreWebView2 *, ICoreWebView2NewWindowRequestedEventArgs *>(
      [](ICoreWebView2 *, ICoreWebView2NewWindowRequestedEventArgs *e) {
        LPWSTR u = nullptr;
        e->get_Uri(&u);
        e->put_Handled(TRUE);
        if (u) abreFora(u);
        CoTaskMemFree(u);
        return S_OK;
      },
      [&](auto *f) { return w->add_NewWindowRequested(f, &t); });
  com<ICoreWebView2NavigationCompletedEventHandler, ICoreWebView2 *, ICoreWebView2NavigationCompletedEventArgs *>(
      [](ICoreWebView2 *, ICoreWebView2NavigationCompletedEventArgs *e) {
        BOOL ok = FALSE;
        e->get_IsSuccess(&ok);
        anota(ok ? "pagina aberta" : "pagina nao abriu");
        mostra();
        return S_OK;
      },
      [&](auto *f) { return w->add_NavigationCompleted(f, &t); });
  com<ICoreWebView2ProcessFailedEventHandler, ICoreWebView2 *, ICoreWebView2ProcessFailedEventArgs *>(
      [](ICoreWebView2 *, ICoreWebView2ProcessFailedEventArgs *e) {
        COREWEBVIEW2_PROCESS_FAILED_KIND k;
        e->get_ProcessFailedKind(&k);
        anota("processo caiu, tipo " + std::to_string(static_cast<int>(k)));
        if (k == COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) G.pagina->Reload();
        else if (k == COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED) {
          falha(L"O jogo fechou sozinho. Abra de novo; se repetir, atualize o driver da placa de v\u00eddeo.");
          PostMessageW(G.janela, WM_CLOSE, 0, 0);
        }
        return S_OK;
      },
      [&](auto *f) { return w->add_ProcessFailed(f, &t); });
  com<ICoreWebView2WindowCloseRequestedEventHandler, ICoreWebView2 *, IUnknown *>(
      [](ICoreWebView2 *, IUnknown *) {
        PostMessageW(G.janela, WM_CLOSE, 0, 0);
        return S_OK;
      },
      [&](auto *f) { return w->add_WindowCloseRequested(f, &t); });
  com<ICoreWebView2AcceleratorKeyPressedEventHandler, ICoreWebView2Controller *, ICoreWebView2AcceleratorKeyPressedEventArgs *>(
      [](ICoreWebView2Controller *, ICoreWebView2AcceleratorKeyPressedEventArgs *e) {
        COREWEBVIEW2_KEY_EVENT_KIND k;
        UINT v = 0;
        e->get_KeyEventKind(&k);
        e->get_VirtualKey(&v);
        COREWEBVIEW2_PHYSICAL_KEY_STATUS s{};
        e->get_PhysicalKeyStatus(&s);
        bool desce = k == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN || k == COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN;
        if (desce && (v == VK_F11 || (v == VK_RETURN && s.IsMenuKeyDown))) {
          if (!s.WasKeyDown) PostMessageW(G.janela, WM_APP + 1, 0, 0);
          e->put_Handled(TRUE);
        } else if (v == VK_MENU || v == VK_F10) e->put_Handled(TRUE); // Alt sozinho não rouba o foco do jogo
        return S_OK;
      },
      [&](auto *f) { return c->add_AcceleratorKeyPressed(f, &t); });
  anota("abrindo " + estreito(G.casa));
  w->Navigate((G.casa + G.extra).c_str());
  return S_OK;
}

static void ligaMotor() {
  std::wstring args = L"--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding";
  if (!G.seguro) args += L" --force_high_performance_gpu --ignore-gpu-blocklist";
  auto *o = new Opcoes(args);
  HRESULT h = com<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler, HRESULT, ICoreWebView2Environment *>(
      [](HRESULT r, ICoreWebView2Environment *e) -> HRESULT {
        if (FAILED(r) || !e) {
          falha(L"O motor gr\u00e1fico do Windows n\u00e3o respondeu (" + largo(hexa(r)) + L").");
          PostMessageW(G.janela, WM_CLOSE, 0, 0);
          return r;
        }
        G.motor.p = e;
        e->AddRef();
        LPWSTR v = nullptr;
        if (SUCCEEDED(e->get_BrowserVersionString(&v)) && v) anota("WebView2 " + estreito(v));
        CoTaskMemFree(v);
        return com<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler, HRESULT, ICoreWebView2Controller *>(
            prepara, [&](auto *f) { return e->CreateCoreWebView2Controller(G.janela, f); });
      },
      [&](auto *f) { return criaMotor((pastaDados() + L"\\motor").c_str(), o, f); });
  o->Release();
  if (FAILED(h)) {
    anota("sem WebView2: " + hexa(h));
    if (!G.teste.empty()) ExitProcess(5);
    int r = MessageBoxW(G.janela,
                        L"Falta um componente do Windows para o jogo abrir: o Microsoft Edge WebView2.\n\n"
                        L"Ele \u00e9 gr\u00e1tis, da pr\u00f3pria Microsoft, e quase todo Windows 10 e 11 j\u00e1 tem.\n\n"
                        L"Quer baixar agora no site da Microsoft? Depois de instalar, \u00e9 s\u00f3 abrir o jogo de novo.",
                        TITULO, MB_ICONINFORMATION | MB_YESNO);
    if (r == IDYES) abreFora(L"https://go.microsoft.com/fwlink/p/?LinkId=2124703");
    PostMessageW(G.janela, WM_CLOSE, 0, 0);
  }
}

// ---------------------------------------------------------------- janela
static void pinta(HWND h) { // abertura: o mesmo fundo e título da tela de carregar do jogo
  PAINTSTRUCT ps;
  HDC d = BeginPaint(h, &ps);
  RECT r;
  GetClientRect(h, &r);
  int w = r.right, a = r.bottom;
  if (w > 0 && a > 0 && !G.abriu) {
    HDC m = CreateCompatibleDC(d);
    HBITMAP b = CreateCompatibleBitmap(d, w, a);
    HGDIOBJ v = SelectObject(m, b);
    {
      using namespace Gdiplus;
      Graphics g(m);
      LinearGradientBrush f(Point(0, 0), Point(0, a * 6 / 10 + 1), Color(255, 10, 42, 48), Color(255, 6, 28, 32));
      SolidBrush s(Color(255, 6, 28, 32));
      g.FillRectangle(&s, 0, 0, w, a);
      g.FillRectangle(&f, 0, 0, w, a * 6 / 10);
      if (G.abertura) {
        // mesma conta da tela de carregar: letra de 15% do menor lado, margem de 7%, barra e texto embaixo
        float esc = static_cast<float>(GetDpiForWindow(h)) / 96.f, menor = static_cast<float>(w < a ? w : a) / esc, px = menor * .15f, margem = menor * .07f * esc;
        px = px < 64 ? 64 : px > 170 ? 170 : px;
        float k = px / 170.f * esc / 2, iw = static_cast<float>(G.abertura->GetWidth()) * k, ih = static_cast<float>(G.abertura->GetHeight()) * k;
        g.SetInterpolationMode(InterpolationModeHighQualityBicubic);
        g.DrawImage(G.abertura, RectF(margem, static_cast<float>(a) - margem - 63.f * esc - ih, iw, ih));
      }
    }
    BitBlt(d, 0, 0, w, a, m, 0, 0, SRCCOPY);
    SelectObject(m, v);
    DeleteObject(b);
    DeleteDC(m);
  }
  EndPaint(h, &ps);
}

static LRESULT CALLBACK trata(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_SIZE: encaixa(); if (!G.abriu) InvalidateRect(h, nullptr, FALSE); return 0;
  case WM_MOVE: if (G.controle) G.controle->NotifyParentWindowPositionChanged(); return 0;
  case WM_ERASEBKGND: return 1;
  case WM_PAINT: pinta(h); return 0;
  case WM_SETFOCUS: foca(); return 0;
  case WM_ACTIVATE: if (LOWORD(w) != WA_INACTIVE) SetFocus(h); return 0;
  case WM_APP + 1: telaCheia(!G.cheia); return 0;
  case WM_APP + 2: // abriram o jogo de novo: traz esta janela para a frente
    if (IsIconic(h)) ShowWindow(h, SW_RESTORE);
    SetForegroundWindow(h);
    return 0;
  case WM_KEYDOWN: if (w == VK_F11) telaCheia(!G.cheia); return 0;
  case WM_SYSKEYDOWN: if (w == VK_RETURN) { telaCheia(!G.cheia); return 0; } break;
  case WM_SYSCOMMAND: // não deixa o descanso de tela entrar no meio da partida
    if ((w & 0xFFF0) == SC_SCREENSAVE || (w & 0xFFF0) == SC_MONITORPOWER || (w & 0xFFF0) == SC_KEYMENU) return 0;
    break;
  case WM_TIMER:
    KillTimer(h, w);
    if (w == 7) fotografa();
    if (w == 8) { anota("teste demorou demais"); ExitProcess(6); }
    return 0;
  case WM_GETMINMAXINFO: reinterpret_cast<MINMAXINFO *>(l)->ptMinTrackSize = {800, 450}; return 0;
  case WM_DPICHANGED: {
    auto *r = reinterpret_cast<RECT *>(l);
    if (!G.cheia) SetWindowPos(h, nullptr, r->left, r->top, r->right - r->left, r->bottom - r->top, SWP_NOZORDER | SWP_NOACTIVATE);
    return 0;
  }
  case WM_CLOSE: DestroyWindow(h); return 0;
  case WM_DESTROY:
    if (G.controle) G.controle->Close();
    G.pagina.solta();
    G.controle.solta();
    G.motor.solta();
    PostQuitMessage(0);
    return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE, PWSTR, int) {
  int n = 0;
  LPWSTR *v = CommandLineToArgvW(GetCommandLineW(), &n);
  bool janelado = false;
  for (int i = 1; v && i < n; i++) {
    std::wstring a = v[i];
    if (a == L"--janela") janelado = true;
    else if (a == L"--seguro") G.seguro = true; // sem mexer na escolha da placa de vídeo
    else if (a.rfind(L"--foto=", 0) == 0) G.teste = a.substr(7);
    else if (a.rfind(L"--espera=", 0) == 0) G.espera = _wtoi(a.c_str() + 9);
    else if (a.rfind(L"--extra=", 0) == 0) G.extra = a.substr(8);
    else if (a.rfind(L"--roteiro=", 0) == 0) G.roteiro = a.substr(10);
  }
  LocalFree(v);

  HANDLE unico = CreateMutexW(nullptr, TRUE, L"Local\\MareDeSal");
  if (GetLastError() == ERROR_ALREADY_EXISTS && G.teste.empty()) {
    if (HWND outra = FindWindowW(L"MareDeSal", nullptr)) {
      AllowSetForegroundWindow(ASFW_ANY);
      PostMessageW(outra, WM_APP + 2, 0, 0);
    }
    return 0;
  }
  anota("Mare de Sal " + estreito(VERSAO));
  if (FAILED(CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED))) return 1;
  WSADATA ws;
  WSAStartup(MAKEWORD(2, 2), &ws);
  ULONG_PTR gdi = 0;
  Gdiplus::GdiplusStartupInput gi;
  Gdiplus::GdiplusStartup(&gdi, &gi, nullptr);
  if (auto img = recurso(L"ABERTURA"); img.first) {
    if (IStream *s = SHCreateMemStream(static_cast<const BYTE *>(img.first), static_cast<UINT>(img.second))) {
      G.abertura = Gdiplus::Bitmap::FromStream(s);
      s->Release();
    }
  }

  WNDCLASSEXW c{};
  c.cbSize = sizeof c;
  c.style = CS_HREDRAW | CS_VREDRAW;
  c.lpfnWndProc = trata;
  c.hInstance = inst;
  c.hIcon = LoadIconW(inst, L"ICONE");
  c.hIconSm = static_cast<HICON>(LoadImageW(inst, L"ICONE", IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), 0));
  c.hCursor = LoadCursorW(nullptr, IDC_ARROW);
  c.hbrBackground = CreateSolidBrush(FUNDO);
  c.lpszClassName = L"MareDeSal";
  RegisterClassExW(&c);

  // começa no monitor onde está o mouse
  POINT p;
  GetCursorPos(&p);
  MONITORINFO mi{};
  mi.cbSize = sizeof mi;
  GetMonitorInfoW(MonitorFromPoint(p, MONITOR_DEFAULTTOPRIMARY), &mi);
  int lw = mi.rcWork.right - mi.rcWork.left, la = mi.rcWork.bottom - mi.rcWork.top, jw = lw * 7 / 10, ja = jw * 9 / 16;
  if (ja > la * 8 / 10) { ja = la * 8 / 10; jw = ja * 16 / 9; }
  G.janela = CreateWindowExW(WS_EX_APPWINDOW, L"MareDeSal", TITULO, WS_OVERLAPPEDWINDOW, mi.rcWork.left + (lw - jw) / 2, mi.rcWork.top + (la - ja) / 2, jw, ja, nullptr, nullptr, inst, nullptr);
  if (!G.janela) return 1;
  BOOL escuro = TRUE;
  DwmSetWindowAttribute(G.janela, 20 /* barra de título escura */, &escuro, sizeof escuro);
  if (janelado) G.cheia = false;
  else telaCheia(true);
  ShowWindow(G.janela, SW_SHOW);
  SetForegroundWindow(G.janela);
  UpdateWindow(G.janela);
  SetThreadExecutionState(ES_CONTINUOUS | ES_DISPLAY_REQUIRED | ES_SYSTEM_REQUIRED); // joga no controle sem a tela apagar

  auto pak = recurso(L"JOGO");
  if (!G.pacote.abre(pak.first, pak.second)) {
    falha(L"O arquivo do jogo est\u00e1 incompleto. Baixe de novo.");
    return 2;
  }
  if (!G.servidor.abre(G.pacote, 47613, 20)) {
    falha(L"N\u00e3o deu para iniciar o jogo: outro programa est\u00e1 usando as portas locais. Reinicie o PC e tente de novo.");
    return 2;
  }
  G.casa = L"http://127.0.0.1:" + std::to_wstring(G.servidor.porta()) + L"/";
  anota(std::to_string(G.pacote.quantos()) + " arquivos, porta " + std::to_string(G.servidor.porta()));
  if (!G.teste.empty()) SetTimer(G.janela, 8, 300000, nullptr);
  ligaMotor();

  MSG m;
  while (GetMessageW(&m, nullptr, 0, 0) > 0) {
    TranslateMessage(&m);
    DispatchMessageW(&m);
  }
  delete G.abertura;
  Gdiplus::GdiplusShutdown(gdi);
  ReleaseMutex(unico);
  CloseHandle(unico);
  anota("fim");
  ExitProcess(0); // as conversas do servidor ainda abertas terminam junto
}
