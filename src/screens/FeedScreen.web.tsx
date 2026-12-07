import React from 'react';
import VitrinePagina from '../components/web/VitrinePagina';

/**
 * Vitrine do SITE (o app usa o modo de deslizar, em FeedScreen.tsx). Os estilos
 * vêm do endereço: `/?categoria=gotica`.
 */
export default function FeedScreen({ route }: { route?: { params?: { categoria?: string } } }): React.ReactElement {
  return <VitrinePagina categoria={route?.params?.categoria} />;
}
