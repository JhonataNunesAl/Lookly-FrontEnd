import { Linking } from 'react-native';

/**
 * Links digitados por lojas (ex.: `buy_link`, "comprar no site da loja") são texto
 * livre: o servidor não confere o formato. Abrir um `javascript:` ou `data:` no
 * site executaria código na página do Lookly, onde fica a sessão da pessoa.
 * Aqui só passam endereços http(s); o resto é descartado.
 */
export function linkSeguro(url?: string | null): string | null {
  if (!url) return null;
  try {
    const bruto = url.trim();
    // "minhaloja.com.br" sem esquema vira https (igual ao site da loja no perfil).
    const comEsquema = /^[a-z][a-z0-9+.-]*:/i.test(bruto) ? bruto : `https://${bruto}`;
    const endereco = new URL(comEsquema);
    return endereco.protocol === 'https:' || endereco.protocol === 'http:' ? endereco.toString() : null;
  } catch {
    return null;
  }
}

/** Abre o link só se ele for http(s). Devolve `false` quando recusou. */
export function abrirLinkExterno(url?: string | null): boolean {
  const seguro = linkSeguro(url);
  if (!seguro) return false;
  Linking.openURL(seguro).catch(() => {});
  return true;
}
