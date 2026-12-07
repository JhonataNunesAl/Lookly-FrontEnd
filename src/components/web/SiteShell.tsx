import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import SiteHeader from './SiteHeader';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import { navigationRef } from '../../lib/navegacao';

/**
 * Casca do SITE: cabeçalho fixo no topo e, abaixo, a navegação. No app só devolve
 * os filhos (lá a navegação é a barra de abas). Fica DENTRO do
 * `NavigationContainer`, para o cabeçalho poder navegar e criar links.
 */
export default function SiteShell({ children }: { children: React.ReactNode }): React.ReactElement {
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SiteHeader />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/**
 * Páginas que controlam a própria largura e o próprio rolar (grade da vitrine,
 * página da peça). As demais telas foram desenhadas para a largura de um
 * celular: no site ficam numa coluna centralizada, sem esticar campos e botões.
 */
const PAGINAS_PROPRIAS = new Set(['MainUser', 'Peca']);
const LARGURA_POR_TELA: Record<string, number> = {
  MainBusiness: 960,
  Admin: 1100,
};
const LARGURA_PADRAO = 600;

/** Telas que só fazem sentido com a pessoa logada: sem sessão, vão para o login. */
const EXIGEM_LOGIN = new Set([
  'MainBusiness', 'Carrinho', 'Checkout', 'Pedidos', 'CreateStore', 'BodyProfile', 'EditStore',
  'SellerDocument', 'ExcluirConta', 'AddProduct', 'ImportProducts', 'Vendas', 'HistoricoEstoque', 'Admin',
]);

/** Sem sessão salva, leva ao login e, depois de entrar, volta para onde a pessoa estava. */
function useExigirLogin(ativo: boolean): void {
  useEffect(() => {
    if (!ativo || Platform.OS !== 'web') return;
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (vivo && !data.session && navigationRef.isReady()) navigationRef.navigate('Login', { voltar: true });
    });
    return () => { vivo = false; };
  }, [ativo]);
}

function Coluna({ largura, children }: { largura: number; children: React.ReactNode }): React.ReactElement {
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: colors.background }}>
      <View style={{ flex: 1, width: '100%', maxWidth: largura }}>{children}</View>
    </View>
  );
}

/** `screenLayout` do navegador raiz: coluna centralizada + exigência de login, só no site. */
export function ColunaDaPagina({ route, children }: { route: { name: string }; children: React.ReactNode }): React.ReactElement {
  useExigirLogin(EXIGEM_LOGIN.has(route.name));
  if (Platform.OS !== 'web' || PAGINAS_PROPRIAS.has(route.name)) return <>{children}</>;
  return <Coluna largura={LARGURA_POR_TELA[route.name] ?? LARGURA_PADRAO}>{children}</Coluna>;
}

/**
 * Para as abas do comprador que exigem login (Salvos, Perfil): no site entram
 * numa coluna estreita e mandam para o login quem não tem sessão.
 */
export function comLogin<P extends object>(Tela: React.ComponentType<P>, largura = LARGURA_PADRAO): React.ComponentType<P> {
  function TelaComLogin(props: P): React.ReactElement {
    useExigirLogin(true);
    return (
      <Coluna largura={largura}>
        <Tela {...props} />
      </Coluna>
    );
  }
  return TelaComLogin;
}
