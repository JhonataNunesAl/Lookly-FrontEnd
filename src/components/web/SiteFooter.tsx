import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Text from '../Text';
import LinkSite from './LinkSite';

type Destino = { screen: string; params?: Record<string, unknown> };

const COLUNAS: { titulo: string; links: { rotulo: string; para: Destino }[] }[] = [
  {
    titulo: 'Comprar',
    links: [
      { rotulo: 'Vitrine', para: { screen: 'MainUser', params: { screen: 'Feed' } } },
      { rotulo: 'Lojas', para: { screen: 'MainUser', params: { screen: 'Buscar', params: { tipo: 'lojas' } } } },
      { rotulo: 'Salvos', para: { screen: 'MainUser', params: { screen: 'Salvos' } } },
      { rotulo: 'Carrinho', para: { screen: 'Carrinho' } },
    ],
  },
  {
    titulo: 'Sua conta',
    links: [
      { rotulo: 'Entrar', para: { screen: 'Login' } },
      { rotulo: 'Criar conta', para: { screen: 'RegisterUser' } },
      { rotulo: 'Meus pedidos', para: { screen: 'Pedidos' } },
      { rotulo: 'Medidas e tamanhos', para: { screen: 'BodyProfile' } },
    ],
  },
  {
    titulo: 'Para lojas',
    links: [
      { rotulo: 'Vender no Lookly', para: { screen: 'RegisterCompany' } },
      { rotulo: 'Painel da loja', para: { screen: 'MainBusiness' } },
    ],
  },
];

/**
 * Rodapé do SITE. Só leva a páginas que existem. Faltam termos de uso,
 * privacidade, atendimento e dados da empresa: entram aqui quando a equipe
 * definir o conteúdo (ver PENDENCIAS_EQUIPE.md, item P15).
 */
export default function SiteFooter(): React.ReactElement {
  const { width } = useWindowDimensions();
  const largo = width >= 900;
  const margem = largo ? 32 : 16;

  return (
    <View className="bg-ink mt-16">
      <View className="w-full self-center py-12" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
        <View className={largo ? 'flex-row' : ''} style={{ gap: largo ? 64 : 32 }}>
          <View style={{ flex: largo ? 1.4 : undefined, maxWidth: 360 }}>
            <Text className="text-white text-2xl font-display-black">Lookly</Text>
            <Text className="text-white/80 text-base mt-3 leading-6">
              Moda de lojas independentes, reunida em uma vitrine só.
            </Text>
          </View>

          <View className={largo ? 'flex-row flex-1' : 'flex-row flex-wrap'} style={{ gap: largo ? 48 : 32 }}>
            {COLUNAS.map((coluna) => (
              <View key={coluna.titulo} style={{ minWidth: largo ? 140 : 140, flexShrink: 0 }}>
                <Text className="text-white text-base font-sans-bold mb-2" accessibilityRole="header">{coluna.titulo}</Text>
                {coluna.links.map((l) => (
                  <LinkSite key={l.rotulo} para={l.para} className="min-h-10 justify-center">
                    {(({ hovered }: { hovered: boolean }) => (
                      <Text
                        className="text-white text-base"
                        style={{ opacity: hovered ? 1 : 0.8, textDecorationLine: hovered ? 'underline' : 'none' }}
                      >
                        {l.rotulo}
                      </Text>
                    )) as any}
                  </LinkSite>
                ))}
              </View>
            ))}
          </View>
        </View>

        <View className="mt-10 pt-6 border-t border-white/20">
          <Text className="text-white/80 text-sm">© {new Date().getFullYear()} Lookly</Text>
        </View>
      </View>
    </View>
  );
}
