import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,

  Platform,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import Text from './Text';
import { Ionicons } from '@expo/vector-icons';
import { LookResponse } from '../types/api';
import { colors } from '../theme/colors';
import { formatarNumero, partesDoPreco } from '../utils/format';
import Button from './Button';
import { ordenarTamanhos } from '../utils/tamanhos';
import PecaFoto from './PecaFoto';
import DenunciarSheet from './DenunciarSheet';
import { abrirLinkExterno, linkSeguro } from '../lib/linkExterno';

const { width, height } = Dimensions.get('window');
const PHOTO_HEIGHT = Math.round(height * 0.36);

interface ProductDetailSheetProps {
  look: LookResponse | null;
  onClose: () => void;
  onSave: () => void;
  onAddToCart: () => void;
}

/**
 * Detalhe do look em bottom sheet (app). No site a peça tem página própria.
 * Fotos + nome + preço + tamanhos + descrição + ações de compra.
 */
const ProductDetailSheet: React.FC<ProductDetailSheetProps> = ({
  look,
  onClose,
  onSave,
  onAddToCart,
}) => {
  const translateY = useRef(new Animated.Value(height)).current;
  const [denunciando, setDenunciando] = useState(false);

  // Trocou de peça (ou fechou): a ficha de denúncia não fica aberta para a peça errada.
  useEffect(() => {
    setDenunciando(false);
  }, [look]);

  useEffect(() => {
    // No site a mola não roda de forma confiável (o sheet ficava parado fora da
    // tela); lá ele simplesmente aparece no lugar.
    if (Platform.OS === 'web') {
      translateY.setValue(look ? 0 : height);
      return;
    }
    Animated.spring(translateY, {
      toValue: look ? 0 : height,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [look, translateY]);

  // O sheet não é um Modal: sem isso o Voltar do Android desempilha a tela
  // em vez de fechar o detalhe.
  useEffect(() => {
    if (!look) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [look, onClose]);

  if (!look) return null;

  const abrirLink = () => {
    abrirLinkExterno(look.buy_link);
  };

  const preco = partesDoPreco(look.price);

  return (
    <>
      {/* Scrim / backdrop */}
      {/* Posição e camadas em `style` (não em className): no site o Animated.View
          não recebia as classes do NativeWind e o sheet ficava ATRÁS do scrim,
          escuro e sem aceitar cliques. */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        accessible={false}
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.6)' }}
      />

      {/* Sheet */}
      <Animated.View
        style={{
          transform: [{ translateY }],
          height: height * 0.88,
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 20,
          overflow: 'hidden',
          backgroundColor: colors.background,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
        }}
      >
        {/* Fotos — carrossel horizontal (o look tem de 1 a 6) */}
        <View className="mx-4 mt-4 rounded-lg overflow-hidden" style={{ height: PHOTO_HEIGHT }}>
          {look.photos.length > 1 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {look.photos.map((uri, i) => (
                <PecaFoto key={`${uri}-${i}`} uri={uri} style={{ width: width - 32, height: '100%' }} />
              ))}
            </ScrollView>
          ) : (
            <PecaFoto uri={look.photos[0]} className="flex-1" />
          )}

          {look.photos.length > 1 && (
            <View className="absolute bottom-3 left-3 bg-background rounded-full px-3 h-8 items-center justify-center">
              <Text className="text-ink text-sm font-sans-semibold">{look.photos.length} fotos</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          className="absolute top-6 right-6 w-12 h-12 rounded-full bg-background items-center justify-center"
        >
          <Ionicons name="close" size={24} color={colors.ink.DEFAULT} />
        </TouchableOpacity>

        <ScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          className="px-5 pt-5"
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-ink text-2xl font-display-bold" numberOfLines={3}>{look.name}</Text>
          <Text className="text-ink text-display-sm font-display-bold mt-1">
            {preco ? `R$ ${preco.inteiro},${preco.centavos}` : 'Sem preço'}
          </Text>

          {look.description ? (
            <Text className="text-ink-2 text-base leading-6 mt-3">{look.description}</Text>
          ) : null}

          <View className="mt-4 border-t border-surface-5">
            {look.sizes && look.sizes.length > 0 ? (
              <View className="flex-row items-center justify-between py-3 border-b border-surface-5">
                <Text className="text-ink-3 text-base">Tamanhos</Text>
                <Text className="text-ink text-base font-sans-bold">{ordenarTamanhos(look.sizes).join('  ')}</Text>
              </View>
            ) : null}
            <View className="flex-row items-center justify-between py-3 border-b border-surface-5">
              <Text className="text-ink-3 text-base">Curtidas</Text>
              <Text className="text-ink text-base font-sans-bold">{formatarNumero(look.likes_count)}</Text>
            </View>
            <View className="flex-row items-center justify-between py-3 border-b border-surface-5">
              <Text className="text-ink-3 text-base">Salvos</Text>
              <Text className="text-ink text-base font-sans-bold">{formatarNumero(look.saves_count)}</Text>
            </View>
          </View>

          {/* CTAs */}
          <View className="gap-3 mt-5">
            <Button variant="primary" label="Adicionar ao carrinho" icon="bag-add-outline" onPress={onAddToCart} />
            {linkSeguro(look.buy_link) ? (
              <Button variant="secondary" label="Comprar na loja" icon="open-outline" onPress={abrirLink} />
            ) : null}
            <Button variant="secondary" label="Salvar peça" icon="bookmark-outline" onPress={onSave} />
          </View>

          {/* Denunciar: discreto e separado das ações de compra, para não ser tocado sem querer */}
          <TouchableOpacity
            onPress={() => setDenunciando(true)}
            accessibilityRole="button"
            accessibilityLabel="Denunciar esta peça"
            className="min-h-12 flex-row items-center justify-center gap-2 mt-3"
          >
            <Ionicons name="flag-outline" size={18} color={colors.ink[4]} />
            <Text className="text-ink-4 text-base font-sans-semibold underline">Denunciar esta peça</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>

      <DenunciarSheet
        alvo={denunciando ? { tipo: 'look', id: look.id, nome: look.name } : null}
        onClose={() => setDenunciando(false)}
      />
    </>
  );
};

export default ProductDetailSheet;
