import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
} from 'react-native';
import Text from './Text';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

/**
 * Botão único do app: pílula de 48dp. Ação principal em vinho; as demais, só com
 * filete. No site o botão escurece (vinho → preto) ao passar o mouse.
 *
 * Variantes: `primary` (vinho cheio), `secondary` (filete, texto preto),
 * `danger` (filete e texto vinho — sair, remover, revogar) e `icon` (círculo
 * com filete e pictograma, 48dp). Toda tela usa isto em vez de montar um CTA
 * próprio.
 *
 * Feedback de toque: encolhe ~3% ao pressionar e volta (`Animated` clássico).
 */

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'icon';

interface ButtonProps {
  variant?: ButtonVariant;
  /** Obrigatório em primary/secondary/danger. Ignorado em icon. */
  label?: string;
  /** Ícone à esquerda do label — ou o conteúdo inteiro quando variant="icon". */
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Obrigatório em variant="icon" (não tem label visível para leitor de tela). */
  accessibilityLabel?: string;
}

function usePressScale() {
  const scale = useRef(new Animated.Value(1)).current;
  const onPressIn = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return { scale, onPressIn, onPressOut };
}

export default function Button({
  variant = 'primary',
  label,
  icon,
  onPress,
  loading = false,
  disabled = false,
  accessibilityLabel,
}: ButtonProps): React.ReactElement {
  const isDisabled = disabled || loading;
  const { scale, onPressIn, onPressOut } = usePressScale();
  const [hover, setHover] = useState(false);
  // Hover só existe com mouse; no celular `onHoverIn` nunca dispara.
  const hoverProps = Platform.OS === 'web'
    ? { onHoverIn: () => setHover(true), onHoverOut: () => setHover(false) }
    : {};

  if (variant === 'icon') {
    return (
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          disabled={isDisabled}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          {...hoverProps}
          className={`w-12 h-12 rounded-full border border-ink-5 items-center justify-center ${hover ? 'bg-surface-3' : ''} ${isDisabled ? 'opacity-50' : ''}`}
        >
          {loading ? (
            <ActivityIndicator color={colors.ink.DEFAULT} size="small" />
          ) : (
            icon && <Ionicons name={icon} size={22} color={colors.ink.DEFAULT} />
          )}
        </Pressable>
      </Animated.View>
    );
  }

  const tone =
    variant === 'danger'
      ? { box: `border border-seal ${hover ? 'bg-seal-soft' : ''}`, text: 'text-seal', color: colors.seal.DEFAULT }
      : variant === 'secondary'
        ? { box: `border border-ink-5 ${hover ? 'border-ink bg-surface-3' : ''}`, text: 'text-ink', color: colors.ink.DEFAULT }
        : { box: `border ${hover ? 'bg-ink border-ink' : 'bg-seal border-seal'}`, text: 'text-white', color: colors.white };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isDisabled}
        accessibilityRole="button"
        {...hoverProps}
        className={`h-12 rounded-full flex-row items-center justify-center gap-2 px-6 ${tone.box} ${isDisabled ? 'opacity-50' : ''}`}
      >
        {loading ? (
          <ActivityIndicator color={tone.color} />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={20} color={tone.color} />}
            <Text className={`text-base font-sans-semibold ${tone.text}`}>{label}</Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}
