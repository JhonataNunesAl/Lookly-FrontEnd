import { createNavigationContainerRef } from '@react-navigation/native';

/**
 * Referência única da navegação. Fica fora do `App.tsx` para que o cabeçalho do
 * site (que mora ACIMA das telas e não recebe `navigation` por props) também
 * consiga navegar e saber em que página a pessoa está.
 */
export const navigationRef = createNavigationContainerRef<any>();

/** Abre uma aba do comprador (Feed, Buscar, Salvos, Perfil) a partir de qualquer lugar. */
export function irParaAba(aba: 'Feed' | 'Buscar' | 'Salvos' | 'Perfil', params?: Record<string, unknown>): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('MainUser', { screen: aba, params });
}

/** Abre uma aba do painel da loja (Dashboard, Catalogo, Insights, Perfil). */
export function irParaAbaLoja(aba: 'Dashboard' | 'Catalogo' | 'Insights' | 'Perfil'): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('MainBusiness', { screen: aba });
}

/** Página da peça (site). */
export function abrirPeca(id: string): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('Peca', { id });
}
