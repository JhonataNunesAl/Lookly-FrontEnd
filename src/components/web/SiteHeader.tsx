import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../Text';
import LinkSite from './LinkSite';
import RolagemHorizontal from '../RolagemHorizontal';
import { colors } from '../../theme/colors';
import { fetchCategories } from '../../lib/categories';
import { irParaAba, navigationRef } from '../../lib/navegacao';
import { useSessaoSite } from '../../lib/sessaoWeb';
import { CategoryResponse } from '../../types/api';

/** Páginas que mostram a faixa de estilos sob o cabeçalho (só a vitrine: a busca tem os próprios filtros). */
const PAGINAS_DE_CATALOGO = new Set(['Feed']);
/** Telas de entrada: cabeçalho enxuto (só a marca), como num checkout. */
const PAGINAS_DE_ENTRADA = new Set(['Login', 'RegisterUser', 'RegisterCompany', 'ConfirmEmail', 'Checkout']);
const ABAS_DA_LOJA: { nome: string; rotulo: string }[] = [
  { nome: 'Dashboard', rotulo: 'Início' },
  { nome: 'Catalogo', rotulo: 'Estoque' },
  { nome: 'Insights', rotulo: 'Insights' },
  { nome: 'Perfil', rotulo: 'Marca' },
];
/** Telas que pertencem ao painel da loja (mostram as abas da loja no cabeçalho). */
const PAGINAS_DA_LOJA = new Set(['Dashboard', 'Catalogo', 'Insights', 'AddProduct', 'ImportProducts', 'Vendas', 'HistoricoEstoque', 'EditStore', 'SellerDocument']);

interface RotaAtual {
  nome?: string;
  params?: Record<string, any>;
  /** A aba "Perfil" existe nos dois painéis; esta bandeira diz de qual é. */
  painelDaLoja: boolean;
}

function lerRota(): RotaAtual {
  if (!navigationRef.isReady()) return { painelDaLoja: false };
  const rota = navigationRef.getCurrentRoute();
  const raiz = navigationRef.getRootState();
  const nomeRaiz = raiz?.routes[raiz.index]?.name;
  return {
    nome: rota?.name,
    params: rota?.params as Record<string, any> | undefined,
    painelDaLoja: nomeRaiz === 'MainBusiness' || PAGINAS_DA_LOJA.has(rota?.name ?? ''),
  };
}

function useRotaAtual(): RotaAtual {
  const [rota, setRota] = useState<RotaAtual>(lerRota);
  useEffect(() => {
    const atualizar = () => setRota(lerRota());
    atualizar();
    // O container pode ainda não estar pronto na primeira montagem.
    const timer = setInterval(() => {
      if (navigationRef.isReady()) {
        atualizar();
        clearInterval(timer);
      }
    }, 100);
    const sair = navigationRef.addListener('state', atualizar);
    return () => {
      clearInterval(timer);
      sair();
    };
  }, []);
  return rota;
}

/** Ícone-botão redondo (48dp) com hover. */
function BotaoIcone({ icone, rotulo, contador, para, aoPressionar }: {
  icone: keyof typeof Ionicons.glyphMap;
  rotulo: string;
  contador?: number;
  para?: { screen: string; params?: Record<string, unknown> };
  aoPressionar?: () => void;
}): React.ReactElement {
  const miolo = ({ hovered }: { hovered: boolean }) => (
    <View className={`w-12 h-12 rounded-full items-center justify-center ${hovered ? 'bg-surface-3' : ''}`}>
      <Ionicons name={icone} size={24} color={colors.ink.DEFAULT} />
      {contador ? (
        <View className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-seal items-center justify-center">
          <Text className="text-white text-[11px] font-sans-bold">{contador > 99 ? '99+' : contador}</Text>
        </View>
      ) : null}
    </View>
  );
  if (para) {
    return <LinkSite para={para} accessibilityLabel={rotulo}>{miolo as any}</LinkSite>;
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoPressionar}>
      {miolo as any}
    </Pressable>
  );
}

