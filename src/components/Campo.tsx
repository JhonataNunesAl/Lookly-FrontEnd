import React, { useState } from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import Text from './Text';
import { colors } from '../theme/colors';

interface CampoProps extends Omit<TextInputProps, 'style'> {
  rotulo: string;
  /** Linha de ajuda sob o campo. */
  dica?: string;
  /** Mensagem de erro (substitui a dica, em vinho). */
  erro?: string | null;
  multilinha?: boolean;
}

/**
 * Campo de formulário: rótulo e caixa de 12dp de raio com filete fino. Com foco,
 * o filete vira vinho; com erro, vinho e mensagem abaixo. Toda tela usa este
 * campo em vez de montar uma caixa própria.
 */
export default function Campo({
  rotulo, dica, erro, multilinha = false, onFocus, onBlur, ...rest
}: CampoProps): React.ReactElement {
  const [foco, setFoco] = useState(false);
  return (
    <View>
      <Text className="text-ink text-sm font-sans-semibold mb-1">{rotulo}</Text>
      <View
        className={`bg-background border rounded-lg px-4 justify-center ${
          erro || foco ? 'border-seal' : 'border-ink-5'
        } ${multilinha ? 'min-h-32 py-3' : 'min-h-12'}`}
      >
        <TextInput
          className="text-ink text-base font-sans-medium"
          placeholderTextColor={colors.ink[5]}
          selectionColor={colors.seal.DEFAULT}
          accessibilityLabel={rotulo}
          multiline={multilinha}
          textAlignVertical={multilinha ? 'top' : 'center'}
          // Sem o contorno padrão do navegador: o filete vinho da caixa já mostra o foco.
          style={[multilinha ? { minHeight: 88 } : { paddingVertical: 0 }, { outlineStyle: 'none' } as any]}
          onFocus={(e) => { setFoco(true); onFocus?.(e); }}
          onBlur={(e) => { setFoco(false); onBlur?.(e); }}
          {...rest}
        />
      </View>
      {erro ? (
        <Text className="text-seal text-sm font-sans-semibold mt-1">{erro}</Text>
      ) : dica ? (
        <Text className="text-ink-4 text-sm font-sans mt-1">{dica}</Text>
      ) : null}
    </View>
  );
}
