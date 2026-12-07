import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../Text';
import LinkSite from './LinkSite';
import PecaFoto from '../PecaFoto';
import { colors } from '../../theme/colors';
import { LookResponse } from '../../types/api';
import { formatarMoeda } from '../../utils/format';
import { fotosDaPeca, unidadesDisponiveis } from '../../lib/vitrine';

interface VitrineCardProps {
  look: LookResponse;
  /** A peça já está no carrinho desta pessoa. */
  noCarrinho: boolean;
  /** Está sendo adicionada agora (bloqueia toque duplo). */
  adicionando?: boolean;
  onAdicionar: (look: LookResponse) => void;
}

/**
 * Movimento da foto na vitrine: a imagem se aproxima DEVAGAR (1 → 1,08 em 4,5 s,
 * depois de 0,15 s de espera) para o olhar ficar na roupa, sem salto; ao sair do
 * cartão volta em 0,9 s. Respeita "reduzir movimento".
 */
const ZOOM = 1.08;
const ENTRAR = '4500ms';
const ATRASO = '150ms';
const SAIR = '900ms';
const CURVA = 'cubic-bezier(.33,.1,.25,1)';
/** Troca de uma foto por outra (ao passar o mouse pela largura do cartão). */
const TROCA = '350ms';

function prefereMenosMovimento(): boolean {
  if (Platform.OS !== 'web') return false;
  try {
    return !!(globalThis as any).matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Peça na vitrine do site. Com mouse: a foto se aproxima devagar e, se a peça
 * tem mais fotos, a posição do mouse na largura do cartão escolhe qual mostrar.
 * Com teclado (Tab) o efeito é o mesmo. No toque não há efeito: a página da peça
 * tem a galeria. O botão de carrinho fica sempre visível — dá para comprar sem
 * abrir a peça.
 */
export default function VitrineCard({ look, noCarrinho, adicionando = false, onAdicionar }: VitrineCardProps): React.ReactElement {
  const fotos = fotosDaPeca(look);
  const [ativo, setAtivo] = useState(false);
  const [indice, setIndice] = useState(0);
  // As fotos extras só são baixadas depois do primeiro hover (40 peças × 6 fotos pesa).
  const [querOutras, setQuerOutras] = useState(false);
  const [largura, setLargura] = useState(0);
  const caixa = useRef<View>(null);
  const reduzir = useRef(prefereMenosMovimento()).current;

  const disponivel = unidadesDisponiveis(look);
  const esgotado = disponivel <= 0;
  const preco = look.price != null ? formatarMoeda(look.price, true) : 'Sob consulta';

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const el = caixa.current as any;
    if (!el?.addEventListener) return undefined;
    const n = fotos.length;

    const entrar = (e: any) => {
      if (e.pointerType !== 'mouse') return;
      setAtivo(true);
      if (n > 1) setQuerOutras(true);
    };
    const mover = (e: any) => {
      if (e.pointerType !== 'mouse' || n < 2) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / Math.max(r.width, 1);
      setIndice(Math.min(n - 1, Math.max(0, Math.floor(x * n))));
    };
    const sair = () => {
      setAtivo(false);
      setIndice(0);
    };
    const foco = () => {
      // Só quando o foco veio do teclado (clique de mouse não conta).
      try {
        if (!el.matches(':has(:focus-visible)')) return;
      } catch {
        return;
      }
      setAtivo(true);
      if (n > 1) setQuerOutras(true);
    };

    el.addEventListener('pointerenter', entrar);
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerleave', sair);
    el.addEventListener('focusin', foco);
    el.addEventListener('focusout', sair);
    return () => {
      el.removeEventListener('pointerenter', entrar);
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('pointerleave', sair);
      el.removeEventListener('focusin', foco);
      el.removeEventListener('focusout', sair);
    };
  }, [fotos.length]);

  const zoomAtivo = ativo && !reduzir;
  const camadaDoZoom: any = {
    position: 'absolute',
    top: 0, right: 0, bottom: 0, left: 0,
    transform: [{ scale: zoomAtivo ? ZOOM : 1 }],
    transformOrigin: '50% 42%',
    transitionProperty: 'transform',
    transitionDuration: zoomAtivo ? ENTRAR : SAIR,
    transitionDelay: zoomAtivo ? ATRASO : '0ms',
    transitionTimingFunction: CURVA,
  };

  const rotuloCarrinho = esgotado
    ? 'Esgotado'
    : noCarrinho
      ? 'Já está no carrinho'
      : `Adicionar ${look.name} ao carrinho`;

  const tamanhoBotao = 44;
  const topoBotao = largura ? Math.round((largura * 4) / 3) - tamanhoBotao - 12 : -999;

  return (
    <View ref={caixa} onLayout={(e) => setLargura(e.nativeEvent.layout.width)} style={{ width: '100%' }}>
      <LinkSite
        para={{ screen: 'Peca', params: { id: look.id } }}
        accessibilityLabel={`${look.name}, ${preco}${esgotado ? ', esgotado' : ''}`}
      >
        <View className="w-full rounded-lg overflow-hidden bg-surface-3" style={{ aspectRatio: 3 / 4 }}>
          <View style={camadaDoZoom}>
            {fotos.length === 0 ? (
              <PecaFoto uri={null} className="flex-1" />
            ) : (
              <>
                <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
                  <PecaFoto uri={fotos[0]} className="flex-1" />
                </View>
                {querOutras && fotos.slice(1).map((uri, i) => (
                  <Image
                    key={`${uri}-${i}`}
                    source={{ uri }}
                    resizeMode="cover"
                    accessibilityElementsHidden
                    style={{
                      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
                      width: '100%', height: '100%',
                      opacity: indice === i + 1 ? 1 : 0,
                      transitionProperty: 'opacity',
                      transitionDuration: TROCA,
                    } as any}
                  />
                ))}
              </>
            )}
          </View>

          {esgotado && (
            <View className="absolute top-3 left-3 h-8 px-3 rounded-full bg-ink items-center justify-center">
              <Text className="text-white text-sm font-sans-semibold">Esgotado</Text>
            </View>
          )}

          {/* Pontos: só aparecem enquanto o mouse escolhe entre as fotos */}
          {ativo && fotos.length > 1 && (
            <View className="absolute left-0 right-0 bottom-3 items-center" pointerEvents="none">
              {/* Fundo escuro translúcido: os pontos se leem sobre foto clara ou escura */}
              <View className="flex-row items-center gap-1.5 rounded-full bg-ink/60 px-2.5 h-5">
                {fotos.map((_, i) => (
                  <View
                    key={i}
                    className={`h-1.5 rounded-full ${i === indice ? 'bg-white w-4' : 'bg-white/60 w-1.5'}`}
                  />
                ))}
              </View>
            </View>
          )}
        </View>

        <View className="pt-3">
          <Text className="text-ink text-base font-sans-semibold" numberOfLines={1}>
            {look.name}
          </Text>
          <Text className="text-ink text-base font-sans-bold mt-0.5">{preco}</Text>
        </View>
      </LinkSite>

      {/* Fora do link: um botão não pode morar dentro de um link */}
      {!esgotado && topoBotao > 0 && (
        <Pressable
          onPress={() => !noCarrinho && !adicionando && onAdicionar(look)}
          accessibilityRole="button"
          accessibilityLabel={rotuloCarrinho}
          accessibilityState={{ disabled: noCarrinho || adicionando }}
          style={{ position: 'absolute', right: 12, top: topoBotao, width: tamanhoBotao, height: tamanhoBotao }}
          className="rounded-full bg-background items-center justify-center"
        >
          {({ hovered }: any) => (
            <View
              className={`w-full h-full rounded-full items-center justify-center ${hovered && !noCarrinho ? 'bg-ink' : 'bg-background'}`}
              style={{ borderWidth: 1, borderColor: noCarrinho ? colors.seal.DEFAULT : colors.ink[5] }}
            >
              <Ionicons
                name={noCarrinho ? 'checkmark' : adicionando ? 'ellipsis-horizontal' : 'bag-add-outline'}
                size={22}
                color={noCarrinho ? colors.seal.DEFAULT : hovered ? colors.white : colors.ink.DEFAULT}
              />
            </View>
          )}
        </Pressable>
      )}
    </View>
  );
}
