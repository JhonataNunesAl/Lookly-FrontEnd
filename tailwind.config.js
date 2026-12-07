/** @type {import('tailwindcss').Config} */
module.exports = {
  // Tell Tailwind which files to scan for class names
  content: ['./App.{ts,tsx}', './src/**/*.{ts,tsx}'],

  // NativeWind v4 preset — required
  presets: [require('nativewind/preset')],

  theme: {
    extend: {
      colors: {
        // ── Lookly: preto, vermelho e branco ────────────────────────────────
        // Quatro cores de marca (preto #1D1616, vinho #8E1616, vivo #D84040,
        // branco #EEEEEE); o resto é preto misturado no branco, sem matiz novo.
        // O vinho (`seal`) é ação principal, estado ativo e preço. O vivo
        // (`signal`, 3,8:1 sobre o branco) só em ícone ou texto grande. A foto
        // da peça é o ponto de cor; a interface fica quieta.
        //
        // Espelhada em src/theme/colors.ts para as props que não aceitam
        // className (Ionicons, ActivityIndicator, StatusBar...).
        // Ao mexer aqui, mexa lá também.

        // `white` é o branco da marca: texto/ícone sobre preto ou vinho.
        white: '#EEEEEE',

        // Fundo da página
        background: '#EEEEEE',

        // Superfícies e filetes — 0%, 4%, 8%, 14% e 20% de preto no branco
        surface: {
          DEFAULT: '#EEEEEE',
          2: '#E6E5E5',
          3: '#DDDDDD',
          4: '#D1D0D0',
          5: '#C4C3C3',
        },

        // Vinho. 7,9:1 sobre o branco.
        seal: {
          DEFAULT: '#8E1616',
          dark: '#611616',
          soft: '#E2D4D4',
        },

        // Vermelho vivo: só ícone ou texto grande.
        signal: {
          DEFAULT: '#D84040',
          soft: '#EACFCF',
        },

        // Texto. ink → ink-6 = mais escuro → mais claro.
        // Contraste sobre #EEEEEE: ink 15,4:1, ink-4 6,1:1, ink-5 5,2:1.
        // ink-6 é decorativo (bordas, ícone inativo), não use para texto.
        ink: {
          DEFAULT: '#1D1616',
          2: '#3C3636',
          3: '#4B4646',
          4: '#5C5757',
          5: '#666262',
          6: '#908D8D',
        },

        // Estados: sem verde nem amarelo na paleta. Sempre ícone + rótulo.
        success: '#1D1616',
        danger: '#8E1616',
        warning: '#8E1616',
        info: '#4B4646',
      },

      borderRadius: {
        // Cantos suaves, de peça de vitrine: foto 12, folha 16. Botões e chips
        // usam `rounded-full`. Sobrescreve a escala padrão para que a nova
        // linguagem valha em toda tela de uma vez.
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        card: '12px',
        hero: '16px',
      },

      fontFamily: {
        // ── Tipografia ──────────────────────────────────────────────────────
        // Uma família só, Archivo, em quatro pesos. RN não tem `font-weight`
        // real em fonte customizada: cada peso é uma família própria, por isso
        // `font-bold` do Tailwind NÃO seleciona o arquivo certo — use sempre
        // estas classes. Os nomes `display*` e `mono*` ficam como apelidos de
        // pesos da mesma família, para as telas antigas não quebrarem.
        sans: ['Archivo_400Regular'],
        'sans-medium': ['Archivo_500Medium'],
        'sans-semibold': ['Archivo_600SemiBold'],
        'sans-bold': ['Archivo_700Bold'],
        'sans-black': ['Archivo_700Bold'],
        display: ['Archivo_600SemiBold'],
        'display-bold': ['Archivo_700Bold'],
        'display-black': ['Archivo_700Bold'],
        'display-italic': ['Archivo_400Regular_Italic'],
        mono: ['Archivo_500Medium'],
        'mono-bold': ['Archivo_700Bold'],
      },

      fontSize: {
        '2xs': '11px',
        // Preço em destaque na página da peça.
        display: ['44px', { lineHeight: '48px', letterSpacing: -0.5 }],
        'display-sm': ['32px', { lineHeight: '36px', letterSpacing: -0.3 }],
      },
    },
  },

  plugins: [],
};
