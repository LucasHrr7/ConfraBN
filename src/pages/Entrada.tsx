// A tela que o QR abre: nome e CPF → sorteio → a mesa. Um sorteio por CPF.
import * as React from 'react';

import { BotaoGrande, CampoGrande, LinkPalco, Peca, TelaEntrada, TelaSorteio, TituloPalco } from '@/components/confra';
import { Alert } from '@/components/page';
import { useBarraDoNavegador } from '@/hooks/useBarraDoNavegador';
import { api, ErroApi, mensagemDe } from '@/lib/api';
import { semMovimento } from '@/lib/movimento';
import { cpfValido, formatarCpf, limparNome, nomeValido, primeiroNome, soDigitos } from '../../compartilhado/documento.ts';
import { LUGARES, MESAS, nomeDaMesa } from '../../compartilhado/mesas.ts';

// Guarda o comprovante do sorteio e o primeiro nome, nunca o CPF: quem reabrir
// o QR no mesmo celular cai direto na própria mesa.
const CHAVE = 'confra-comprovante';

interface Comprovante {
  token: string;
  nome: string;
}

function guardar(comprovante: Comprovante | null) {
  try {
    if (comprovante) localStorage.setItem(CHAVE, JSON.stringify(comprovante));
    else localStorage.removeItem(CHAVE);
  } catch {
    /* aba anônima: a pessoa informa o CPF de novo e vê a mesma mesa */
  }
}

function guardado(): Comprovante | null {
  try {
    const lido: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (lido && typeof lido === 'object' && 'token' in lido && 'nome' in lido) return lido as Comprovante;
  } catch {
    /* sem storage, ou comprovante de uma versão antiga */
  }
  return null;
}

type Passo =
  | { nome: 'abrindo' }
  | { nome: 'formulario'; erro?: ErroApi }
  /** `mesa` chega no meio: até lá a peça gira, depois ela freia. */
  | { nome: 'sorteando'; mesa?: number }
  | { nome: 'mesa'; mesa: number; jaCadastrado: boolean };

// Quanto a peça gira à solta e quanto leva para frear no número.
const GIRO_MS = 1500;
const FREADA_MS = 2600;

const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export default function Entrada() {
  const [passo, setPasso] = React.useState<Passo>(() => ({ nome: guardado() ? 'abrindo' : 'formulario' }));
  const [enviando, setEnviando] = React.useState(false);
  // Vivem aqui para o que foi digitado sobreviver a uma recusa do servidor.
  const [nome, setNome] = React.useState('');
  const [cpf, setCpf] = React.useState('');

  useBarraDoNavegador(passo.nome === 'mesa' ? '--palco' : '--background');
  // O teclado do celular deixa a página rolada; cada passo começa do alto.
  // Com chaves: no Chrome novo o scrollTo devolve uma promessa, e o React a
  // tomaria por função de limpeza.
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [passo.nome]);

  React.useEffect(() => {
    const comprovante = guardado();
    if (!comprovante) return;
    let vale = true;
    api
      .minhaMesa(comprovante.token)
      .then(({ mesa }) => {
        if (!vale) return;
        setNome(comprovante.nome);
        setPasso({ nome: 'mesa', mesa, jaCadastrado: false });
      })
      .catch((erro: unknown) => {
        if (erro instanceof ErroApi && erro.codigo === 'sem-mesa') guardar(null);
        if (vale) setPasso({ nome: 'formulario' });
      });
    return () => {
      vale = false;
    };
  }, []);

  async function sortear() {
    setEnviando(true);
    try {
      const { token, mesa, jaCadastrado } = await api.sortear(limparNome(nome), soDigitos(cpf));
      guardar({ token, nome: primeiroNome(nome) });
      // Quem já foi sorteado não assiste a outro sorteio: vê a mesa que tem.
      if (!jaCadastrado) {
        setPasso({ nome: 'sorteando' });
        await esperar(semMovimento() ? 0 : GIRO_MS);
        setPasso({ nome: 'sorteando', mesa });
        await esperar(semMovimento() ? 900 : FREADA_MS);
        navigator.vibrate?.([40, 60, 120]);
      }
      setPasso({ nome: 'mesa', mesa, jaCadastrado });
    } catch (erro) {
      setPasso({ nome: 'formulario', erro: erro instanceof ErroApi ? erro : new ErroApi('interno', mensagemDe(erro)) });
    } finally {
      setEnviando(false);
    }
  }

  function outraPessoa() {
    guardar(null);
    setNome('');
    setCpf('');
    setPasso({ nome: 'formulario' });
  }

  return (
    <>
      {passo.nome === 'formulario' ? (
        <TelaEntrada titulo="Qual é a sua mesa?" peca={<Peca face="bn" />}>
          <Formulario
            nome={nome}
            cpf={cpf}
            onNome={setNome}
            onCpf={setCpf}
            recusa={passo.erro}
            enviando={enviando}
            onEnviar={sortear}
          />
        </TelaEntrada>
      ) : null}

      {passo.nome === 'sorteando' || passo.nome === 'mesa' ? (
        <TelaSorteio
          verde={passo.nome === 'mesa'}
          peca={<PecaSorteio girando={passo.nome === 'sorteando'} mesa={passo.mesa} />}
        >
          {passo.nome === 'mesa' ? (
            <SuaMesa nome={primeiroNome(nome)} mesa={passo.mesa} jaCadastrado={passo.jaCadastrado} onOutra={outraPessoa} />
          ) : (
            <p role="status" className="text-[16px] text-ink-secondary">
              Sorteando a sua mesa
            </p>
          )}
        </TelaSorteio>
      ) : null}
    </>
  );
}

