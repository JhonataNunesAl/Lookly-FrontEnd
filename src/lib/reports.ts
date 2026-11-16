import api from './api';
import { ReportCreate, ReportResponse, ReportTarget } from '../types/api';

/**
 * Denúncia de conteúdo (peça ou loja) — `POST /api/reports`. Exigência das lojas de
 * aplicativo para qualquer app com conteúdo publicado por usuários. O servidor guarda
 * uma denúncia por pessoa e alvo (409 se repetir) e limita a 10 por hora.
 */

/** O que o app sabe denunciar hoje. (O backend aceita também `profile`, sem tela ainda.) */
export type AlvoDenuncia = {
  tipo: Extract<ReportTarget, 'look' | 'seller'>;
  id: string;
  /** Nome mostrado no formulário: o da peça ou o da loja. */
  nome: string;
};

/** Motivos fechados: viram o campo `reason` e deixam a fila de moderação filtrável. */
export const MOTIVOS = [
  { id: 'inapropriado', rotulo: 'Conteúdo impróprio ou ofensivo', dica: 'Nudez, violência, ódio ou assédio.' },
  { id: 'golpe', rotulo: 'Golpe ou anúncio enganoso', dica: 'Preço falso, produto que não existe, loja que não entrega.' },
  { id: 'falsificacao', rotulo: 'Falsificação ou foto roubada', dica: 'Réplica vendida como original ou imagem de outra pessoa.' },
  { id: 'spam', rotulo: 'Spam ou propaganda', dica: 'Repetido, sem relação com moda ou fora de lugar.' },
  { id: 'menor', rotulo: 'Envolve menor de idade', dica: 'Fotos ou dados de criança ou adolescente.' },
  { id: 'outro', rotulo: 'Outro motivo', dica: 'Conte o que houve no campo abaixo.' },
] as const;

export type MotivoId = (typeof MOTIVOS)[number]['id'];

export async function denunciar(dados: ReportCreate): Promise<ReportResponse> {
  const { data } = await api.post<ReportResponse>('/reports', dados);
  return data;
}

/** Traduz a falha para o que a pessoa precisa saber. `jaEnviada` não é erro: já está na fila. */
export function mensagemDeErroDenuncia(e: any): { mensagem: string; jaEnviada: boolean } {
  const status: number | undefined = e?.response?.status;
  if (status === 409) {
    return { mensagem: 'Você já denunciou este item. Obrigado — ele já está na fila de análise.', jaEnviada: true };
  }
  if (status === 429) {
    return { mensagem: 'Muitas denúncias em pouco tempo. Tente de novo mais tarde.', jaEnviada: false };
  }
  if (status === 422) {
    return { mensagem: 'Confira o texto da denúncia e tente de novo.', jaEnviada: false };
  }
  if (status === undefined) {
    return { mensagem: 'Sem conexão com o servidor. Verifique a internet e tente de novo.', jaEnviada: false };
  }
  return { mensagem: 'Não foi possível enviar agora. Tente de novo em instantes.', jaEnviada: false };
}
