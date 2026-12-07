import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../Text';
import Button from '../Button';
import Toast from '../Toast';
import FiltroSheet from '../FiltroSheet';
import LinkSite from './LinkSite';
import SiteFooter from './SiteFooter';
import VitrineCard from './VitrineCard';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import { fetchCart, addToCart, mensagemDeErroCarrinho } from '../../lib/commerce';
import { searchLooks, searchSellers } from '../../lib/sellers';
import { fetchCategories } from '../../lib/categories';
import { avisarCarrinhoMudou } from '../../lib/sessaoWeb';
import { navigationRef } from '../../lib/navegacao';
import {
  FILTROS_VAZIOS, FiltrosBusca, contarFiltros, descreverFiltros, removerFiltro,
} from '../../lib/filtros';
import { CategoryResponse, LookResponse, SellerResponse } from '../../types/api';

interface VitrinePaginaProps {
  /** Termo da busca (vem do endereço `?q=`). */
  q?: string;
  /** Slug do estilo (vem do endereço `?categoria=`). */
  categoria?: string;
  /** Peças (padrão) ou lojas. */
  tipo?: 'pecas' | 'lojas';
  /** Mostra as abas Peças/Lojas (páginas de busca). */
  comAbas?: boolean;
}

/** Quantas colunas cabem: 2 no celular, até 5 no monitor largo. */
function colunasPara(largura: number): number {
  if (largura < 560) return 2;
  if (largura < 900) return 3;
  if (largura < 1280) return 4;
  return 5;
}

function titulo(q: string | undefined, estilo: string | undefined, tipo: 'pecas' | 'lojas'): string {
  if (tipo === 'lojas') return q ? `Lojas para “${q}”` : 'Lojas';
  if (q) return `Resultados para “${q}”`;
  if (estilo) return estilo;
  return 'Vitrine';
}

/**
 * Página de catálogo do SITE: título, filtros e a grade de peças (ou de lojas),
 * com "Ver mais" no fim (e não rolagem infinita: assim o rodapé continua ao
 * alcance). Compra direto da grade, sem abrir a peça.
 */
