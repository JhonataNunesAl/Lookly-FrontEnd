import React, { useEffect, useRef } from 'react';
import {
  Animated,
  View,
} from 'react-native';
import Text from './Text';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

interface ToastProps {
  message: string;
  visible: boolean;
}

/**
 * Aviso transitório no estilo snackbar do Material: faixa preta, texto branco e
 * um círculo vinho com ícone à esquerda. Sobe de baixo (transform + opacidade),
 * acima da barra de navegação.
 */
const Toast: React.FC<ToastProps> = ({ message, visible }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: visible ? 0 : 16,
        useNativeDriver: true,
        tension: 80,
        friction: 10,
      }),
    ]).start();
  }, [visible, opacity, translateY]);

  return (
    <Animated.View
      style={{ opacity, transform: [{ translateY }] }}
      className="absolute bottom-28 left-4 right-4 z-50 items-center"
      pointerEvents="none"
    >
      <View className="flex-row items-center gap-3 bg-ink rounded-full pl-3 pr-5 py-3" style={{ maxWidth: 480 }}>
        <View className="w-8 h-8 rounded-full bg-seal items-center justify-center">
          <Ionicons name="information" size={20} color={colors.white} />
        </View>
        <Text className="flex-1 text-white text-sm font-sans-semibold">{message}</Text>
      </View>
    </Animated.View>
  );
}

export default Toast;
