import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import pg from 'pg';
import { cpfValido, formatarCpf, limparNome, nomeValido, primeiroNome } from '../compartilhado/documento.ts';
import { CAPACIDADE, LUGARES, MESAS, NOMES_DAS_MESAS } from '../compartilhado/mesas.ts';
import { criarAtendente } from './app.ts';
import { bancoLocal } from './banco-local.ts';
import { bancoPostgres } from './banco.ts';
import { Sorteio } from './sorteio.ts';

/** CPF de teste com dígitos verificadores corretos. */
function cpf(n: number): string {
  const base = String(100_000_000 + n);
  const digito = (texto: string) => {
    let soma = 0;
    for (let i = 0; i < texto.length; i++) soma += Number(texto[i]) * (texto.length + 1 - i);
    return ((soma * 10) % 11) % 10;
  };
  const d1 = digito(base);
  return `${base}${d1}${digito(base + d1)}`;
}
const NOME = 'Maria Souza';
const ocupacao = async (s: Sorteio) => (await s.estado()).mesas.map((m) => m.ocupados);

// Por padrão, um Postgres na memória. Com TESTE_DATABASE_URL, um de verdade
// (ele é esvaziado!): é o que confere a trava com várias conexões ao mesmo tempo.
const url = process.env.TESTE_DATABASE_URL;
const banco = url ? bancoPostgres(new pg.Pool({ connectionString: url, max: 20 })) : await bancoLocal();
after(() => banco.fechar());

/** Um sorteio zerado, com o cadastro aberto e nenhuma mesa reservada. */
async function novo(): Promise<Sorteio> {
  await banco.consultar('DROP TABLE IF EXISTS participantes, config, erros_de_login');
  return new Sorteio(banco);
}

test('nome e CPF', () => {
  assert.ok(cpfValido('52998224725'));
  for (const ruim of ['52998224724', '11111111111', '123', '']) assert.ok(!cpfValido(ruim), ruim);
  for (const bom of ['Maria Souza', "José D'Ávila", 'Ana-Lu de Sá']) assert.ok(nomeValido(bom), bom);
  for (const ruim of ['Maria', '', '=SOMA(1) A', 'Ana 123', '-x y']) assert.ok(!nomeValido(ruim), ruim);
  assert.equal(limparNome('  Maria   Souza '), 'Maria Souza');
  assert.equal(primeiroNome(' Maria  Souza'), 'Maria');
  assert.equal(formatarCpf('52998224725'), '529.982.247-25');
  assert.equal(formatarCpf('5299'), '529.9');
});

test('12 mesas, cada uma com o seu nome', () => {
  assert.equal(MESAS, 12);
  assert.equal(CAPACIDADE, 96);
  assert.equal(new Set(NOMES_DAS_MESAS).size, 12);
});

test('as mesas enchem por igual, até 12 x 8, e ninguém entra depois', async () => {
  const s = await novo();
  for (let i = 0; i < CAPACIDADE; i++) {
    assert.equal(typeof (await s.sortear(NOME, cpf(i))), 'object');
    const n = await ocupacao(s);
    assert.ok(Math.max(...n) - Math.min(...n) <= 1, `desequilibrou na pessoa ${i + 1}: ${n}`);
  }
  assert.deepEqual(await ocupacao(s), Array(MESAS).fill(LUGARES));
  assert.equal(await s.sortear(NOME, cpf(999)), 'esgotado');
  assert.equal((await s.estado()).total, CAPACIDADE);
});

test('o sorteio é mesmo aleatório: a primeira pessoa cai em qualquer mesa', async () => {
  const s = await novo();
  const vistas = new Set<number>();
  for (let i = 0; i < 300; i++) {
    await s.zerar();
    const r = await s.sortear(NOME, cpf(1));
    if (typeof r === 'object') vistas.add(r.mesa);
  }
  assert.equal(vistas.size, MESAS);
});

test('todo mundo ao mesmo tempo: ninguém fica sem mesa nem divide lugar', async () => {
  const s = await novo();
  const todos = await Promise.all(Array.from({ length: CAPACIDADE + 10 }, (_, i) => s.sortear(NOME, cpf(i))));
  assert.equal(todos.filter((r) => typeof r === 'object').length, CAPACIDADE);
  assert.equal(todos.filter((r) => r === 'esgotado').length, 10);
  assert.deepEqual(await ocupacao(s), Array(MESAS).fill(LUGARES));
  // O mesmo CPF em vinte celulares ao mesmo tempo.
  await s.zerar();
  const mesmo = await Promise.all(Array.from({ length: 20 }, () => s.sortear(NOME, cpf(1))));
  assert.equal(new Set(mesmo.map((r) => typeof r === 'object' && r.mesa)).size, 1);
  assert.equal((await s.estado()).total, 1);
});