export default function VitrinePagina({ q, categoria, tipo = 'pecas', comAbas = false }: VitrinePaginaProps): React.ReactElement {
  const janela = useWindowDimensions().width;
  // Largura REAL da página (sem a barra de rolagem do navegador, que a janela inclui):
  // com a da janela a quinta coluna estourava 15px e caía para a linha de baixo.
  const [medida, setMedida] = useState(0);
  const width = medida || janela;
  const margem = width >= 900 ? 32 : 16;
  const colunas = colunasPara(width);
  const area = Math.min(width, 1440) - margem * 2;
  const intervalo = width >= 900 ? 24 : 12;
  const larguraCard = Math.floor((area - intervalo * (colunas - 1)) / colunas);

  const [pecas, setPecas] = useState<LookResponse[]>([]);
  const [lojas, setLojas] = useState<SellerResponse[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'erro'>('carregando');
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [demorando, setDemorando] = useState(false);
  const [filtros, setFiltros] = useState<FiltrosBusca>(FILTROS_VAZIOS);
  const [filtroAberto, setFiltroAberto] = useState(false);
  const [categorias, setCategorias] = useState<CategoryResponse[]>([]);
  const [noCarrinho, setNoCarrinho] = useState<Set<string>>(new Set());
  const [adicionando, setAdicionando] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const [avisoVisivel, setAvisoVisivel] = useState(false);
  const geracao = useRef(0);
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrarAviso = useCallback((texto: string) => {
    setAviso(texto);
    setAvisoVisivel(true);
    if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current);
    temporizadorAviso.current = setTimeout(() => setAvisoVisivel(false), 2600);
  }, []);

  useEffect(() => () => { if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current); }, []);
  useEffect(() => { fetchCategories().then(setCategorias).catch(() => {}); }, []);

  // Primeira página (e de novo quando a busca, o estilo ou os filtros mudam).
  const carregar = useCallback(async () => {
    const minha = ++geracao.current;
    setEstado('carregando');
    setPecas([]);
    setLojas([]);
    setCursor(null);
    try {
      if (tipo === 'lojas') {
        const res = await searchSellers(q, null);
        if (minha !== geracao.current) return;
        setLojas(res.items);
        setCursor(res.next_cursor);
      } else {
        const res = await searchLooks(q, categoria, null, filtros);
        if (minha !== geracao.current) return;
        setPecas(res.items);
        setCursor(res.next_cursor);
      }
      setEstado('ok');
    } catch {
      if (minha !== geracao.current) return;
      setEstado('erro');
    }
  }, [q, categoria, tipo, filtros]);

  useEffect(() => { carregar(); }, [carregar]);

  // O servidor gratuito pode levar quase um minuto para acordar: avisa em vez de parecer travado.
  useEffect(() => {
    if (estado !== 'carregando') { setDemorando(false); return undefined; }
    const t = setTimeout(() => setDemorando(true), 7000);
    return () => clearTimeout(t);
  }, [estado]);

  const verMais = useCallback(async () => {
    if (!cursor || carregandoMais) return;
    const minha = geracao.current;
    setCarregandoMais(true);
    try {
      if (tipo === 'lojas') {
        const res = await searchSellers(q, cursor);
        if (minha !== geracao.current) return;
        setLojas((atual) => [...atual, ...res.items]);
        setCursor(res.next_cursor);
      } else {
        const res = await searchLooks(q, categoria, cursor, filtros);
        if (minha !== geracao.current) return;
        setPecas((atual) => [...atual, ...res.items]);
        setCursor(res.next_cursor);
      }
    } catch {
      mostrarAviso('Não foi possível carregar mais. Tente de novo.');
    } finally {
      setCarregandoMais(false);
    }
  }, [cursor, carregandoMais, tipo, q, categoria, filtros, mostrarAviso]);

  // Quais peças já estão no carrinho (o botão da grade vira "✓").
  useFocusEffect(useCallback(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { if (vivo) setNoCarrinho(new Set()); return; }
      fetchCart()
        .then((itens) => { if (vivo) setNoCarrinho(new Set(itens.map((i) => i.lookId))); })
        .catch(() => {});
    });
    return () => { vivo = false; };
  }, []));

  const adicionar = useCallback(async (look: LookResponse) => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      mostrarAviso('Entre na sua conta para comprar.');
      navigationRef.navigate('Login');
      return;
    }
    setAdicionando(look.id);
    try {
      await addToCart({
        lookId: look.id,
        name: look.name,
        photo: look.photos[0] ?? '',
        unitPrice: Number(look.price ?? 0),
        quantity: 1,
      });
      setNoCarrinho((atual) => new Set(atual).add(look.id));
      avisarCarrinhoMudou();
      mostrarAviso('Adicionada ao carrinho');
    } catch (e) {
      mostrarAviso(mensagemDeErroCarrinho(e));
    } finally {
      setAdicionando(null);
    }
  }, [mostrarAviso]);

  const nomeDoEstilo = categorias.find((c) => c.slug === categoria)?.name;
  const nFiltros = contarFiltros(filtros);
  const etiquetas = descreverFiltros(filtros);
  const vazio = estado === 'ok' && (tipo === 'lojas' ? lojas.length === 0 : pecas.length === 0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator>
        <View style={{ flex: 1 }} onLayout={(e) => setMedida(e.nativeEvent.layout.width)}>
          <View className="w-full self-center" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
            {/* Título e filtros */}
            <View className="flex-row items-end justify-between pt-8 pb-4 gap-4 flex-wrap">
              <View className="flex-shrink">
                <Text className="text-ink text-3xl font-display-bold" accessibilityRole="header" {...({ 'aria-level': 1 } as any)}>
                  {titulo(q, nomeDoEstilo, tipo)}
                </Text>
                {estado === 'ok' && !vazio && tipo === 'pecas' && (
                  <Text className="text-ink-4 text-base mt-1">
                    {pecas.length} {pecas.length === 1 ? 'peça' : 'peças'}{cursor ? ' (há mais)' : ''}
                  </Text>
                )}
              </View>

              {tipo === 'pecas' && (
                <View className="w-44">
                  <Button
                    variant="secondary"
                    icon="options-outline"
                    label={nFiltros > 0 ? `Filtrar (${nFiltros})` : 'Filtrar'}
                    onPress={() => setFiltroAberto(true)}
                  />
                </View>
              )}
            </View>

            {comAbas && (
              <View className="flex-row gap-2 pb-4">
                {([
                  { id: 'pecas', rotulo: 'Peças' },
                  { id: 'lojas', rotulo: 'Lojas' },
                ] as const).map((aba) => (
                  <LinkSite
                    key={aba.id}
                    para={{ screen: 'MainUser', params: { screen: 'Buscar', params: { q, tipo: aba.id } } }}
                    className={`h-10 px-5 rounded-full border items-center justify-center ${tipo === aba.id ? 'bg-ink border-ink' : 'bg-background border-ink-5'}`}
                  >
                    <Text className={`text-sm font-sans-semibold ${tipo === aba.id ? 'text-white' : 'text-ink'}`}>{aba.rotulo}</Text>
                  </LinkSite>
                ))}
              </View>
            )}

            {etiquetas.length > 0 && (
              <View className="flex-row flex-wrap items-center gap-2 pb-4">
                {etiquetas.map((e) => (
                  <Pressable
                    key={e.chave}
                    onPress={() => setFiltros((f) => removerFiltro(f, e.chave))}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover filtro ${e.rotulo}`}
                    className="h-10 pl-4 pr-3 rounded-full bg-surface-3 flex-row items-center gap-1"
                  >
                    <Text className="text-ink text-sm font-sans-semibold">{e.rotulo}</Text>
                    <Ionicons name="close" size={16} color={colors.ink.DEFAULT} />
                  </Pressable>
                ))}
                <Pressable onPress={() => setFiltros(FILTROS_VAZIOS)} accessibilityRole="button" className="h-10 px-2 justify-center">
                  <Text className="text-ink-3 text-sm font-sans-semibold underline">Limpar tudo</Text>
                </Pressable>
              </View>
            )}

            {/* Carregando: lugares reservados, sem animação */}
            {estado === 'carregando' && (
              <View>
                <View className="flex-row flex-wrap" style={{ columnGap: intervalo, rowGap: 32 }}>
                  {Array.from({ length: colunas * 2 }).map((_, i) => (
                    <View key={i} style={{ width: larguraCard }}>
                      <View className="rounded-lg bg-surface-3" style={{ aspectRatio: 3 / 4 }} />
                      <View className="h-4 w-3/4 rounded-full bg-surface-3 mt-3" />
                      <View className="h-4 w-1/3 rounded-full bg-surface-3 mt-2" />
                    </View>
                  ))}
                </View>
                {demorando && (
                  <Text className="text-ink-4 text-base mt-6 text-center">
                    O servidor está acordando e pode levar até um minuto na primeira visita. Já vai aparecer.
                  </Text>
                )}
              </View>
            )}

            {estado === 'erro' && (
              <View className="items-center py-16" style={{ gap: 12 }}>
                <Ionicons name="cloud-offline-outline" size={40} color={colors.ink[4]} />
                <Text className="text-ink text-xl font-display-bold text-center">Não foi possível carregar</Text>
                <Text className="text-ink-4 text-base text-center">Verifique a conexão e tente de novo.</Text>
                <View className="w-56 mt-2"><Button variant="primary" icon="refresh" label="Tentar de novo" onPress={carregar} /></View>
              </View>
            )}

            {vazio && (
              <View className="items-center py-16" style={{ gap: 12 }}>
                <Ionicons name="shirt-outline" size={40} color={colors.ink[4]} />
                <Text className="text-ink text-xl font-display-bold text-center">
                  {tipo === 'lojas' ? 'Nenhuma loja encontrada' : 'Nenhuma peça encontrada'}
                </Text>
                <Text className="text-ink-4 text-base text-center">
                  {nFiltros > 0 ? 'Tente tirar algum filtro.' : q ? 'Tente outro termo.' : 'Volte mais tarde: as lojas publicam novidades todo dia.'}
                </Text>
                {nFiltros > 0 && (
                  <View className="w-56 mt-2"><Button variant="secondary" label="Limpar filtros" onPress={() => setFiltros(FILTROS_VAZIOS)} /></View>
                )}
              </View>
            )}

            {/* Grade de peças */}
            {estado === 'ok' && tipo === 'pecas' && pecas.length > 0 && (
              <View className="flex-row flex-wrap" style={{ columnGap: intervalo, rowGap: 32 }}>
                {pecas.map((look) => (
                  <View key={look.id} style={{ width: larguraCard }}>
                    <VitrineCard
                      look={look}
                      noCarrinho={noCarrinho.has(look.id)}
                      adicionando={adicionando === look.id}
                      onAdicionar={adicionar}
                    />
                  </View>
                ))}
              </View>
            )}

            {/* Lojas */}
            {estado === 'ok' && tipo === 'lojas' && lojas.length > 0 && (
              <View className="flex-row flex-wrap" style={{ columnGap: intervalo, rowGap: intervalo }}>
                {lojas.map((loja) => (
                  <View key={loja.id} style={{ width: Math.floor((area - intervalo * (Math.min(colunas, 3) - 1)) / Math.min(colunas, 3)) }}>
                    <LinkSite
                      para={{ screen: 'StoreDetail', params: { sellerId: loja.id } }}
                      className="rounded-lg border border-surface-5 p-4 flex-row gap-4"
                      style={{ flex: 1 }}
                    >
                      <View className="w-16 h-16 rounded-full bg-surface-3 overflow-hidden items-center justify-center">
                        {loja.store_logo_url ? (
                          <Image source={{ uri: loja.store_logo_url }} style={{ width: 64, height: 64 }} resizeMode="cover" />
                        ) : (
                          <Ionicons name="storefront-outline" size={28} color={colors.ink[4]} />
                        )}
                      </View>
                      <View className="flex-1">
                        <Text className="text-ink text-lg font-sans-bold" numberOfLines={1}>{loja.store_name}</Text>
                        {loja.description ? (
                          <Text className="text-ink-3 text-base mt-1" numberOfLines={2}>{loja.description}</Text>
                        ) : null}
                        <Text className="text-ink text-sm font-sans-semibold underline mt-2">Ver a loja</Text>
                      </View>
                    </LinkSite>
                  </View>
                ))}
              </View>
            )}

            {estado === 'ok' && cursor && (
              <View className="items-center pt-12">
                <View className="w-64">
                  <Button
                    variant="secondary"
                    label={tipo === 'lojas' ? 'Ver mais lojas' : 'Ver mais peças'}
                    loading={carregandoMais}
                    onPress={verMais}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
        <SiteFooter />
      </ScrollView>

      <Toast message={aviso} visible={avisoVisivel} />

      <FiltroSheet
        visible={filtroAberto}
        filtros={filtros}
        onApply={(f) => { setFiltros(f); setFiltroAberto(false); }}
        onClose={() => setFiltroAberto(false)}
      />
    </View>
  );
}
