import React from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { useLinkProps } from '@react-navigation/native';
import { navigationRef } from '../../lib/navegacao';

interface LinkSiteProps {
  /** Destino no formato do React Navigation: `{ screen, params }`. */
  para: { screen: string; params?: Record<string, unknown> };
  children: React.ReactNode | ((estado: { hovered: boolean; focused: boolean }) => React.ReactNode);
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Roda antes de navegar (ex.: fechar um menu). */
  aoAbrir?: () => void;
}

/**
 * Link de verdade no site: tem `href` (abre em nova aba com clique do meio ou
 * Ctrl+clique, o navegador mostra o endereço embaixo) e navega pelo React
 * Navigation num clique comum. No app vira só um botão.
 *
 * A navegação usa o `navigationRef` global (e não a do `useLinkProps`) porque o
 * cabeçalho mora FORA do navegador: lá o `useLinkProps` não tem para onde despachar
 * e o clique não fazia nada. O `useLinkProps` fica só para gerar o `href`.
 */
export default function LinkSite({
  para, children, className, style, accessibilityLabel, aoAbrir,
}: LinkSiteProps): React.ReactElement {
  const { href } = useLinkProps({ screen: para.screen, params: para.params } as any) as any;

  const abrir = (e: any) => {
    // Ctrl/Cmd/Shift/clique do meio: deixa o navegador abrir em outra aba.
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button != null && e.button !== 0))) return;
    e?.preventDefault?.();
    aoAbrir?.();
    if (navigationRef.isReady()) navigationRef.navigate(para.screen, para.params);
  };

  return (
    <Pressable
      {...({ href } as any)}
      role="link"
      accessibilityLabel={accessibilityLabel}
      onPress={abrir}
      className={className}
      style={style}
    >
      {children as any}
    </Pressable>
  );
}
