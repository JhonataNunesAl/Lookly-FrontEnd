import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import api from './api';
import { fetchCart } from './commerce';
import { ProfileResponse } from '../types/api';

/**
 * Estado da sessão para o cabeçalho do site: está logado? tem loja? quantos itens
 * no carrinho? Só leitura — quem autoriza é sempre o servidor.
 *
 * `atualizarCarrinho` deve ser chamado depois de adicionar/remover itens para o
 * contador do cabeçalho acompanhar.
 */
export interface SessaoSite {
  /** `undefined` enquanto a sessão salva ainda está sendo lida. */
  logado: boolean | undefined;
  vendedor: boolean;
  nome: string | null;
  itensNoCarrinho: number;
  atualizarCarrinho: () => void;
}

let ouvintesCarrinho: Array<() => void> = [];

/** Avisa o cabeçalho (e quem mais escutar) que o carrinho mudou. */
export function avisarCarrinhoMudou(): void {
  ouvintesCarrinho.forEach((f) => f());
}

export function useSessaoSite(): SessaoSite {
  const [logado, setLogado] = useState<boolean | undefined>(undefined);
  const [vendedor, setVendedor] = useState(false);
  const [nome, setNome] = useState<string | null>(null);
  const [itens, setItens] = useState(0);

  const atualizarCarrinho = useCallback(() => {
    fetchCart()
      .then((lista) => setItens(lista.reduce((soma, i) => soma + i.quantity, 0)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let vivo = true;

    const carregarPerfil = () => {
      api.get<ProfileResponse>('/profiles/me')
        .then(({ data }) => {
          if (!vivo) return;
          setVendedor(!!data.is_seller);
          setNome(data.full_name ?? data.username ?? null);
        })
        .catch(() => {});
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return;
      setLogado(!!data.session);
      if (data.session) {
        carregarPerfil();
        atualizarCarrinho();
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (!vivo) return;
      setLogado(!!sessao);
      if (sessao && (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION')) {
        carregarPerfil();
        atualizarCarrinho();
      }
      if (!sessao) {
        setVendedor(false);
        setNome(null);
        setItens(0);
      }
    });

    ouvintesCarrinho.push(atualizarCarrinho);
    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
      ouvintesCarrinho = ouvintesCarrinho.filter((f) => f !== atualizarCarrinho);
    };
  }, [atualizarCarrinho]);

  return { logado, vendedor, nome, itensNoCarrinho: itens, atualizarCarrinho };
}
