/**
 * Paleta Lookly — preto, vermelho e branco. Fonte única das cores usadas em props JS.
 *
 * NativeWind cobre tudo que aceita `className`. Props como `color` do Ionicons,
 * `placeholderTextColor`, `backgroundColor` do StatusBar e `shadowColor` não
 * aceitam. Importe daqui.
 *
 * Espelha tailwind.config.js — ao mexer em um, mexa no outro.
 *
 * Quatro cores de marca; todo o resto é mistura delas (nenhum matiz novo):
 *   preto  #1D1616   vinho #8E1616   vivo #D84040   branco #EEEEEE
 *
 * Regras de uso (contraste medido):
 * - Texto: preto sobre branco (15,4:1). Texto em vermelho só com `seal` (vinho,
 *   7,9:1 sobre o branco).
 * - `vivo` (#D84040) só em texto grande, ícone ou detalhe gráfico (3,8:1 sobre o
 *   branco, 4,0:1 sobre o preto). Nunca em texto pequeno.
 * - Vinho sobre preto (1,9:1) não se usa.
 * - Foto da peça é o ponto de cor da tela; a interface não compete com ela.
 */

export const colors = {
  /** Fundo da página. */
  background: '#EEEEEE',

  /** Superfícies e filetes: preto misturado no branco (0% · 4% · 8% · 14% · 20%). */
  surface: {
    DEFAULT: '#EEEEEE',
    2: '#E6E5E5',
    3: '#DDDDDD',
    4: '#D1D0D0',
    5: '#C4C3C3',
  },

  /** Vinho: ação principal, estado ativo, preço. */
  seal: {
    DEFAULT: '#8E1616',
    dark: '#611616',
    soft: '#E2D4D4',
  },

  /** Vermelho vivo: só sobre preto ou em detalhe grande (ícone, número grande). */
  signal: {
    DEFAULT: '#D84040',
    soft: '#EACFCF',
  },

  /** Texto: ink → ink-6 = mais escuro → mais claro. */
  ink: {
    DEFAULT: '#1D1616',
    2: '#3C3636',
    3: '#4B4646',
    4: '#5C5757',
    5: '#666262',
    /** Decorativo (bordas, ícone inativo) — não use para texto. */
    6: '#908D8D',
  },

  /**
   * Estados: a paleta não tem verde nem amarelo. Estado é sempre ícone + texto;
   * a cor só reforça (vinho = problema, preto = tudo certo).
   */
  success: '#1D1616',
  danger: '#8E1616',
  warning: '#8E1616',
  info: '#4B4646',

  /** Branco da marca, para texto/ícone sobre preto ou vinho. */
  white: '#EEEEEE',
} as const;
