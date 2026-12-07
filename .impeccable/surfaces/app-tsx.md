---
version: 2
slug: "app-tsx"
primary_target: "App.tsx"
related_targets: ["src/components/web/SiteShell.tsx", "tailwind.config.js"]
---

# Lookly: app Android e site

Escopo: app inteiro (comprador e loja) e o site. Modo: **Operate** no app (uso repetido, uma mão) e no painel da loja; a vitrine do site é **Persuade**/**Experience** (a foto das peças lidera).

Usuário e tarefa: jovem brasileiro descobre e compra moda de lojas independentes. No app desliza peças e salva o que gosta; no site navega uma grade, abre a peça e compra. A loja publica e gerencia o catálogo. Restrições: Expo/NativeWind, Material 3 manda na estrutura do app (barra de abas, alvos de 48dp), tokens espelhados em `tailwind.config.js` e `src/theme/colors.ts`, textos em português, sem inventar claims.

Direção escolhida (dono, 2026-11-26): design simples em **preto, branco e vermelho**, para que as peças e roupas chamem atenção e não qualquer outra coisa. Vitrine interativa: ao passar o mouse, a foto se aproxima devagar e mostra as outras fotos da peça. Substitui o catálogo vintage.

## Direction contract

THESIS: a roupa é a cor da página. Preto, branco e um vermelho; sem ornamento, sem moldura, sem sombra. Recusa o minimalismo genérico de loja (cantos retos, cinzas mortos) e o "template de IA": conceito repetido, margens grossas e desiguais, botões quadrados, grade que some em fade.

OWN-WORLD: branco `#EEEEEE`, preto `#1D1616`, vinho `#8E1616` (ação), vivo `#D84040` (só detalhe grande), neutros feitos de preto no branco. Archivo em quatro pesos. Pílulas para botões e chips, raio 12 na foto, filete fino para separar. Reconhecível sem conteúdo: fundo claro, título em negrito, botão vinho em pílula e a faixa preta do rodapé.

STORY: a pessoa vê a roupa primeiro, o preço logo abaixo, e compra sem sair da grade (botão de carrinho em cada peça).

FIRST VIEWPORT (site): cabeçalho com marca, busca e conta; estilos sob ele; título da vitrine e a grade de fotos 3:4. (app): marca e estilos, foto em tela quase cheia, nome e preço, três ações (Passar, Curtir, Salvar).

FORM: `vitrine-monocromatica`. Assinatura de interação: a aproximação lenta e gradual da foto (1 → 1,08 em 4,5 s) e a troca de fotos pela posição do mouse.

FINISH: site verificado no navegador em 1440px e 390px (vitrine, peça, lojas, entrada). Telas internas (perfil, loja, admin, formulários) herdaram os tokens e a varredura de classes, mas **não foram conferidas uma a uma**, e o app nativo não foi aberto no aparelho após a troca.
