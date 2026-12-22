# O Globo de Natal

Um jogo de descoberta dentro de um globo de neve. São dez itens e uma única ordem em que tudo floresce. A cada escolha, algo é construído na cena; quando a escolha vem cedo demais, a cena mostra (e a legenda sugere) o que estava faltando.

Feito com three.js, sem etapa de build e sem servidor. Bibliotecas e fontes estão no próprio repositório.

## Jogar no computador

```bash
python3 -m http.server 8000
```

Abra <http://localhost:8000>. Abrir o `index.html` com dois cliques não funciona, porque os navegadores bloqueiam módulos JavaScript em `file://`.

## Publicar no GitHub Pages

1. Envie esta pasta para um repositório no GitHub.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O jogo fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Dar de presente

Acrescente `?para=Nome` ao endereço e a mensagem final fala com a pessoa.

## Como mexer

| Arquivo | O que tem |
| --- | --- |
| `js/regras.js` | Itens, dependências e textos (**contém a solução**) |
| `js/cenas.js` | Animação de cada item, versão certa e errada, e o final |
| `js/modelos.js` | Gatos, cabana, pinheiros e demais modelos, feitos por código |
| `js/mundo.js` | Globo, mesa, céu, aurora, neve e luzes |
| `js/som.js` | Efeitos e música de fundo, sintetizados na hora |
| `js/main.js` | Câmera, cartas e andamento da partida |

`node testes/regras.test.mjs` percorre as 3.628.800 ordens e confirma que só uma vence (também revela a solução).
