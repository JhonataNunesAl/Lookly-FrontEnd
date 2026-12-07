import React from 'react';
import {
  TouchableOpacity,
  View,
} from 'react-native';
import Text from './Text';
import { LookResponse } from '../types/api';
import { contar, formatarMoeda } from '../utils/format';
import PecaFoto from './PecaFoto';

interface PecaRowProps {
  look: LookResponse;
  onPress: () => void;
  /** Ação à direita do cartão (ex.: remover dos salvos). */
  trailing?: React.ReactNode;
}

/** Código curto e estável tirado do id da peça: "Ref. 7F3A" (usado em perfil e loja). */
export function refDaPeca(id: string): string {
  return `Ref. ${id.replace(/-/g, '').slice(-4).toUpperCase()}`;
}

/**
 * Peça em linha: foto à esquerda, nome, curtidas e preço. É a forma de listar
 * peças fora do feed (busca, salvos, loja). Sem moldura: a foto é a
 * protagonista; separação só por filete fino.
 */
export default function PecaRow({ look, onPress, trailing }: PecaRowProps): React.ReactElement {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${look.name}. Ver detalhes`}
      className="flex-row border-b border-surface-5 py-3"
    >
      <PecaFoto uri={look.photos[0]} compact className="w-24 h-32 rounded-lg" />

      <View className="flex-1 ml-4 justify-between">
        <View className="flex-row items-start">
          <View className="flex-1 pr-2">
            <Text className="text-ink text-base font-sans-semibold" numberOfLines={2}>
              {look.name}
            </Text>
            <Text className="text-ink-4 text-sm font-sans mt-0.5">
              {contar(look.likes_count, 'curtida', 'curtidas')}
            </Text>
          </View>
          {trailing}
        </View>

        <Text className="text-ink text-xl font-sans-bold">
          {look.price != null ? formatarMoeda(look.price, true) : 'Sem preço'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
