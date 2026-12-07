import api from './api';
import { LookResponse } from '../types/api';

/** Uma peça pelo id (rota pública: peça não publicada só aparece para quem é da loja). */
export async function fetchLook(id: string): Promise<LookResponse> {
  const { data } = await api.get<LookResponse>(`/looks/${id}`);
  return data;
}

/**
 * Unidades que dá para comprar agora: o estoque menos o que a loja separou — a
 * mesma conta do carrinho no servidor.
 */
export function unidadesDisponiveis(look: LookResponse): number {
  return Math.max(0, look.stock_quantity - (look.reserved_quantity ?? 0));
}

/** Foto de capa e as demais (a vitrine alterna entre elas ao passar o mouse). */
export function fotosDaPeca(look: LookResponse): string[] {
  return look.photos.filter(Boolean);
}