const GRAUS_POR_SEGUNDO = 1000;

/**
 * A peça virando, como uma ficha. A cada meia volta, quando ela está de perfil
 * e não se vê a face, o desenho troca: começa no BN, passa pelos números e para no da mesa.
 */
function PecaSorteio({ girando, mesa }: { girando: boolean; mesa?: number }) {
  const giro = React.useRef<HTMLDivElement>(null);
  const [face, setFace] = React.useState<'bn' | number>('bn');
  // Sobrevive à chegada da mesa, para a freada começar de onde o giro estava.
  const angulo = React.useRef(0);

  React.useEffect(() => {
    const peca = giro.current;
    if (!girando || !peca || semMovimento()) return;

    const inicio = performance.now();
    const de = angulo.current;
    // A freada casa com a velocidade do giro e termina de frente. É quadrática
    // para o número não ficar parado na tela à espera do confete.
    const ate = Math.round((de + (GRAUS_POR_SEGUNDO * FREADA_MS) / 1000 / 2) / 180) * 180;
    const meiaVolta = (a: number) => Math.floor((a + 90) / 180);
    let ultima = meiaVolta(de);

    let quadro = requestAnimationFrame(function girar(agora) {
      const s = Math.max(agora - inicio, 0) / 1000;
      const p = Math.min((s * 1000) / FREADA_MS, 1);
      angulo.current =
        mesa === undefined
          ? GRAUS_POR_SEGUNDO * (s - 0.3 * (1 - Math.exp(-s / 0.3)))
          : de + (ate - de) * (1 - Math.pow(1 - p, 2));

      const volta = meiaVolta(angulo.current);
      if (volta !== ultima) {
        ultima = volta;
        const ultimaFace = mesa !== undefined && volta === meiaVolta(ate);
        setFace((atual) => (ultimaFace ? mesa : outroNumero(atual)));
      }
      // Sem perspectiva: a face só afina e abre de novo.
      peca.style.transform = `scaleX(${Math.cos(((angulo.current - volta * 180) * Math.PI) / 180)})`;
      if (mesa === undefined || p < 1) quadro = requestAnimationFrame(girar);
    });
    return () => cancelAnimationFrame(quadro);
  }, [girando, mesa]);

  React.useEffect(() => {
    if (!girando && giro.current) giro.current.style.transform = '';
  }, [girando]);

  return <Peca face={girando ? face : (mesa ?? 'bn')} giro={giro} grande pula={!girando} noVerde={!girando} />;
}

