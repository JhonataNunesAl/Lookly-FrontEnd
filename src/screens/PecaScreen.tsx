import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../components/Text';
import Button from '../components/Button';
import Toast from '../components/Toast';
import PecaFoto from '../components/PecaFoto';
import DenunciarSheet from '../components/DenunciarSheet';
import LinkSite from '../components/web/LinkSite';
import SiteFooter from '../components/web/SiteFooter';
import { colors } from '../theme/colors';
import { supabase } from '../lib/supabase';
import { addToCart, fetchCart, mensagemDeErroCarrinho } from '../lib/commerce';
import { saveLook } from '../lib/feed';
import { fetchCategories } from '../lib/categories';
import { fetchSellerPublic } from '../lib/sellers';
import { fetchLook, fotosDaPeca, unidadesDisponiveis } from '../lib/vitrine';
import { avisarCarrinhoMudou } from '../lib/sessaoWeb';
import { navigationRef } from '../lib/navegacao';
import { abrirLinkExterno, linkSeguro } from '../lib/linkExterno';
import { formatarMoeda } from '../utils/format';
import { ordenarTamanhos } from '../utils/tamanhos';
import { LookResponse, SellerResponse } from '../types/api';

/** Mesma aproximação lenta da vitrine (ver VitrineCard). */
const CURVA = 'cubic-bezier(.33,.1,.25,1)';

function prefereMenosMovimento(): boolean {
  if (Platform.OS !== 'web') return false;
  try {
    return !!(globalThis as any).matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Foto grande com aproximação lenta ao passar o mouse. */
function FotoGrande({ uri }: { uri?: string }): React.ReactElement {
  const caixa = useRef<View>(null);
  const [ativo, setAtivo] = useState(false);
  const reduzir = useRef(prefereMenosMovimento()).current;

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const el = caixa.current as any;
    if (!el?.addEventListener) return undefined;
    const entrar = (e: any) => { if (e.pointerType === 'mouse') setAtivo(true); };
    const sair = () => setAtivo(false);
    el.addEventListener('pointerenter', entrar);
    el.addEventListener('pointerleave', sair);
    return () => {
      el.removeEventListener('pointerenter', entrar);
      el.removeEventListener('pointerleave', sair);
    };
  }, []);

  const zoom = ativo && !reduzir;
  const camada: any = {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    transform: [{ scale: zoom ? 1.08 : 1 }],
    transformOrigin: '50% 42%',
    transitionProperty: 'transform',
    transitionDuration: zoom ? '4500ms' : '900ms',
    transitionDelay: zoom ? '150ms' : '0ms',
    transitionTimingFunction: CURVA,
  };

  return (
    <View ref={caixa} className="w-full rounded-lg overflow-hidden bg-surface-3" style={{ aspectRatio: 3 / 4 }}>
      <View style={camada}>
        <PecaFoto uri={uri} className="flex-1" />
      </View>
    </View>
  );
}

/**
 * Página da peça (site): galeria, preço, estoque, tamanhos, compra e a loja.
 * No app a peça abre numa janela (ProductDetailSheet) e esta tela não é usada.
 * O tamanho ainda NÃO é escolhido aqui: o carrinho e o pedido não guardam
 * tamanho (ver PENDENCIAS_EQUIPE.md, P06), então só informamos os disponíveis.
 */
