// O salão da confra. Único lugar onde o tamanho do salão é dito: o servidor
// sorteia por aqui e as telas desenham por aqui.
/** Nome de cada mesa, na ordem: o primeiro é a mesa 1. */
export const NOMES_DAS_MESAS = [
  'BN Search',
  'Busca360',
  'BN Talk',
  'Frete hub',
  'Pricing Hub',
  'Meu painel',
  'Beny AI',
  'Planejamento Estratégico',
  'CE360',
  'ITSM',
  'Analytics Estratégico',
  'CRM Ativa',
];

export const MESAS = NOMES_DAS_MESAS.length;
export const LUGARES = 8;
export const CAPACIDADE = MESAS * LUGARES;

export const NUMEROS_DAS_MESAS = Array.from({ length: MESAS }, (_, i) => i + 1);

export function nomeDaMesa(mesa: number): string {
  return NOMES_DAS_MESAS[mesa - 1] ?? `Mesa ${mesa}`;
}

export interface MesaEstado {
  mesa: number;
  ocupados: number;
  /** Fora do sorteio: só a organização põe gente nela. */
  reservada: boolean;
}

export interface Estado {
  aberto: boolean;
  total: number;
  mesas: MesaEstado[];
}

export interface Resultado {
  token: string;
  mesa: number;
  /** O CPF já tinha sido sorteado antes: a mesa é a mesma. */
  jaCadastrado: boolean;
}

export interface Participante {
  id: number;
  nome: string;
  cpf: string;
  mesa: number;
  criadoEm: string;
}

/** Tudo o que o painel da organização mostra. */
export interface DadosPainel extends Estado {
  participantes: Participante[];
}
