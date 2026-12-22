// Pacote do jogo e servidor mínimo que o entrega para a janela.
// Tudo sai direto da memória do .exe e só atende este próprio computador (127.0.0.1).
#pragma once
#include <atomic>
#include <cstdint>
#include <cstring>
#include <string>
#include <string_view>
#include <thread>
#include <unordered_map>
#include <vector>
#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
using soquete = SOCKET;
static inline void fechaSoquete(soquete s) { closesocket(s); }
constexpr int SEM_SINAL = 0;
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>
using soquete = int;
constexpr soquete INVALID_SOCKET = -1;
static inline void fechaSoquete(soquete s) { ::close(s); }
constexpr int SEM_SINAL = MSG_NOSIGNAL;
#endif

struct Arquivo {
  const char *dados = nullptr;
  size_t tamanho = 0;
  const char *tipo = "application/octet-stream";
  bool comprimido = false;
};

// Formato (ver empacota.py): "MARE1\0\0\0", u32 quantos, e para cada um
// u16 tamanho do nome, nome, u8 comprimido, u64 posição, u64 tamanho; depois os dados.
class Pacote {
public:
  bool abre(const void *memoria, size_t n) {
    const char *p = static_cast<const char *>(memoria), *fim = p + n;
    if (!p || n < 12 || std::memcmp(p, "MARE1\0\0\0", 8) != 0) return false;
    uint32_t quantos;
    std::memcpy(&quantos, p + 8, 4);
    const char *q = p + 12;
    for (uint32_t i = 0; i < quantos; i++) {
      uint16_t nn;
      if (fim - q < 2) return false;
      std::memcpy(&nn, q, 2);
      q += 2;
      if (fim - q < nn + 17) return false;
      std::string nome(q, nn);
      q += nn;
      Arquivo a;
      a.comprimido = *q++ != 0;
      uint64_t ini, tam;
      std::memcpy(&ini, q, 8);
      std::memcpy(&tam, q + 8, 8);
      q += 16;
      if (ini > n || tam > n - ini) return false;
      a.dados = p + ini;
      a.tamanho = static_cast<size_t>(tam);
      a.tipo = tipoDe(nome);
      arquivos.emplace("/" + nome, a);
    }
    return !arquivos.empty();
  }
  const Arquivo *acha(const std::string &caminho) const {
    auto i = arquivos.find(caminho);
    return i == arquivos.end() ? nullptr : &i->second;
  }
  size_t quantos() const { return arquivos.size(); }

private:
  std::unordered_map<std::string, Arquivo> arquivos;
  static const char *tipoDe(const std::string &nome) {
    static const struct { const char *fim, *tipo; } T[] = {
        {".html", "text/html; charset=utf-8"}, {".js", "text/javascript; charset=utf-8"},
        {".css", "text/css; charset=utf-8"},   {".json", "application/json; charset=utf-8"},
        {".webp", "image/webp"},               {".png", "image/png"},
        {".mp3", "audio/mpeg"},                {".svg", "image/svg+xml"},
        {".woff2", "font/woff2"}};
    for (auto &t : T) {
      size_t k = std::strlen(t.fim);
      if (nome.size() >= k && nome.compare(nome.size() - k, k, t.fim) == 0) return t.tipo;
    }
    return "application/octet-stream";
  }
};

class Servidor {
public:
  ~Servidor() { fecha(); }
  int porta() const { return porta_; }

  // Tenta sempre a mesma porta primeiro: os ajustes salvos pelo jogo ficam presos ao endereço.
  bool abre(const Pacote &p, int primeira, int tentativas) {
    pacote = &p;
    for (int i = 0; i < tentativas; i++) {
      soquete s = ::socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
      if (s == INVALID_SOCKET) return false;
      int um = 1;
#ifdef _WIN32
      setsockopt(s, SOL_SOCKET, SO_EXCLUSIVEADDRUSE, reinterpret_cast<const char *>(&um), sizeof um);
#else
      setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &um, sizeof um);
#endif
      sockaddr_in e{};
      e.sin_family = AF_INET;
      e.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
      e.sin_port = htons(static_cast<uint16_t>(primeira + i));
      if (::bind(s, reinterpret_cast<sockaddr *>(&e), sizeof e) == 0 && ::listen(s, 64) == 0) {
        ouvinte = s;
        porta_ = primeira + i;
        aberto = true;
        laco = std::thread([this] { atende(); });
        return true;
      }
      fechaSoquete(s);
    }
    return false;
  }
  void fecha() {
    if (!aberto.exchange(false)) return;
#ifndef _WIN32
    ::shutdown(ouvinte, SHUT_RDWR);
#endif
    fechaSoquete(ouvinte);
    if (laco.joinable()) laco.join();
  }

