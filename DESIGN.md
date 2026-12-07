---
name: Lookly
description: Vitrine de moda em preto, vermelho e branco, pensada para a roupa ser a única coisa que chama atenção. Site com cabeçalho e rodapé, app com barra de abas; a mesma paleta, os mesmos botões e a mesma tipografia nos dois.
colors:
  white: "#EEEEEE"
  black: "#1D1616"
  wine: "#8E1616"
  vivid: "#D84040"
  surface-2: "#E6E5E5"
  surface-3: "#DDDDDD"
  surface-4: "#D1D0D0"
  surface-5: "#C4C3C3"
  wine-dark: "#611616"
  wine-soft: "#E2D4D4"
  vivid-soft: "#EACFCF"
  ink-2: "#3C3636"
  ink-3: "#4B4646"
  ink-4: "#5C5757"
  ink-5: "#666262"
  ink-6: "#908D8D"
typography:
  display:
    fontFamily: "Archivo_600SemiBold"
    fontSize: "44px"
    lineHeight: "48px"
    letterSpacing: "-0.5px"
  display-sm:
    fontFamily: "Archivo_700Bold"
    fontSize: "32px"
    lineHeight: "36px"
    letterSpacing: "-0.3px"
  headline:
    fontFamily: "Archivo_700Bold"
    fontSize: "30px"
  title:
    fontFamily: "Archivo_700Bold"
    fontSize: "20px"
  body:
    fontFamily: "Archivo_400Regular"
    fontSize: "16px"
  label:
    fontFamily: "Archivo_600SemiBold"
    fontSize: "14px"
rounded:
  photo: "12px"
  sheet: "16px"
  control: "9999px"
---

# Design System: Lookly

## 1. Overview

**Ideia central: a roupa é a cor da página.** A interface é preto, branco e um vermelho só; tudo o que tem cor de verdade é a foto da peça. Nada de moldura, selo, textura ou ornamento competindo com a foto.

O mesmo sistema vale no **site** e no **app**, com estruturas diferentes de propósito:

- **Site:** cabeçalho no topo (marca, busca, salvos, carrinho, conta; estilos sob ele na vitrine), conteúdo em grade e rodapé em colunas. **Não tem barra de abas.** A peça tem página própria, com endereço.
- **App (Android):** barra de abas embaixo, uma peça por vez no modo de deslizar, peça aberta numa janela.

Substitui o "Catálogo vintage de loja" (papel creme, serifa, selo de preço, moldura dupla), que foi retirado do código em 2026-12.

## 2. Colors

Quatro cores de marca; todo o resto é **preto misturado no branco** (sem matiz novo).

| Papel | Valor | Uso |
|---|---|---|
| Branco `white`/`background` | `#EEEEEE` | fundo da página, texto sobre preto ou vinho |
| Preto `ink` | `#1D1616` | texto, ícones, rodapé do site, botão ao passar o mouse |
| Vinho `seal` | `#8E1616` | ação principal, estado ativo, sublinhado da página atual, foco do teclado |
| Vivo `signal` | `#D84040` | só ícone ou número grande, sobre preto |

Contraste medido: preto/branco 15,4:1; vinho/branco 7,9:1; vivo/preto 4,0:1 (só grande); vivo/branco 3,8:1 (só grande); vinho/preto 1,9:1 (**não usar**). Texto secundário usa `ink-3` a `ink-5` (≥ 5:1); `ink-6` é decorativo.

Regras:
- Vinho é a única cor de ação. Vivo nunca em texto pequeno.
- Estados (sucesso, aviso, erro) **não têm verde nem amarelo**: sempre ícone + texto; vinho = problema, preto = tudo certo.
- Profundidade por filete (`surface-5`), nunca por sombra.
- Sem degradê, sem texto em degradê, sem borda lateral colorida.

## 3. Typography

**Archivo**, uma família só, quatro pesos (400, 500, 600, 700). No React Native cada peso é uma família: use `font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold`. Os nomes antigos (`font-display*`, `font-mono*`) continuam existindo como apelidos de pesos da mesma família, para as telas antigas não quebrarem; não crie usos novos.

Títulos em 600/700, corpo em 400 a 500, rótulos em 600. Preço em 700. Texto corrido até 65 caracteres por linha.

## 4. Elevation and shape

- Foto da peça: raio 12, sem moldura. Painéis e sheets: raio 16 em cima.
- **Botões, chips e campos de busca são pílulas** (`rounded-full`); campos de formulário têm raio 12 e filete.
- Sem sombra. Separação por espaço e filete de 1px.

## 5. Components

- **Button** (`Button.tsx`): pílula de 48dp. `primary` vinho (preto ao passar o mouse), `secondary` filete, `danger` filete e texto vinho, `icon` círculo com filete.
- **Campo** (`Campo.tsx`): rótulo + caixa com filete; foco ou erro deixam o filete vinho.
- **Vitrine do site** (`components/web/VitrineCard.tsx`): foto 3:4; nome e preço embaixo; botão de carrinho redondo sempre visível (adicionar, "já está", esgotado).
- **Cabeçalho e rodapé do site** (`components/web/SiteHeader.tsx`, `SiteFooter.tsx`): rodapé preto, só com links para páginas que existem.
- **Barra de abas do app** (`CatalogTabBar.tsx`): branca, filete no topo, uma tarja vinho que desliza até a aba tocada.

## 6. Motion

Um momento autoral: **a foto se aproxima devagar**. Escala 1 → 1,08 em 4,5 s, com 0,15 s de espera e curva `cubic-bezier(.33,.1,.25,1)` (começa suave); ao sair do cartão volta em 0,9 s. Com mouse, a posição na largura do cartão escolhe a foto (troca de 0,35 s) e pontos mostram qual. O teclado (Tab) dispara o mesmo efeito. No toque não há efeito. "Reduzir movimento" desliga a aproximação. Fora isso: sem entrada animada, sem grade que some em fade.

## 7. Do's and Don'ts

**Faça**
- Deixe a foto ser a única coisa colorida.
- Compre direto da grade, do feed e da página da peça.
- Use `Button` e `Campo` em vez de montar controles.
- Verifique o contraste de qualquer cor nova de texto.

**Não faça**
- Serifa, mono, selo de preço, moldura dupla, filete pontilhado, carimbo inclinado: eram do estilo antigo.
- Botão quadrado, caixa de borda grossa, sombra.
- Mais de um vermelho ou um terceiro acento.
- Barra de abas no site, ou cabeçalho no app.