export default function PecaScreen({ route }: { route: { params?: { id?: string } } }): React.ReactElement {
  const id = route.params?.id;
  const { width, height } = useWindowDimensions();
  const largo = width >= 900;
  const margem = largo ? 32 : 16;
  // A foto grande cabe na altura da janela (a pessoa vê a peça inteira sem rolar).
  const larguraFoto = largo ? Math.max(360, Math.min(640, Math.round((height - 200) * 3 / 4))) : undefined;

  const [look, setLook] = useState<LookResponse | null>(null);
  const [loja, setLoja] = useState<SellerResponse | null>(null);
  const [estilo, setEstilo] = useState<string | null>(null);
  const [erro, setErro] = useState<'nao-achou' | 'rede' | null>(null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [noCarrinho, setNoCarrinho] = useState(false);
  const [adicionando, setAdicionando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [denunciando, setDenunciando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [avisoVisivel, setAvisoVisivel] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrarAviso = useCallback((texto: string) => {
    setAviso(texto);
    setAvisoVisivel(true);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAvisoVisivel(false), 2600);
  }, []);
  useEffect(() => () => { if (temporizador.current) clearTimeout(temporizador.current); }, []);

  const carregar = useCallback(async () => {
    if (!id) { setErro('nao-achou'); return; }
    setErro(null);
    setLook(null);
    setFotoAtual(0);
    try {
      const peca = await fetchLook(id);
      setLook(peca);
      if (Platform.OS === 'web') (globalThis as any).document.title = `${peca.name} | Lookly`;
      fetchSellerPublic(peca.seller_id).then(setLoja).catch(() => setLoja(null));
      fetchCategories()
        .then((cats) => setEstilo(cats.find((c) => c.id === peca.category_id)?.name ?? null))
        .catch(() => {});
    } catch (e: any) {
      setErro(e?.response?.status === 404 || e?.response?.status === 403 ? 'nao-achou' : 'rede');
    }
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);

  useFocusEffect(useCallback(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) return;
      fetchCart()
        .then((itens) => { if (vivo && id) setNoCarrinho(itens.some((i) => i.lookId === id)); })
        .catch(() => {});
    });
    return () => { vivo = false; };
  }, [id]));

  const exigirLogin = async (): Promise<boolean> => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return true;
    mostrarAviso('Entre na sua conta para continuar.');
    navigationRef.navigate('Login');
    return false;
  };

  const adicionar = async () => {
    if (!look || adicionando || !(await exigirLogin())) return;
    setAdicionando(true);
    try {
      await addToCart({
        lookId: look.id, name: look.name, photo: look.photos[0] ?? '',
        unitPrice: Number(look.price ?? 0), quantity: 1,
      });
      setNoCarrinho(true);
      avisarCarrinhoMudou();
      mostrarAviso('Adicionada ao carrinho');
    } catch (e) {
      mostrarAviso(mensagemDeErroCarrinho(e));
    } finally {
      setAdicionando(false);
    }
  };

  const salvar = async () => {
    if (!look || salvando || !(await exigirLogin())) return;
    setSalvando(true);
    try {
      await saveLook(look.id);
      mostrarAviso('Salva em Salvos');
    } catch (e: any) {
      // 409 = já estava salva: para a pessoa o resultado é o mesmo.
      mostrarAviso(e?.response?.status === 409 ? 'Esta peça já está em Salvos' : 'Não foi possível salvar. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  // ── Estados sem peça ──────────────────────────────────────────────────────
  if (erro) {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 items-center justify-center py-24 px-6" style={{ gap: 12 }}>
            <Ionicons name={erro === 'rede' ? 'cloud-offline-outline' : 'shirt-outline'} size={44} color={colors.ink[4]} />
            <Text className="text-ink text-2xl font-display-bold text-center">
              {erro === 'rede' ? 'Não foi possível carregar a peça' : 'Esta peça não está mais disponível'}
            </Text>
            <Text className="text-ink-4 text-base text-center">
              {erro === 'rede' ? 'Verifique a conexão e tente de novo.' : 'Ela pode ter sido retirada pela loja.'}
            </Text>
            <View className="w-60 mt-2">
              {erro === 'rede'
                ? <Button variant="primary" icon="refresh" label="Tentar de novo" onPress={carregar} />
                : <Button variant="primary" label="Ver a vitrine" onPress={() => navigationRef.navigate('MainUser')} />}
            </View>
          </View>
          <SiteFooter />
        </ScrollView>
      </View>
    );
  }

  if (!look) {
    return (
      <View style={{ flex: 1 }}>
        <View className="w-full self-center pt-8" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
          <View className={largo ? 'flex-row' : ''} style={{ gap: 48 }}>
            <View style={{ flex: largo ? 1.2 : undefined }}>
              <View className="rounded-lg bg-surface-3" style={{ aspectRatio: 3 / 4, maxHeight: 720 }} />
            </View>
            <View style={{ flex: largo ? 1 : undefined, gap: 12 }}>
              <View className="h-8 w-3/4 rounded-full bg-surface-3" />
              <View className="h-6 w-1/4 rounded-full bg-surface-3" />
              <View className="h-12 w-full rounded-full bg-surface-3 mt-4" />
            </View>
          </View>
        </View>
      </View>
    );
  }

  // ── Peça ─────────────────────────────────────────────────────────────────
  const fotos = fotosDaPeca(look);
  const disponivel = unidadesDisponiveis(look);
  const esgotado = disponivel <= 0;
  const poucas = !esgotado && disponivel <= 3;
  const preco = look.price != null ? formatarMoeda(look.price, true) : 'Sob consulta';
  const tamanhos = look.sizes && look.sizes.length > 0 ? ordenarTamanhos(look.sizes) : [];

  const miniaturas = fotos.length > 1 && (
    <View className={largo ? 'flex-col' : 'flex-row'} style={{ gap: 8 }}>
      {fotos.map((uri, i) => (
        <Pressable
          key={`${uri}-${i}`}
          onPress={() => setFotoAtual(i)}
          accessibilityRole="button"
          accessibilityLabel={`Ver foto ${i + 1} de ${fotos.length}`}
          accessibilityState={{ selected: i === fotoAtual }}
          className={`rounded-md overflow-hidden ${i === fotoAtual ? 'border-2 border-ink' : 'border border-surface-5'}`}
          style={{ width: 72, height: 96 }}
        >
          <Image source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex: 1 }}>
          <View className="w-full self-center" style={{ maxWidth: 1440, paddingHorizontal: margem }}>
            {/* Caminho de navegação */}
            <View
              className="flex-row flex-wrap items-center pt-6 pb-4 self-center"
              style={{ gap: 6, width: largo ? 72 + 12 + (larguraFoto ?? 0) + 64 + 480 : '100%' }}
            >
              <LinkSite para={{ screen: 'MainUser' }}>
                <Text className="text-ink-3 text-sm font-sans-medium underline">Vitrine</Text>
              </LinkSite>
              {estilo && (
                <>
                  <Ionicons name="chevron-forward" size={14} color={colors.ink[4]} />
                  <Text className="text-ink-3 text-sm font-sans-medium">{estilo}</Text>
                </>
              )}
              <Ionicons name="chevron-forward" size={14} color={colors.ink[4]} />
              <Text className="text-ink text-sm font-sans-semibold" numberOfLines={1}>{look.name}</Text>
            </View>

            <View className={largo ? 'flex-row items-start justify-center' : ''} style={{ gap: largo ? 64 : 24 }}>
              {/* Galeria */}
              <View
                style={{ width: largo ? 72 + 12 + (larguraFoto ?? 0) : '100%', gap: 12 }}
                className={largo ? 'flex-row' : ''}
              >
                {largo && miniaturas}
                <View style={{ flex: 1 }}>
                  <FotoGrande uri={fotos[fotoAtual]} />
                  {!largo && miniaturas ? <View className="mt-3">{miniaturas}</View> : null}
                </View>
              </View>

              {/* Informações e compra */}
              <View style={{ width: largo ? 480 : '100%' }}>
                <Text className="text-ink text-3xl font-display-bold" accessibilityRole="header" {...({ 'aria-level': 1 } as any)}>
                  {look.name}
                </Text>
                <Text className="text-ink text-display-sm font-display-bold mt-2">{preco}</Text>

                <View className="flex-row items-center mt-3" style={{ gap: 8 }}>
                  <Ionicons
                    name={esgotado ? 'close-circle-outline' : 'checkmark-circle-outline'}
                    size={20}
                    color={esgotado ? colors.seal.DEFAULT : colors.ink.DEFAULT}
                  />
                  <Text className={`text-base font-sans-semibold ${esgotado ? 'text-seal' : 'text-ink'}`}>
                    {esgotado ? 'Esgotado' : poucas ? `Últimas ${disponivel} ${disponivel === 1 ? 'unidade' : 'unidades'}` : 'Em estoque'}
                  </Text>
                </View>

                {tamanhos.length > 0 && (
                  <View className="mt-6">
                    <Text className="text-ink text-base font-sans-semibold mb-2">Tamanhos disponíveis</Text>
                    <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                      {tamanhos.map((t) => (
                        <View key={t} className="min-w-12 h-12 px-3 rounded-full border border-ink-5 items-center justify-center">
                          <Text className="text-ink text-base font-sans-semibold">{t}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                <View className="mt-8" style={{ gap: 12 }}>
                  {noCarrinho ? (
                    <Button variant="primary" icon="bag-check-outline" label="Ver o carrinho" onPress={() => navigationRef.navigate('Carrinho')} />
                  ) : (
                    <Button
                      variant="primary"
                      icon="bag-add-outline"
                      label={esgotado ? 'Esgotado' : 'Adicionar ao carrinho'}
                      disabled={esgotado}
                      loading={adicionando}
                      onPress={adicionar}
                    />
                  )}
                  <Button variant="secondary" icon="heart-outline" label="Salvar" loading={salvando} onPress={salvar} />
                  {linkSeguro(look.buy_link) ? (
                    <Button variant="secondary" icon="open-outline" label="Comprar no site da loja" onPress={() => abrirLinkExterno(look.buy_link)} />
                  ) : null}
                </View>

                {look.description ? (
                  <View className="mt-8 pt-6 border-t border-surface-5">
                    <Text className="text-ink text-base font-sans-semibold mb-2">Sobre a peça</Text>
                    <Text className="text-ink-2 text-base leading-6">{look.description}</Text>
                  </View>
                ) : null}

                {loja && (
                  <View className="mt-6 pt-6 border-t border-surface-5">
                    <Text className="text-ink-4 text-sm mb-1">Vendido por</Text>
                    <LinkSite para={{ screen: 'StoreDetail', params: { sellerId: loja.id } }} className="min-h-12 justify-center">
                      <Text className="text-ink text-lg font-sans-bold underline">{loja.store_name}</Text>
                    </LinkSite>
                  </View>
                )}

                <Pressable
                  onPress={() => setDenunciando(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Denunciar esta peça"
                  className="min-h-12 flex-row items-center mt-4"
                  style={{ gap: 8 }}
                >
                  <Ionicons name="flag-outline" size={18} color={colors.ink[4]} />
                  <Text className="text-ink-4 text-base font-sans-semibold underline">Denunciar esta peça</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
        <SiteFooter />
      </ScrollView>

      <Toast message={aviso} visible={avisoVisivel} />
      <DenunciarSheet
        alvo={denunciando ? { tipo: 'look', id: look.id, nome: look.name } : null}
        onClose={() => setDenunciando(false)}
      />
    </View>
  );
}
