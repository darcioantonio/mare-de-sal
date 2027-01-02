# Maré de Sal

![Três soldados correm pela praça enquanto a maré rosa cobre a cidade](site/img/convite.jpg)

Battle royale em primeira pessoa numa ilha de salinas. Quarenta caem na ilha, a maré tóxica fecha, fica um. Você joga contra 39 inimigos do computador.

No modo história são quatro missões, cada uma com mapa próprio: O dono do morro, Mata fechada, Centro e O porto.

- **Windows:** [baixar o MareDeSal.exe](https://github.com/darcioantonio/mare-de-sal/releases/latest/download/MareDeSal.exe)
- **Página do jogo:** [mare-de-sal.vercel.app](https://mare-de-sal.vercel.app)
- **Navegador:** [jogar sem baixar nada](https://mare-de-sal.vercel.app/jogar/)

## O que tem

- Avião, queda livre, paraquedas e gás fechando em seis avanços
- Dez armas, coletes, kits, granadas e caixa de suprimento
- Jipe, gaiola, caminhonete com metralhadora e helicóptero com metralhadora e mísseis
- Dez lugares para cair e mais de setenta construções para entrar
- Teclado e mouse, controle ou celular

## O que há em cada pasta

| Pasta | O que é |
|---|---|
| `jogo/` | O jogo inteiro: HTML, JavaScript e WebGL 2, sem bibliotecas e sem etapa de montagem |
| `pc/` | O programa de Windows, em C++: abre o jogo numa janela própria, em tela cheia |
| `site/` | A página de download |
| `arte/` | O ícone |

## Rodar no seu computador

O jogo precisa de um servidor local, porque usa módulos de JavaScript:

```
cd jogo
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

## Compilar o .exe

No Windows, com o Visual Studio (C++) e o Python 3:

```
pc\compila.bat
```

No Linux ou no Mac, com o Zig:

```
pip install ziglang
pc/compila.sh
```

A cada mudança, o GitHub compila o programa, abre o jogo num Windows e guarda as fotos da tela em **Actions**.

## Créditos

As armas, os personagens, as texturas e os sons vêm de trabalhos com licença livre. A lista completa, com os autores e os links, está em [LICENCAS.md](LICENCAS.md).