/** Um número de mesa diferente do que está na tela. */
function outroNumero(atual: 'bn' | number): number {
  const n = 1 + Math.floor(Math.random() * (MESAS - 1));
  return n === atual ? MESAS : n;
}

function Formulario({
  nome,
  cpf,
  onNome,
  onCpf,
  recusa,
  enviando,
  onEnviar,
}: {
  nome: string;
  cpf: string;
  onNome: (valor: string) => void;
  onCpf: (valor: string) => void;
  recusa?: ErroApi;
  enviando: boolean;
  onEnviar: () => void;
}) {
  const [erros, setErros] = React.useState<{ nome?: string; cpf?: string }>({});

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const digitos = soDigitos(cpf);
    const novos = {
      nome: nomeValido(limparNome(nome)) ? undefined : 'Digite nome e sobrenome.',
      cpf:
        digitos.length < 11
          ? 'Digite os 11 números do CPF.'
          : cpfValido(digitos)
            ? undefined
            : 'Confira o CPF: os números não batem.',
    };
    setErros(novos);
    if (novos.nome) document.getElementById('nome')?.focus();
    else if (novos.cpf) document.getElementById('cpf')?.focus();
    else onEnviar();
  }

  const semVaga = recusa?.codigo === 'esgotado' || recusa?.codigo === 'fechado';

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      {recusa ? (
        <Alert tone={semVaga ? 'warn' : 'error'}>
          {recusa.message}
          {semVaga ? ' Fale com a organização da festa.' : null}
        </Alert>
      ) : null}
      <CampoGrande
        id="nome"
        label="Nome"
        autoComplete="name"
        autoCapitalize="words"
        enterKeyHint="next"
        maxLength={80}
        placeholder="Nome e sobrenome"
        value={nome}
        erro={erros.nome}
        onChange={(e) => {
          onNome(e.target.value);
          setErros((atual) => ({ ...atual, nome: undefined }));
        }}
      />
      <CampoGrande
        id="cpf"
        label="CPF"
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="go"
        placeholder="000.000.000-00"
        value={cpf}
        erro={erros.cpf}
        onChange={(e) => {
          const valor = formatarCpf(e.target.value);
          e.target.value = valor; // letra digitada some mesmo se o estado não mudar (design.md §10.1)
          onCpf(valor);
          setErros((atual) => ({ ...atual, cpf: undefined }));
        }}
      />
      <BotaoGrande type="submit" disabled={enviando}>
        {enviando ? 'Conferindo' : 'Sortear minha mesa'}
      </BotaoGrande>
      <p className="text-center text-[13px] text-balance text-ink-secondary">
        Um sorteio por CPF. Seus dados são usados só na confra.
      </p>
    </form>
  );
}

function SuaMesa({
  nome,
  mesa,
  jaCadastrado,
  onOutra,
}: {
  nome: string;
  mesa: number;
  jaCadastrado: boolean;
  onOutra: () => void;
}) {
  return (
    <div className="sobe flex flex-col items-center gap-4">
      <div role="status" className="flex flex-col gap-2">
        <p className="text-[15px]">
          {nome ? `${nome}, você` : 'Você'} está na mesa {mesa}
        </p>
        <TituloPalco>{nomeDaMesa(mesa)}</TituloPalco>
        <p className="mx-auto max-w-xs text-[15px] leading-relaxed text-balance">
          {jaCadastrado
            ? 'Este CPF já foi sorteado. A mesa continua a mesma.'
            : `São ${LUGARES} lugares: escolha o seu e aproveite a festa.`}
        </p>
      </div>
      <LinkPalco onClick={onOutra}>Sortear para outra pessoa</LinkPalco>
    </div>
  );
}
