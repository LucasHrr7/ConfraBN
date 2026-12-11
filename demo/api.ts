// Faz de conta que é o servidor: sorteia aqui mesmo, sem enviar nada.
// Troca src/lib/api.ts na demonstração (demo/montar.mjs).
import { cpfValido } from '../compartilhado/documento.ts';
import { LUGARES, NUMEROS_DAS_MESAS, type Resultado } from '../compartilhado/mesas.ts';

export class ErroApi extends Error {
  codigo: string;
  constructor(codigo: string, mensagem: string) {
    super(mensagem);
    this.codigo = codigo;
  }
}

// Só na memória da página: o CPF não fica guardado em lugar nenhum.
const sorteados = new Map<string, number>();

export const api = {
  async sortear(_nome: string, cpf: string): Promise<Resultado> {
    await new Promise((ok) => setTimeout(ok, 400));
    if (!cpfValido(cpf)) throw new ErroApi('cpf', 'Confira o CPF: os números não batem.');
    const antes = sorteados.get(cpf);
    if (antes) return { token: `demo-${antes}`, mesa: antes, jaCadastrado: true };

    const ocupados = (mesa: number) => [...sorteados.values()].filter((m) => m === mesa).length;
    const menor = Math.min(...NUMEROS_DAS_MESAS.map(ocupados));
    if (menor >= LUGARES) throw new ErroApi('esgotado', 'Todas as mesas estão completas.');
    const vagas = NUMEROS_DAS_MESAS.filter((m) => ocupados(m) === menor);
    const mesa = vagas[Math.floor(Math.random() * vagas.length)];
    sorteados.set(cpf, mesa);
    return { token: `demo-${mesa}`, mesa, jaCadastrado: false };
  },
  async minhaMesa(token: string): Promise<{ mesa: number }> {
    const mesa = Number(/^demo-(\d+)$/.exec(token)?.[1]);
    if (!NUMEROS_DAS_MESAS.includes(mesa)) throw new ErroApi('sem-mesa', 'Sem mesa.');
    return { mesa };
  },
};

export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.';
}