test('o mesmo CPF sempre volta para a mesma mesa, mesmo com o cadastro encerrado ou lotado', async () => {
  const s = await novo();
  const primeira = await s.sortear(NOME, cpf(1));
  assert.ok(typeof primeira === 'object' && !primeira.jaCadastrado);
  for (let i = 2; i <= CAPACIDADE; i++) await s.sortear(NOME, cpf(i));
  await s.abrir(false);
  const denovo = await s.sortear('Outro Nome', cpf(1));
  assert.ok(typeof denovo === 'object' && denovo.jaCadastrado);
  assert.equal(denovo.mesa, primeira.mesa);
  assert.equal(await s.sortear(NOME, cpf(999)), 'fechado');
});

test('remover devolve o lugar, e o próximo vai para ele', async () => {
  const s = await novo();
  for (let i = 0; i < CAPACIDADE; i++) await s.sortear(NOME, cpf(i));
  const alvo = (await s.participantes())[10];
  assert.ok(await s.remover(alvo.id));
  assert.ok(!(await s.remover(alvo.id)));
  const novato = await s.sortear(NOME, cpf(999));
  assert.ok(typeof novato === 'object');
  assert.equal(novato.mesa, alvo.mesa);
  assert.equal(await s.sortear(NOME, cpf(998)), 'esgotado');
});

test('mesa reservada fica fora do sorteio, e só a organização põe gente nela', async () => {
  const s = await novo();
  await s.reservar(5, true);
  for (let i = 0; i < CAPACIDADE - LUGARES; i++) assert.equal(typeof (await s.sortear(NOME, cpf(i))), 'object');
  assert.equal((await ocupacao(s))[4], 0);
  assert.equal(await s.sortear(NOME, cpf(500)), 'esgotado');
  assert.equal(await s.adicionar(NOME, cpf(500), null), 'esgotado');
  assert.deepEqual(await s.adicionar(NOME, cpf(500), 5), { mesa: 5 });
  await s.reservar(5, false);
  const r = await s.sortear(NOME, cpf(501));
  assert.ok(typeof r === 'object' && r.mesa === 5);
});

test('adicionar à mão vale com o cadastro encerrado, e respeita CPF e mesa cheia', async () => {
  const s = await novo();
  await s.abrir(false);
  for (let i = 0; i < LUGARES; i++) assert.deepEqual(await s.adicionar(NOME, cpf(i), 3), { mesa: 3 });
  assert.equal(await s.adicionar(NOME, cpf(0), 4), 'repetido');
  assert.equal(await s.adicionar(NOME, cpf(50), 3), 'mesa-cheia');
  const sorteada = await s.adicionar(NOME, cpf(50), null);
  assert.ok(typeof sorteada === 'object' && sorteada.mesa !== 3);
});

test('corrigir o nome, mudar de mesa e trocar com alguém de uma mesa cheia', async () => {
  const s = await novo();
  for (let i = 0; i < LUGARES; i++) await s.adicionar(NOME, cpf(i), 1);
  await s.adicionar('Ana Lima', cpf(20), 2);
  const achar = async (c: string) => (await s.participantes()).find((p) => p.cpf === c)!;
  const ana = await achar(cpf(20));
  const cheio = await achar(cpf(0));

  assert.equal(await s.alterar(ana.id, { nome: 'Ana Lima Reis', mesa: 1, trocarCom: null }), 'mesa-cheia');
  assert.equal((await achar(cpf(20))).nome, 'Ana Lima', 'recusou, então não muda nada');

  assert.equal(await s.alterar(ana.id, { nome: 'Ana Lima Reis', mesa: 1, trocarCom: cheio.id }), true);
  assert.deepEqual([(await achar(cpf(20))).mesa, (await achar(cpf(20))).nome, (await achar(cpf(0))).mesa], [1, 'Ana Lima Reis', 2]);
  assert.deepEqual((await ocupacao(s)).slice(0, 2), [LUGARES, 1]);

  assert.equal(await s.alterar(cheio.id, { nome: NOME, mesa: 7, trocarCom: null }), true);
  assert.equal((await achar(cpf(0))).mesa, 7);
  // Quem cederia o lugar já não está naquela mesa, ou a pessoa foi removida.
  assert.equal(await s.alterar(ana.id, { nome: NOME, mesa: 2, trocarCom: cheio.id }), 'nao-achado');
  assert.equal(await s.alterar(99999, { nome: NOME, mesa: 2, trocarCom: null }), 'nao-achado');
});

