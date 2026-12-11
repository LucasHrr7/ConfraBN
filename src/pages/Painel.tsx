// Painel da organização: acompanhar as mesas, pôr, mudar e tirar gente, reservar
// mesa, abrir e encerrar o cadastro, baixar a lista e zerar depois dos testes.
import * as React from 'react';
import { Download, LogOut, Monitor, Pencil, Printer, UserPlus } from 'lucide-react';

import { BotaoGrande, CampoGrande, CartaoLogin, GradeMesas, LayoutPainel, MesaBotao } from '@/components/confra';
import {
  GrupoOpcoes,
  Opcao,
  PilhaCampos,
  PilhaFormulario,
  RodapeDialogo,
  SoNoCelular,
  TdLargo,
  ThLargo,
} from '@/components/painel';
import { MonogramLoader } from '@/components/Logo';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FilterChip,
  GradeKpi,
  IconButton,
  Kpi,
  PageHeader,
  Panel,
  PanelHeader,
  RowTitle,
  SearchInput,
  Status,
  Table,
  Td,
  Th,
  Toolbar,
  Tr,
} from '@/components/page';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useRepetir } from '@/hooks/useRepetir';
import { api, ErroApi, mensagemDe } from '@/lib/api';
import { formatarCpf, mascararCpf, soDigitos } from '../../compartilhado/documento.ts';
import {
  CAPACIDADE,
  LUGARES,
  MESAS,
  nomeDaMesa,
  type DadosPainel,
  type MesaEstado,
  type Participante,
} from '../../compartilhado/mesas.ts';

export default function Painel() {
  const [autenticado, setAutenticado] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    api.sessao().then(
      (s) => setAutenticado(s.autenticado),
      () => setAutenticado(false),
    );
  }, []);

  if (autenticado === null) return <MonogramLoader rotulo="Abrindo o painel" className="min-h-dvh" />;
  if (!autenticado) return <Login onEntrar={() => setAutenticado(true)} />;
  return <Organizacao onSair={() => setAutenticado(false)} />;
}

function Login({ onEntrar }: { onEntrar: () => void }) {
  const [senha, setSenha] = React.useState('');
  const [erro, setErro] = React.useState('');
  const [enviando, setEnviando] = React.useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      await api.entrar(senha);
      onEntrar();
    } catch (falha) {
      setErro(mensagemDe(falha));
      setEnviando(false);
    }
  }

  return (
    <CartaoLogin titulo="Painel da organização" texto="Entre com a senha da organização da confra.">
      <form onSubmit={entrar} className="flex flex-col gap-5">
        <CampoGrande
          id="senha"
          label="Senha"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={senha}
          erro={erro}
          onChange={(e) => {
            setSenha(e.target.value);
            setErro('');
          }}
        />
        <BotaoGrande type="submit" disabled={enviando || !senha}>
          Entrar
        </BotaoGrande>
      </form>
    </CartaoLogin>
  );
}

/** Faz e devolve a frase do erro, ou null se deu certo. */
type Fazer = (acao: () => Promise<DadosPainel>) => Promise<string | null>;