private:
  const Pacote *pacote = nullptr;
  std::atomic<bool> aberto{false};
  soquete ouvinte = INVALID_SOCKET;
  std::thread laco;
  int porta_ = 0;

  void atende() {
    while (aberto) {
      soquete c = ::accept(ouvinte, nullptr, nullptr);
      if (c == INVALID_SOCKET) {
        if (!aberto) return;
        std::this_thread::sleep_for(std::chrono::milliseconds(5));
        continue;
      }
      std::thread([this, c] { conversa(c); }).detach();
    }
  }

  static bool manda(soquete c, const char *p, size_t n) {
    while (n > 0) {
      int k = static_cast<int>(::send(c, p, static_cast<int>(n < (1u << 20) ? n : (1u << 20)), SEM_SINAL));
      if (k <= 0) return false;
      p += k;
      n -= static_cast<size_t>(k);
    }
    return true;
  }
  static bool responde(soquete c, const char *estado, const Arquivo *a, bool corpo, bool segue) {
    std::string r = std::string("HTTP/1.1 ") + estado + "\r\n";
    r += std::string("Content-Type: ") + (a ? a->tipo : "text/plain; charset=utf-8") + "\r\n";
    r += "Content-Length: " + std::to_string(a ? a->tamanho : 0) + "\r\n";
    if (a && a->comprimido) r += "Content-Encoding: gzip\r\n";
    r += "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nCross-Origin-Resource-Policy: same-origin\r\n";
    r += segue ? "Connection: keep-alive\r\n\r\n" : "Connection: close\r\n\r\n";
    if (!manda(c, r.data(), r.size())) return false;
    return !a || !corpo || manda(c, a->dados, a->tamanho);
  }
  static int hexa(char k) { return k >= '0' && k <= '9' ? k - '0' : k >= 'a' && k <= 'f' ? k - 'a' + 10 : k >= 'A' && k <= 'F' ? k - 'A' + 10 : -1; }
  static std::string caminhoDe(std::string_view u) {
    size_t f = u.find_first_of("?#");
    if (f != u.npos) u = u.substr(0, f);
    std::string r;
    for (size_t i = 0; i < u.size(); i++) {
      if (u[i] == '%' && i + 2 < u.size() && hexa(u[i + 1]) >= 0 && hexa(u[i + 2]) >= 0) {
        r += static_cast<char>(hexa(u[i + 1]) * 16 + hexa(u[i + 2]));
        i += 2;
      } else r += u[i];
    }
    return r == "/" || r.empty() ? "/index.html" : r;
  }
  static std::string cabecalho(std::string_view t, std::string_view nome) {
    size_t i = 0;
    while (i < t.size()) {
      size_t f = t.find("\r\n", i);
      if (f == t.npos) f = t.size();
      std::string_view l = t.substr(i, f - i);
      if (l.size() > nome.size() && l[nome.size()] == ':') {
        bool igual = true;
        for (size_t k = 0; k < nome.size() && igual; k++) igual = (l[k] | 32) == (nome[k] | 32);
        if (igual) {
          size_t v = nome.size() + 1;
          while (v < l.size() && l[v] == ' ') v++;
          return std::string(l.substr(v));
        }
      }
      i = f + 2;
    }
    return {};
  }

  void conversa(soquete c) {
    int um = 1;
    setsockopt(c, IPPROTO_TCP, TCP_NODELAY, reinterpret_cast<const char *>(&um), sizeof um);
#ifdef _WIN32
    DWORD espera = 30000;
    setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, reinterpret_cast<const char *>(&espera), sizeof espera);
#else
    timeval espera{30, 0};
    setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, &espera, sizeof espera);
#endif
    std::string buf;
    char pedaco[4096];
    while (aberto) {
      size_t fim;
      while ((fim = buf.find("\r\n\r\n")) == buf.npos) {
        if (buf.size() > 32768) { fechaSoquete(c); return; }
        int k = static_cast<int>(::recv(c, pedaco, sizeof pedaco, 0));
        if (k <= 0) { fechaSoquete(c); return; }
        buf.append(pedaco, static_cast<size_t>(k));
      }
      std::string_view req(buf.data(), fim + 2);
      size_t l = req.find("\r\n"), e1 = req.find(' '), e2 = e1 == req.npos ? req.npos : req.find(' ', e1 + 1);
      bool segue = false, ok = e2 != req.npos && e2 < l;
      if (ok) {
        std::string_view metodo = req.substr(0, e1), url = req.substr(e1 + 1, e2 - e1 - 1), resto = req.substr(l + 2);
        std::string casa = cabecalho(resto, "Host");
        segue = cabecalho(resto, "Connection") != "close";
        // só aceita quem chegou pelo endereço local: um site de fora não consegue se passar pelo jogo
        bool local = casa.rfind("127.0.0.1", 0) == 0 || casa.rfind("localhost", 0) == 0;
        const Arquivo *a = local ? pacote->acha(caminhoDe(url)) : nullptr;
        bool le = metodo == "GET", so = metodo == "HEAD";
        if (!local) ok = responde(c, "403 Forbidden", nullptr, false, segue);
        else if (!le && !so) ok = responde(c, "405 Method Not Allowed", nullptr, false, segue);
        else if (!a) ok = responde(c, "404 Not Found", nullptr, false, segue);
        else ok = responde(c, "200 OK", a, le, segue);
      }
      if (!ok || !segue) break;
      buf.erase(0, fim + 4);
    }
    fechaSoquete(c);
  }
};
