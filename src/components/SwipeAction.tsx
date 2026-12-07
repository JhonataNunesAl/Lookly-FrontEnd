import React from 'react';
import {
  TouchableOpacity,
  View,
} from 'react-native';
import Text from './Text';
import { Ionicons } from '@expo/vector-icons';
import { InteractionType } from '../types';
import { colors } from '../theme/colors';

/**
 * As três ações do feed do APP (passar / curtir / salvar): duas pílulas com
 * filete (passar, salvar) e uma pílula vinho (curtir, a ação principal, no
 * centro). Cada uma leva o pictograma e o rótulo — a pessoa lê o que a ação faz
 * em vez de decorar um ícone solto. 56dp de altura (alvo do Material: 48dp).
 *
 * O selo que surge ao arrastar o card é uma etiqueta simples (CURTIR / PASSAR).
 */

interface ActionConfig {
  icon: keyof typeof Ionicons.glyphMap;
  /** Rótulo da ficha e do leitor de tela. */
  label: string;
  /** Texto do carimbo que aparece sobre a foto ao arrastar o card. */
  stamp: string;
  /** Pílula cheia (ação principal) ou só filete. */
  primary: boolean;
}

export const SWIPE_ACTIONS: Record<InteractionType, ActionConfig> = {
  like: { icon: 'heart', label: 'Curtir', stamp: 'CURTIR', primary: true },
  skip: { icon: 'close', label: 'Passar', stamp: 'PASSAR', primary: false },
  save: { icon: 'bookmark', label: 'Salvar', stamp: 'SALVAR', primary: false },
};

// ─── Ficha de ação ────────────────────────────────────────────────────────────

interface SwipeActionButtonProps {
  action: InteractionType;
  onPress: (action: InteractionType) => void;
}

export function SwipeActionButton({
  action,
  onPress,
}: SwipeActionButtonProps): React.ReactElement {
  const cfg = SWIPE_ACTIONS[action];

  return (
    <TouchableOpacity
      onPress={() => onPress(action)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={cfg.label}
      className={`flex-1 h-14 rounded-full border flex-row items-center justify-center gap-2 px-2 ${
        cfg.primary ? 'bg-seal border-seal' : 'bg-background border-ink-5'
      }`}
    >
      <Ionicons name={cfg.icon} size={22} color={cfg.primary ? colors.white : colors.ink.DEFAULT} />
      <Text className={`text-base font-sans-bold ${cfg.primary ? 'text-white' : 'text-ink'}`}>{cfg.label}</Text>
    </TouchableOpacity>
  );
}

// ─── Etiqueta de arrasto (CURTIR / PASSAR) ────────────────────────────────────

interface SwipeStampProps {
  action: InteractionType;
}

/**
 * Etiqueta que aparece sobre a foto ao arrastar: vinho para curtir, preto para
 * passar. Quem anima a opacidade é a tela — aqui só mora a aparência.
 */
export function SwipeStamp({ action }: SwipeStampProps): React.ReactElement {
  const cfg = SWIPE_ACTIONS[action];
  const like = action === 'like';
  const cor = like ? colors.seal.DEFAULT : colors.ink.DEFAULT;

  return (
    <View
      className="bg-background/90 rounded-full px-5 py-2"
      style={{ borderWidth: 3, borderColor: cor }}
    >
      <Text className="text-2xl font-display-black" style={{ color: cor }}>
        {cfg.stamp}
      </Text>
    </View>
  );
}