function Organizacao({ onSair }: { onSair: () => void }) {
  const [dados, setDados] = React.useState<DadosPainel | null>(null);
  const [erro, setErro] = React.useState('');
  const [busca, setBusca] = React.useState('');
  const [mesa, setMesa] = React.useState<number | null>(null);
  const [dialogo, setDialogo] = React.useState<'adicionar' | 'editar' | 'remover' | 'zerar' | null>(null);
  // À parte do diálogo: o nome da pessoa continua na tela enquanto ele fecha.
  const [pessoa, setPessoa] = React.useState<Participante | null>(null);

  const fazer: Fazer = async (acao) => {
    try {
      setDados(await acao());
      setErro('');
      return null;
    } catch (falha) {
      if (falha instanceof ErroApi && falha.codigo === 'sem-sessao') onSair();
      return mensagemDe(falha);
    }
  };

  /** Para o que não tem diálogo: o erro aparece no alto da tela. */
  async function fazerJa(acao: () => Promise<DadosPainel>) {
    setErro((await fazer(acao)) ?? '');
  }

  useRepetir(() => void fazerJa(api.painel), 4000);

  if (!dados) {
    return erro ? <Alert tone="error">{erro}</Alert> : <MonogramLoader rotulo="Carregando as mesas" className="min-h-dvh" />;
  }

  const { participantes, mesas } = dados;
  const digitos = soDigitos(busca);
  const texto = semAcento(busca.trim());
  const visiveis = participantes.filter(
    (p) =>
      (mesa === null || p.mesa === mesa) &&
      (!texto || semAcento(p.nome).includes(texto) || (digitos !== '' && p.cpf.includes(digitos))),
  );
  const completas = mesas.filter((m) => m.ocupados >= LUGARES).length;
  const livres = (quais: MesaEstado[]) => quais.reduce((soma, m) => soma + LUGARES - m.ocupados, 0);
  const guardados = livres(mesas.filter((m) => m.reservada));
  const daMesa = mesas.find((m) => m.mesa === mesa);
  const fechar = () => setDialogo(null);

  return (
    <LayoutPainel
      acoes={
        <>
          <ThemeToggle />
          <IconButton label="Sair" tone="danger" onClick={() => void api.sair().then(onSair, (falha) => setErro(mensagemDe(falha)))}>
            <LogOut aria-hidden />
          </IconButton>
        </>
      }
    >
      <PageHeader
        module="Confraternização"
        title="Mesas da confra"
        meta={
          dados.aberto ? (
            <Status tone="live">Cadastro aberto: quem lê o QR é sorteado</Status>
          ) : (
            <Status tone="off">Cadastro encerrado: quem lê o QR só consulta</Status>
          )
        }
        actions={
          <>
            <Button variant="primary" onClick={() => setDialogo('adicionar')}>
              <UserPlus aria-hidden />
              Adicionar pessoa
            </Button>
            <Button onClick={() => void fazerJa(() => api.abrirCadastro(!dados.aberto))}>
              {dados.aberto ? 'Encerrar cadastro' : 'Abrir cadastro'}
            </Button>
            <Button asChild>
              <a href="/telao" target="_blank" rel="noreferrer">
                <Monitor aria-hidden />
                Telão
              </a>
            </Button>
            <Button asChild>
              <a href="/cartaz" target="_blank" rel="noreferrer">
                <Printer aria-hidden />
                Cartaz
              </a>
            </Button>
          </>
        }
      />

      {erro ? <Alert tone="error">{erro}</Alert> : null}

      <GradeKpi>
        <Kpi rotulo="Com mesa" valor={dados.total} hint={`de ${CAPACIDADE} lugares`} />
        <Kpi
          rotulo="Lugares livres"
          valor={CAPACIDADE - dados.total - guardados}
          hint={guardados > 0 ? `mais ${guardados} em mesa reservada` : 'para o sorteio'}
        />
        <Kpi rotulo="Mesas completas" valor={completas} hint={`de ${MESAS} mesas`} />
        <Kpi
          rotulo="Ocupação"
          valor={`${Math.round((dados.total / CAPACIDADE) * 100)}%`}
          hint="do salão"
        />
      </GradeKpi>

      <Panel>
        {daMesa ? (
          <PanelHeader
            title={`Mesa ${daMesa.mesa}, ${nomeDaMesa(daMesa.mesa)}`}
            hint={
              daMesa.reservada
                ? 'Reservada: só você põe gente nela.'
                : `${daMesa.ocupados} de ${LUGARES} lugares ocupados. As pessoas estão na lista abaixo.`
            }
          >
            <Button
              size="sm"
              onClick={() => void fazerJa(() => api.reservarMesa(daMesa.mesa, !daMesa.reservada))}
            >
              {daMesa.reservada ? 'Devolver ao sorteio' : 'Reservar mesa'}
            </Button>
          </PanelHeader>
        ) : (
          <PanelHeader title="Mesas" hint="Toque numa mesa para ver quem está nela ou reservá-la." />
        )}
        <GradeMesas>
          {mesas.map((m) => (
            <MesaBotao
              key={m.mesa}
              {...m}
              ativa={mesa === m.mesa}
              onClick={() => setMesa(mesa === m.mesa ? null : m.mesa)}
            />
          ))}
        </GradeMesas>
      </Panel>

      <Panel>
        <PanelHeader title="Participantes">
          <Button variant="ghost" size="sm" disabled={dados.total === 0} onClick={() => setDialogo('zerar')}>
            Zerar sorteio
          </Button>
          <Button size="sm" asChild>
            <a href="/api/participantes.csv" download>
              <Download aria-hidden />
              Baixar lista
            </a>
          </Button>
        </PanelHeader>
        <Toolbar>
          <SearchInput
            aria-label="Buscar por nome ou CPF"
            placeholder="Nome ou CPF"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          {mesa !== null ? <FilterChip label="Mesa" value={`${mesa}, ${nomeDaMesa(mesa)}`} onClear={() => setMesa(null)} /> : null}
        </Toolbar>
        {visiveis.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Nome</Th>
                <ThLargo>Mesa</ThLargo>
                <ThLargo>CPF</ThLargo>
                <ThLargo>Sorteado às</ThLargo>
                <Th numeric>Ações</Th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    <RowTitle>{p.nome}</RowTitle>
                    <SoNoCelular>
                      Mesa {p.mesa}, {nomeDaMesa(p.mesa)}
                    </SoNoCelular>
                  </Td>
                  <TdLargo>
                    {p.mesa}, {nomeDaMesa(p.mesa)}
                  </TdLargo>
                  <TdLargo>{mascararCpf(p.cpf)}</TdLargo>
                  <TdLargo>{hora(p.criadoEm)}</TdLargo>
                  <Td numeric>
                    <IconButton
                      label={`Editar ${p.nome}`}
                      onClick={() => {
                        setPessoa(p);
                        setDialogo('editar');
                      }}
                    >
                      <Pencil aria-hidden />
                    </IconButton>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : dados.total === 0 ? (
          <EmptyState title="Ninguém sorteado ainda" hint="Abra o telão ou imprima o cartaz: o QR leva direto ao sorteio." />
        ) : (
          <EmptyState
            title="Ninguém encontrado"
            action={
              <Button
                onClick={() => {
                  setBusca('');
                  setMesa(null);
                }}
              >
                Limpar busca
              </Button>
            }
          />
        )}
      </Panel>

      <Adicionar aberto={dialogo === 'adicionar'} mesas={mesas} fazer={fazer} onFechar={fechar} />

      <Editar
        aberto={dialogo === 'editar'}
        pessoa={pessoa}
        mesas={mesas}
        participantes={participantes}
        fazer={fazer}
        onFechar={fechar}
        onRemover={() => setDialogo('remover')}
      />

      <Dialog open={dialogo === 'remover'} onOpenChange={(a) => !a && fechar()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tirar da confra?</DialogTitle>
            <DialogDescription>
              {pessoa
                ? `${pessoa.nome} sai da mesa ${pessoa.mesa}, ${nomeDaMesa(pessoa.mesa)}, e o lugar volta para o sorteio.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={fechar}>Cancelar</Button>
            <Button
              variant="danger"
              onClick={() => {
                fechar();
                if (pessoa) void fazerJa(() => api.remover(pessoa.id));
              }}
            >
              Tirar da confra
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Zerar
        aberto={dialogo === 'zerar'}
        total={dados.total}
        onFechar={fechar}
        onZerar={() => {
          fechar();
          setMesa(null);
          setBusca('');
          void fazerJa(api.zerar);
        }}
      />
    </LayoutPainel>
  );
}

// ── Adicionar e editar ─────────────────────────────────────────────────────

interface PropsDialogo {
  aberto: boolean;
  mesas: MesaEstado[];
  fazer: Fazer;
  onFechar: () => void;
}

/** O conteúdo só existe com o diálogo aberto: cada vez que abre, começa do zero. */
function Adicionar({ aberto, ...props }: PropsDialogo) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && props.onFechar()}>
      <DialogContent>
        <FormularioAdicionar {...props} />
      </DialogContent>
    </Dialog>
  );
}

function FormularioAdicionar({ mesas, fazer, onFechar }: Omit<PropsDialogo, 'aberto'>) {
  const [nome, setNome] = React.useState('');
  const [cpf, setCpf] = React.useState('');
  const [mesa, setMesa] = React.useState<number | null>(null);
  const [adicionada, setAdicionada] = React.useState<Participante | null>(null);
  const { erro, salvando, salvar } = useSalvar(fazer);

  async function adicionar() {
    const dados = await api.adicionar(nome, soDigitos(cpf), mesa);
    setAdicionada(dados.participantes.find((p) => p.cpf === soDigitos(cpf)) ?? null);
    return dados;
  }

  function outra() {
    setNome('');
    setCpf('');
    setMesa(null);
    setAdicionada(null);
  }

  if (adicionada) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>
            Mesa {adicionada.mesa}, {nomeDaMesa(adicionada.mesa)}
          </DialogTitle>
          <DialogDescription>{adicionada.nome} já tem lugar nesta mesa.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={outra}>Adicionar outra</Button>
          <Button variant="primary" onClick={onFechar}>
            Pronto
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <PilhaFormulario onSubmit={salvar(adicionar)}>
      <DialogHeader>
        <DialogTitle>Adicionar pessoa</DialogTitle>
        <DialogDescription>Para quem veio sem celular. Vale mesmo com o cadastro encerrado.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <PilhaCampos>
          <CampoGrande
            id="adicionar-nome"
            label="Nome"
            placeholder="Nome e sobrenome"
            autoComplete="off"
            autoCapitalize="words"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <CampoGrande
            id="adicionar-cpf"
            label="CPF"
            placeholder="000.000.000-00"
            inputMode="numeric"
            autoComplete="off"
            value={cpf}
            onChange={(e) => setCpf(formatarCpf(e.target.value))}
          />
          <EscolhaMesa mesas={mesas} valor={mesa} onEscolher={setMesa} sortear bloquearCheias />
        </PilhaCampos>
      </DialogBody>
      <RodapeDialogo erro={erro}>
        <Button onClick={onFechar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={salvando}>
          {mesa === null ? 'Sortear mesa' : 'Adicionar'}
        </Button>
      </RodapeDialogo>
    </PilhaFormulario>
  );
}

interface PropsEditar extends PropsDialogo {
  pessoa: Participante | null;
  participantes: Participante[];
  onRemover: () => void;
}

function Editar({ aberto, pessoa, ...props }: PropsEditar) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && props.onFechar()}>
      {/* Sem focar o nome: no celular o teclado abriria por cima das mesas. */}
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        {pessoa ? <FormularioEditar pessoa={pessoa} {...props} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function FormularioEditar({
  pessoa,
  mesas,
  participantes,
  fazer,
  onFechar,
  onRemover,
}: Omit<PropsEditar, 'aberto' | 'pessoa'> & { pessoa: Participante }) {
  const [nome, setNome] = React.useState(pessoa.nome);
  const [mesa, setMesa] = React.useState(pessoa.mesa);
  const [trocarCom, setTrocarCom] = React.useState<number | null>(null);
  const { erro, salvando, salvar } = useSalvar(fazer, onFechar);

  const ocupantes = participantes.filter((p) => p.mesa === mesa);
  // Mesa cheia só recebe quem trocar de lugar com alguém dela.
  const precisaTrocar = mesa !== pessoa.mesa && ocupantes.length >= LUGARES;
  const quemCede = precisaTrocar ? trocarCom : null;

  return (
    <PilhaFormulario onSubmit={salvar(() => api.alterar(pessoa.id, { nome, mesa, trocarCom: quemCede }))}>
      <DialogHeader>
        <DialogTitle>Editar pessoa</DialogTitle>
        <DialogDescription>
          CPF {mascararCpf(pessoa.cpf)}, na mesa {pessoa.mesa}, {nomeDaMesa(pessoa.mesa)}.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <PilhaCampos>
          <CampoGrande
            id="editar-nome"
            label="Nome"
            autoComplete="off"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <EscolhaMesa
            mesas={mesas}
            valor={mesa}
            onEscolher={(m) => {
              if (m !== null) setMesa(m);
              setTrocarCom(null);
            }}
          />
          {precisaTrocar ? (
            <GrupoOpcoes
              legenda="Trocar com quem?"
              ajuda={`A mesa ${mesa} está cheia. Quem você escolher vai para a mesa ${pessoa.mesa}.`}
            >
              {ocupantes.map((p) => (
                <Opcao
                  key={p.id}
                  name="trocar"
                  titulo={p.nome}
                  checked={trocarCom === p.id}
                  onChange={() => setTrocarCom(p.id)}
                />
              ))}
            </GrupoOpcoes>
          ) : null}
          <Button onClick={onRemover}>Tirar da confra</Button>
        </PilhaCampos>
      </DialogBody>
      <RodapeDialogo erro={erro}>
        <Button onClick={onFechar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={salvando || (precisaTrocar && quemCede === null)}>
          Salvar
        </Button>
      </RodapeDialogo>
    </PilhaFormulario>
  );
}

function EscolhaMesa({
  mesas,
  valor,
  onEscolher,
  sortear = false,
  bloquearCheias = false,
}: {
  mesas: MesaEstado[];
  valor: number | null;
  onEscolher: (mesa: number | null) => void;
  /** Oferece "Sortear" como primeira opção. */
  sortear?: boolean;
  bloquearCheias?: boolean;
}) {
  return (
    <GrupoOpcoes legenda="Mesa" colunas={2}>
      {sortear ? (
        <Opcao
          name="mesa"
          larga
          titulo="Sortear"
          detalhe="Entre as mesas mais vazias, como no QR"
          checked={valor === null}
          onChange={() => onEscolher(null)}
        />
      ) : null}
      {mesas.map((m) => {
        const cheia = m.ocupados >= LUGARES;
        return (
          <Opcao
            key={m.mesa}
            name="mesa"
            titulo={`${m.mesa}. ${nomeDaMesa(m.mesa)}`}
            detalhe={(m.reservada ? 'Reservada, ' : '') + (cheia ? 'cheia' : `${m.ocupados} de ${LUGARES}`)}
            checked={valor === m.mesa}
            disabled={bloquearCheias && cheia}
            onChange={() => onEscolher(m.mesa)}
          />
        );
      })}
    </GrupoOpcoes>
  );
}

/** Envia, chama `onFechar` se deu certo e guarda a frase do erro se não deu. */
function useSalvar(fazer: Fazer, onFechar?: () => void) {
  const [erro, setErro] = React.useState('');
  const [salvando, setSalvando] = React.useState(false);
  const salvar = (acao: () => Promise<DadosPainel>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    const falha = await fazer(acao);
    setSalvando(false);
    setErro(falha ?? '');
    if (falha === null) onFechar?.();
  };
  return { erro, salvando, salvar };
}

function Zerar({
  aberto,
  total,
  onFechar,
  onZerar,
}: {
  aberto: boolean;
  total: number;
  onFechar: () => void;
  onZerar: () => void;
}) {
  const [texto, setTexto] = React.useState('');
  React.useEffect(() => {
    setTexto('');
  }, [aberto]);

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Zerar o sorteio?</DialogTitle>
          <DialogDescription>
            {total === 1 ? 'A pessoa já sorteada perde a mesa' : `As ${total} pessoas já sorteadas perdem a mesa`} e precisam
            ler o QR de novo. Não dá para desfazer.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <CampoGrande
            id="zerar"
            label="Digite ZERAR para confirmar"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </DialogBody>
        <DialogFooter>
          <Button onClick={onFechar}>Cancelar</Button>
          <Button variant="danger" disabled={texto.trim().toUpperCase() !== 'ZERAR'} onClick={onZerar}>
            Zerar sorteio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function hora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
