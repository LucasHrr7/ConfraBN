import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { cpfValido, formatarCpf, limparNome, nomeValido, soDigitos } from '../compartilhado/documento.ts';
import { MESAS, nomeDaMesa } from '../compartilhado/mesas.ts';
import type { DadosPainel, Participante } from '../compartilhado/mesas.ts';
import { cabecalhosDeSeguranca } from './csp.ts';
import type { RecusaPainel, Sorteio } from './sorteio.ts';

interface Opcoes {
  sorteio: Sorteio;
  senha: string;
  /** Pasta do site já montado (npm run build). Na Vercel não há: quem serve o site é ela. */
  site?: string;
  /** Endereço do Painel Benenutri, se ele for abrir este sistema numa aba. */
  painelOrigem?: string;
}

class Falha extends Error {
  status: number;
  codigo: string;
  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const COOKIE = 'confra_sessao';
const ERROS_DE_LOGIN = 10; // a cada 5 minutos, por IP
const DURACAO_SESSAO = 12 * 60 * 60; // segundos

/** Recusas do painel, com a frase que a organização lê. */
const RECUSAS: Record<RecusaPainel, string> = {
  esgotado: 'Não há lugar livre nas mesas do sorteio.',
  repetido: 'Este CPF já tem mesa.',
  'mesa-cheia': 'Esta mesa está cheia. Escolha outra.',
  'nao-achado': 'A lista mudou enquanto você editava. Confira e tente de novo.',
};

/** Atende os pedidos: a API e, fora da Vercel, também as páginas. */
export function criarAtendente({ sorteio, senha, site, painelOrigem }: Opcoes): RequestListener {
  const arquivos = carregarSite(site);
  // A festa inteira sai pelo mesmo Wi-Fi, ou seja, pelo mesmo IP: o limite do
  // sorteio é folgado de propósito. O do login é curto, conta só os erros e
  // fica no banco.
  const limiteSorteio = criarLimite(300, 60_000);

  const cabecalhos = cabecalhosDeSeguranca(painelOrigem);

  // A senha entra na chave: trocar a senha derruba as sessões abertas.
  const assinar = async (validade: number) =>
    createHmac('sha256', `${await sorteio.segredo()}:${senha}`).update(String(validade)).digest('hex');

  const autenticado = async (req: IncomingMessage) => {
    const cookie = req.headers.cookie?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
    const [validade, assinatura] = cookie?.slice(COOKIE.length + 1).split('.') ?? [];
    if (!validade || !assinatura || !(Number(validade) > Date.now())) return false;
    return iguais(assinatura, await assinar(Number(validade)));
  };

  const exigirLogin = async (req: IncomingMessage) => {
    if (!(await autenticado(req))) throw new Falha(401, 'sem-sessao', 'Entre com a senha da organização.');
  };

  const dadosDoPainel = async (): Promise<DadosPainel> => {
    const [estado, participantes] = await Promise.all([sorteio.estado(), sorteio.participantes()]);
    return { ...estado, participantes };
  };

  const gravarCookie = (req: IncomingMessage, res: ServerResponse, valor: string, idade: number) => {
    const seguro = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${COOKIE}=${valor}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${idade}${seguro}`);
  };

  async function api(req: IncomingMessage, res: ServerResponse, caminho: string): Promise<void> {
    const rota = `${req.method} ${caminho}`;

    switch (rota) {
      // ── público ──
      case 'GET /api/estado':
        return json(res, 200, await sorteio.estado());

      case 'POST /api/sorteio': {
        if (!limiteSorteio(ipDe(req))) {
          throw new Falha(429, 'muitas', 'Muita gente ao mesmo tempo. Tente de novo em um minuto.');
        }
        const corpo = await lerJson(req);
        const resultado = await sorteio.sortear(lerNome(corpo), lerCpf(corpo));
        if (resultado === 'fechado') throw new Falha(409, 'fechado', 'O cadastro está encerrado no momento.');
        if (resultado === 'esgotado') throw new Falha(409, 'esgotado', 'Todos os lugares já foram sorteados.');
        return json(res, 200, resultado);
      }

      case 'POST /api/minha-mesa': {
        const corpo = await lerJson(req);
        const mesa = await sorteio.mesaDoToken(String(corpo.token ?? ''));
        if (mesa === null) throw new Falha(404, 'sem-mesa', 'Mesa não encontrada.');
        return json(res, 200, { mesa });
      }

      // ── sessão da organização ──
      case 'GET /api/sessao':
        return json(res, 200, { autenticado: await autenticado(req) });

      case 'POST /api/entrar': {
        const corpo = await lerJson(req);
        const ip = ipDe(req);
        if ((await sorteio.errosDeLogin(ip)) >= ERROS_DE_LOGIN) throw new Falha(429, 'muitas', 'Muitas tentativas. Espere alguns minutos.');
        if (!iguais(String(corpo.senha ?? ''), senha)) {
          await sorteio.registrarErroDeLogin(ip);
          throw new Falha(401, 'senha', 'Senha incorreta.');
        }
        const validade = Date.now() + DURACAO_SESSAO * 1000;
        gravarCookie(req, res, `${validade}.${await assinar(validade)}`, DURACAO_SESSAO);
        return json(res, 200, { autenticado: true });
      }

      case 'POST /api/sair':
        gravarCookie(req, res, '', 0);
        return json(res, 200, { autenticado: false });

      // ── organização ──
      case 'GET /api/painel':
        await exigirLogin(req);
        return json(res, 200, await dadosDoPainel());

      case 'POST /api/participantes': {
        await exigirLogin(req);
        const corpo = await lerJson(req);
        const mesa = corpo.mesa == null ? null : lerMesa(corpo.mesa);
        aceitar(await sorteio.adicionar(lerNome(corpo), lerCpf(corpo), mesa));
        return json(res, 200, await dadosDoPainel());
      }

      case 'GET /api/participantes.csv': {
        await exigirLogin(req);
        const planilha = csv(await sorteio.participantes());
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="mesas-confra.csv"',
          'Cache-Control': 'no-store',
        });
        res.end(planilha);
        return;
      }

      case 'PUT /api/cadastro': {
        await exigirLogin(req);
        const corpo = await lerJson(req);
        if (typeof corpo.aberto !== 'boolean') throw new Falha(400, 'pedido', 'Pedido inválido.');
        await sorteio.abrir(corpo.aberto);
        return json(res, 200, await dadosDoPainel());
      }

      case 'POST /api/zerar': {
        await exigirLogin(req);
        const corpo = await lerJson(req);
        if (corpo.confirmacao !== 'ZERAR') throw new Falha(400, 'confirmacao', 'Digite ZERAR para confirmar.');
        await sorteio.zerar();
        return json(res, 200, await dadosDoPainel());
      }
    }

    const pessoa = /^(PATCH|DELETE) \/api\/participantes\/(\d{1,9})$/.exec(rota);
    if (pessoa) {
      await exigirLogin(req);
      const id = Number(pessoa[2]);
      if (pessoa[1] === 'DELETE') {
        aceitar((await sorteio.remover(id)) || 'nao-achado');
      } else {
        const corpo = await lerJson(req);
        const trocarCom = corpo.trocarCom == null ? null : Number(corpo.trocarCom);
        if (trocarCom !== null && !Number.isSafeInteger(trocarCom)) throw new Falha(400, 'pedido', 'Pedido inválido.');
        aceitar(await sorteio.alterar(id, { nome: lerNome(corpo), mesa: lerMesa(corpo.mesa), trocarCom }));
      }
      return json(res, 200, await dadosDoPainel());
    }

    const daMesa = /^PUT \/api\/mesas\/(\d{1,3})$/.exec(rota);
    if (daMesa) {
      await exigirLogin(req);
      const corpo = await lerJson(req);
      if (typeof corpo.reservada !== 'boolean') throw new Falha(400, 'pedido', 'Pedido inválido.');
      await sorteio.reservar(lerMesa(Number(daMesa[1])), corpo.reservada);
      return json(res, 200, await dadosDoPainel());
    }

    throw new Falha(404, 'rota', 'Endereço não encontrado.');
  }

  function pagina(req: IncomingMessage, res: ServerResponse, caminho: string) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Falha(405, 'metodo', 'Método não aceito.');
    // Endereço com extensão é arquivo; o resto é tela do React.
    const arquivo = arquivos.get(caminho) ?? (extname(caminho) ? undefined : arquivos.get('/index.html'));
    if (!arquivo) throw new Falha(404, 'arquivo', 'Arquivo não encontrado.');
    const comprime = arquivo.gzip && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    const dados = comprime && arquivo.gzip ? arquivo.gzip : arquivo.dados;
    res.writeHead(200, {
      'Content-Type': arquivo.tipo,
      'Content-Length': dados.length,
      ...(comprime ? { 'Content-Encoding': 'gzip' } : {}),
      Vary: 'Accept-Encoding',
      // Em /assets o nome muda quando o conteúdo muda; o resto revalida.
      'Cache-Control': caminho.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : dados);
  }

  return (req, res) => {
    for (const [nome, valor] of Object.entries(cabecalhos)) res.setHeader(nome, valor);

    const caminho = (req.url ?? '/').split('?')[0];
    const atender = async () => (caminho.startsWith('/api/') ? api(req, res, caminho) : pagina(req, res, caminho));

    atender().catch((erro: unknown) => {
      if (res.headersSent) return void res.destroy();
      if (erro instanceof Falha) return json(res, erro.status, { erro: erro.codigo, mensagem: erro.message });
      console.error(erro);
      json(res, 500, { erro: 'interno', mensagem: 'Algo deu errado. Tente de novo.' });
    });
  };
}

// ── o que chega de fora ────────────────────────────────────────────────────

function lerNome(corpo: Record<string, unknown>): string {
  const nome = limparNome(String(corpo.nome ?? ''));
  if (!nomeValido(nome)) throw new Falha(422, 'nome', 'Informe nome e sobrenome.');
  return nome;
}

function lerCpf(corpo: Record<string, unknown>): string {
  const cpf = soDigitos(String(corpo.cpf ?? ''));
  if (!cpfValido(cpf)) throw new Falha(422, 'cpf', 'Confira o CPF: os números não batem.');
  return cpf;
}

function lerMesa(valor: unknown): number {
  const mesa = Number(valor);
  if (!Number.isInteger(mesa) || mesa < 1 || mesa > MESAS) throw new Falha(422, 'mesa', 'Escolha uma mesa.');
  return mesa;
}

function aceitar(resultado: RecusaPainel | { mesa: number } | true): void {
  if (typeof resultado === 'string') throw new Falha(409, resultado, RECUSAS[resultado]);
}

// ── miudezas ───────────────────────────────────────────────────────────────

function json(res: ServerResponse, status: number, corpo: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(corpo));
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new Falha(415, 'tipo', 'Pedido inválido.');
  let tamanho = 0;
  const partes: Buffer[] = [];
  for await (const parte of req) {
    tamanho += parte.length;
    if (tamanho > 4096) throw new Falha(413, 'tamanho', 'Pedido grande demais.');
    partes.push(parte);
  }
  try {
    const corpo: unknown = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (corpo && typeof corpo === 'object') return corpo as Record<string, unknown>;
  } catch {
    /* cai na recusa abaixo */
  }
  throw new Falha(400, 'json', 'Pedido inválido.');
}

/** Compara sem vazar, pelo tempo, quanto do texto acertou. */
function iguais(a: string, b: string): boolean {
  const resumo = (texto: string) => createHash('sha256').update(texto).digest();
  return timingSafeEqual(resumo(a), resumo(b));
}

/** Na Vercel é ela quem diz o IP; fora, só vale o que vem de um proxy da própria rede. */
function ipDe(req: IncomingMessage): string {
  if (process.env.VERCEL) return String(req.headers['x-real-ip'] ?? '');
  const direto = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '');
  const interno = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$)/.test(direto);
  const encaminhado = String(req.headers['x-forwarded-for'] ?? '').split(',').pop()?.trim();
  return interno && encaminhado ? encaminhado : direto;
}

/** Devolve false quando o IP passou do limite. */
function criarLimite(maximo: number, janela: number) {
  const vistos = new Map<string, { inicio: number; n: number }>();
  return (ip: string): boolean => {
    const agora = Date.now();
    if (vistos.size > 5000) vistos.clear();
    let atual = vistos.get(ip);
    if (!atual || agora - atual.inicio > janela) vistos.set(ip, (atual = { inicio: agora, n: 0 }));
    if (atual.n >= maximo) return false;
    atual.n++;
    return true;
  };
}

/** O site inteiro em memória, por endereço: nenhum caminho de arquivo vem de fora. */
function carregarSite(pasta?: string) {
  const arquivos = new Map<string, { tipo: string; dados: Buffer; gzip?: Buffer }>();
  if (!pasta || !existsSync(pasta)) return arquivos;
  for (const nome of readdirSync(pasta, { recursive: true, encoding: 'utf8' })) {
    const inteiro = join(pasta, nome);
    if (!statSync(inteiro).isFile()) continue;
    const endereco = '/' + relative(pasta, inteiro).replaceAll('\\', '/');
    const dados = readFileSync(inteiro);
    const arquivo = {
      tipo: TIPOS[extname(nome)] ?? 'application/octet-stream',
      dados,
      // Um terço do tamanho no 4G da festa; imagem e fonte já vêm comprimidas.
      gzip: /\.(html|js|css|svg)$/.test(nome) ? gzipSync(dados) : undefined,
    };
    arquivos.set(endereco, arquivo);
    if (endereco === '/index.html') arquivos.set('/', arquivo);
  }
  return arquivos;
}

function csv(participantes: Participante[]): string {
  const hora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
  const linhas = participantes
    .sort((a, b) => a.mesa - b.mesa || a.id - b.id)
    .map((p) =>
      [p.mesa, nomeDaMesa(p.mesa), p.nome, formatarCpf(p.cpf), hora.format(new Date(p.criadoEm))].join(';'),
    );
  // O BOM e o ponto e vírgula são o que faz o Excel abrir certo com duplo clique.
  return '﻿' + ['Mesa;Nome da mesa;Nome;CPF;Cadastro', ...linhas].join('\r\n') + '\r\n';
}