function LinkDeTexto({ rotulo, para, ativo }: {
  rotulo: string;
  para: { screen: string; params?: Record<string, unknown> };
  ativo: boolean;
}): React.ReactElement {
  return (
    <LinkSite para={para} className="min-h-12 justify-center">
      {(({ hovered }: { hovered: boolean }) => (
        <Text
          className={`text-base ${ativo ? 'text-ink font-sans-bold' : hovered ? 'text-ink font-sans-medium' : 'text-ink-3 font-sans-medium'}`}
          style={ativo ? { textDecorationLine: 'underline', textUnderlineOffset: 8, textDecorationColor: colors.seal.DEFAULT } as any : undefined}
        >
          {rotulo}
        </Text>
      )) as any}
    </LinkSite>
  );
}

/**
 * Cabeçalho do SITE (no app não existe: lá a navegação é a barra de abas).
 * Marca, busca, e as ações de sempre — salvos, carrinho, conta. Abaixo, nas
 * páginas de catálogo, os estilos; no painel da loja, as abas da loja.
 * Em tela estreita a busca desce para uma segunda linha e os textos viram ícones.
 */
export default function SiteHeader(): React.ReactElement {
  const { width } = useWindowDimensions();
  const largo = width >= 900;
  const margem = largo ? 32 : 16;
  const rota = useRotaAtual();
  const sessao = useSessaoSite();
  const [categorias, setCategorias] = useState<CategoryResponse[]>([]);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    fetchCategories().then(setCategorias).catch(() => {});
  }, []);

  // Quando a busca vem do endereço (?q=), o campo mostra o mesmo termo.
  const termoNaRota = rota.nome === 'Buscar' ? (rota.params?.q as string | undefined) : undefined;
  useEffect(() => {
    if (rota.nome === 'Buscar') setBusca(termoNaRota ?? '');
  }, [rota.nome, termoNaRota]);

  // Atualiza o contador do carrinho ao trocar de página (a pessoa pode ter adicionado algo).
  useEffect(() => {
    if (sessao.logado) sessao.atualizarCarrinho();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rota.nome, sessao.logado]);

  if (rota.nome && PAGINAS_DE_ENTRADA.has(rota.nome)) {
    return (
      <View className="bg-background border-b border-surface-5">
        <View className="w-full self-center flex-row items-center h-16" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
          <LinkSite para={{ screen: 'MainUser' }} accessibilityLabel="Lookly, ir para a vitrine">
            <Text className="text-ink text-2xl font-display-black">Lookly</Text>
          </LinkSite>
        </View>
      </View>
    );
  }

  const noPainelDaLoja = rota.painelDaLoja;
  const categoriaAtiva = rota.nome === 'Feed' ? (rota.params?.categoria as string | undefined) : undefined;
  const mostrarEstilos = !noPainelDaLoja && !!rota.nome && PAGINAS_DE_CATALOGO.has(rota.nome);
  const logado = sessao.logado === true;

  const enviarBusca = () => irParaAba('Buscar', busca.trim() ? { q: busca.trim() } : undefined);

  const campoDeBusca = (
    <View className="flex-1 flex-row items-center h-12 rounded-full border border-ink-5 bg-background px-4" style={{ maxWidth: largo ? 520 : undefined }}>
      <Ionicons name="search-outline" size={20} color={colors.ink[4]} />
      <TextInput
        className="flex-1 ml-2 text-ink text-base font-sans-medium"
        style={{ outlineStyle: 'none', paddingVertical: 0 } as any}
        placeholder="Buscar peças e lojas"
        placeholderTextColor={colors.ink[5]}
        value={busca}
        onChangeText={setBusca}
        onSubmitEditing={enviarBusca}
        returnKeyType="search"
        accessibilityLabel="Buscar peças e lojas"
      />
      {busca ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
          onPress={() => { setBusca(''); if (rota.nome === 'Buscar') irParaAba('Buscar'); }}
          className="w-8 h-8 items-center justify-center"
        >
          <Ionicons name="close" size={18} color={colors.ink[4]} />
        </Pressable>
      ) : null}
    </View>
  );

  const acoes = (
    <View className="flex-row items-center">
      {!noPainelDaLoja && (
        <BotaoIcone icone="heart-outline" rotulo="Salvos" para={{ screen: 'MainUser', params: { screen: 'Salvos' } }} />
      )}
      <BotaoIcone
        icone="bag-outline"
        rotulo={sessao.itensNoCarrinho ? `Carrinho, ${sessao.itensNoCarrinho} ${sessao.itensNoCarrinho === 1 ? 'item' : 'itens'}` : 'Carrinho'}
        contador={sessao.itensNoCarrinho}
        para={{ screen: 'Carrinho' }}
      />
      {logado ? (
        <>
          {sessao.vendedor && !noPainelDaLoja && (
            <BotaoIcone icone="storefront-outline" rotulo="Painel da loja" para={{ screen: 'MainBusiness' }} />
          )}
          <BotaoIcone
            icone="person-outline"
            rotulo="Minha conta"
            para={noPainelDaLoja
              ? { screen: 'MainBusiness', params: { screen: 'Perfil' } }
              : { screen: 'MainUser', params: { screen: 'Perfil' } }}
          />
        </>
      ) : sessao.logado === false ? (
        <View className="ml-2">
          <LinkSite para={{ screen: 'Login' }} className="h-12 px-6 rounded-full border border-ink-5 items-center justify-center">
            {(({ hovered }: { hovered: boolean }) => (
              <Text className={`text-base font-sans-semibold ${hovered ? 'text-seal' : 'text-ink'}`}>Entrar</Text>
            )) as any}
          </LinkSite>
        </View>
      ) : null}
    </View>
  );

  return (
    <View className="bg-background border-b border-surface-5" style={{ zIndex: 5 }}>
      <View className="w-full self-center" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
        {/* Linha principal */}
        <View className="flex-row items-center gap-4" style={{ minHeight: 72 }}>
          <LinkSite para={{ screen: 'MainUser' }} accessibilityLabel="Lookly, ir para a vitrine">
            <Text className="text-ink text-2xl font-display-black">Lookly</Text>
          </LinkSite>

          {largo && !noPainelDaLoja && (
            <View className="flex-row items-center gap-6 ml-4">
              <LinkDeTexto rotulo="Vitrine" para={{ screen: 'MainUser', params: { screen: 'Feed' } }} ativo={rota.nome === 'Feed'} />
              <LinkDeTexto rotulo="Lojas" para={{ screen: 'MainUser', params: { screen: 'Buscar', params: { tipo: 'lojas' } } }} ativo={rota.nome === 'Buscar' && rota.params?.tipo === 'lojas'} />
            </View>
          )}

          {largo && noPainelDaLoja && (
            <View className="flex-row items-center gap-6 ml-4">
              {ABAS_DA_LOJA.map((aba) => (
                <LinkDeTexto
                  key={aba.nome}
                  rotulo={aba.rotulo}
                  para={{ screen: 'MainBusiness', params: { screen: aba.nome } }}
                  ativo={rota.nome === aba.nome}
                />
              ))}
            </View>
          )}

          {largo && !noPainelDaLoja ? <View className="flex-1 items-center">{campoDeBusca}</View> : <View className="flex-1" />}
          {acoes}
        </View>

        {/* Busca em tela estreita */}
        {!largo && !noPainelDaLoja && <View className="flex-row pb-3">{campoDeBusca}</View>}

        {/* Abas da loja em tela estreita */}
        {!largo && noPainelDaLoja && (
          <RolagemHorizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingBottom: 4 }}>
            {ABAS_DA_LOJA.map((aba) => (
              <LinkDeTexto
                key={aba.nome}
                rotulo={aba.rotulo}
                para={{ screen: 'MainBusiness', params: { screen: aba.nome } }}
                ativo={rota.nome === aba.nome}
              />
            ))}
          </RolagemHorizontal>
        )}

        {/* Estilos (categorias reais) */}
        {mostrarEstilos && categorias.length > 0 && (
          <RolagemHorizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 24, paddingBottom: 4 }}>
            <LinkDeTexto rotulo="Todas" para={{ screen: 'MainUser', params: { screen: 'Feed' } }} ativo={rota.nome === 'Feed' && !categoriaAtiva} />
            {categorias.map((c) => (
              <LinkDeTexto
                key={c.id}
                rotulo={c.name}
                para={{ screen: 'MainUser', params: { screen: 'Feed', params: { categoria: c.slug } } }}
                ativo={categoriaAtiva === c.slug}
              />
            ))}
          </RolagemHorizontal>
        )}
      </View>
    </View>
  );
}