test('servidor: só a senha abre o painel, e nada de dado pessoal fica fora dele', async (t) => {
  const sorteio = await novo();
  const app = createServer(criarAtendente({ sorteio, senha: 'senha-de-teste' }));
  await new Promise<void>((ok) => app.listen(0, '127.0.0.1', ok));
  t.after(() => app.close());
  const base = `http://127.0.0.1:${(app.address() as AddressInfo).port}`;
  const enviar = (metodo: string, caminho: string, corpo: unknown, cookie = '') =>
    fetch(base + caminho, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(corpo) });

  const sorteada = await enviar('POST', '/api/sorteio', { cpf: formatarCpf(cpf(1)), nome: NOME });
  const { token, mesa } = (await sorteada.json()) as { token: string; mesa: number };
  assert.deepEqual(await (await enviar('POST', '/api/minha-mesa', { token })).json(), { mesa });
  assert.equal((await enviar('POST', '/api/minha-mesa', { token: 'x' })).status, 404);
  assert.equal((await enviar('POST', '/api/sorteio', { cpf: '111', nome: NOME })).status, 422);
  assert.equal((await enviar('POST', '/api/sorteio', { cpf: cpf(500), nome: 'Maria' })).status, 422);

  const publico = (await (await fetch(base + '/api/estado')).json()) as { mesas: object[] };
  assert.deepEqual(Object.keys(publico).sort(), ['aberto', 'mesas', 'total']);
  assert.deepEqual(Object.keys(publico.mesas[0]).sort(), ['mesa', 'ocupados', 'reservada']);

  const fechadas: [string, string, unknown][] = [
    ['POST', '/api/participantes', { nome: NOME, cpf: cpf(2) }],
    ['PATCH', '/api/participantes/1', { nome: NOME, mesa: 1 }],
    ['DELETE', '/api/participantes/1', {}],
    ['PUT', '/api/cadastro', { aberto: false }],
    ['PUT', '/api/mesas/1', { reservada: true }],
    ['POST', '/api/zerar', { confirmacao: 'ZERAR' }],
  ];
  for (const [metodo, caminho, corpo] of fechadas) assert.equal((await enviar(metodo, caminho, corpo)).status, 401, caminho);
  for (const caminho of ['/api/painel', '/api/participantes.csv']) {
    assert.equal((await fetch(base + caminho)).status, 401, caminho);
    assert.equal((await fetch(base + caminho, { headers: { cookie: 'confra_sessao=9999999999999.abc' } })).status, 401);
  }
  assert.equal((await sorteio.estado()).total, 1);

  assert.equal((await enviar('POST', '/api/entrar', { senha: 'errada' })).status, 401);
  const entrou = await enviar('POST', '/api/entrar', { senha: 'senha-de-teste' });
  const cookie = entrou.headers.get('set-cookie')!.split(';')[0];
  const painel = async () =>
    (await (await fetch(base + '/api/painel', { headers: { cookie } })).json()) as {
      total: number;
      participantes: { id: number; cpf: string; mesa: number }[];
    };

  assert.equal((await enviar('POST', '/api/participantes', { nome: 'Ana Lima', cpf: cpf(2), mesa: 1 }, cookie)).status, 200);
  const repetido = await enviar('POST', '/api/participantes', { nome: 'Ana Lima', cpf: cpf(2), mesa: 1 }, cookie);
  assert.equal(repetido.status, 409);
  assert.equal(((await repetido.json()) as { mensagem: string }).mensagem, 'Este CPF já tem mesa.');
  for (const errada of [0, 13, 1.5, 'x']) {
    assert.equal((await enviar('POST', '/api/participantes', { nome: NOME, cpf: cpf(3), mesa: errada }, cookie)).status, 422);
  }
  const ana = (await painel()).participantes.find((p) => p.cpf === cpf(2))!;
  assert.equal((await enviar('PATCH', `/api/participantes/${ana.id}`, { nome: 'Ana Reis', mesa: 12 }, cookie)).status, 200);
  assert.equal((await painel()).participantes.find((p) => p.id === ana.id)!.mesa, 12);
  assert.equal((await enviar('PUT', '/api/mesas/12', { reservada: true }, cookie)).status, 200);
  assert.equal((await enviar('PUT', '/api/mesas/13', { reservada: true }, cookie)).status, 422);

  const planilha = await (await fetch(base + '/api/participantes.csv', { headers: { cookie } })).text();
  assert.equal(planilha.trim().split('\r\n').length, 3);
  assert.match(planilha, /\r\n12;CRM Ativa;Ana Reis;\d{3}\./);

  assert.equal((await enviar('DELETE', `/api/participantes/${ana.id}`, {}, cookie)).status, 200);
  assert.equal((await painel()).total, 1);
  assert.equal((await enviar('POST', '/api/zerar', { confirmacao: 'nao' }, cookie)).status, 400);
  assert.equal((await enviar('POST', '/api/zerar', { confirmacao: 'ZERAR' }, cookie)).status, 200);
  assert.equal((await painel()).total, 0);

  for (let i = 0; i < 10; i++) await enviar('POST', '/api/entrar', { senha: 'errada' });
  assert.equal((await enviar('POST', '/api/entrar', { senha: 'senha-de-teste' })).status, 429);
});
