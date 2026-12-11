import type { DadosPainel, Estado, Resultado } from '../../compartilhado/mesas.ts';

/** Erro que já vem com a frase para mostrar na tela. `codigo` é o do servidor. */
export class ErroApi extends Error {
  codigo: string;
  constructor(codigo: string, mensagem: string) {
    super(mensagem);
    this.codigo = codigo;
  }
}

async function pedir<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi('rede', 'Sem conexão. Confira a internet e tente de novo.');
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || dados === null) {
    throw new ErroApi(dados?.erro ?? 'interno', dados?.mensagem ?? 'Algo deu errado. Tente de novo.');
  }
  return dados as T;
}

export const api = {
  estado: () => pedir<Estado>('GET', '/estado'),
  sortear: (nome: string, cpf: string) => pedir<Resultado>('POST', '/sorteio', { nome, cpf }),
  minhaMesa: (token: string) => pedir<{ mesa: number }>('POST', '/minha-mesa', { token }),

  sessao: () => pedir<{ autenticado: boolean }>('GET', '/sessao'),
  entrar: (senha: string) => pedir<{ autenticado: boolean }>('POST', '/entrar', { senha }),
  sair: () => pedir<{ autenticado: boolean }>('POST', '/sair', {}),

  // Tudo o que mexe no painel devolve o painel já atualizado.
  painel: () => pedir<DadosPainel>('GET', '/painel'),
  adicionar: (nome: string, cpf: string, mesa: number | null) =>
    pedir<DadosPainel>('POST', '/participantes', { nome, cpf, mesa }),
  alterar: (id: number, mudanca: { nome: string; mesa: number; trocarCom: number | null }) =>
    pedir<DadosPainel>('PATCH', `/participantes/${id}`, mudanca),
  remover: (id: number) => pedir<DadosPainel>('DELETE', `/participantes/${id}`),
  reservarMesa: (mesa: number, reservada: boolean) => pedir<DadosPainel>('PUT', `/mesas/${mesa}`, { reservada }),
  abrirCadastro: (aberto: boolean) => pedir<DadosPainel>('PUT', '/cadastro', { aberto }),
  zerar: () => pedir<DadosPainel>('POST', '/zerar', { confirmacao: 'ZERAR' }),
};

export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.';
}
