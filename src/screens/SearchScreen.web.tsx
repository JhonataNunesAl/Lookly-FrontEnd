import React from 'react';
import VitrinePagina from '../components/web/VitrinePagina';

/**
 * Busca do SITE: a mesma grade da vitrine, com o termo vindo do endereço
 * (`/busca?q=vestido`) e abas Peças / Lojas. O app mantém a tela própria.
 */
export default function SearchScreen({ route }: { route?: { params?: { q?: string; tipo?: 'pecas' | 'lojas' } } }): React.ReactElement {
  const p = route?.params;
  return <VitrinePagina q={p?.q} tipo={p?.tipo === 'lojas' ? 'lojas' : 'pecas'} comAbas />;
}
