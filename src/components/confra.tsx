/**
 * Vocabulário da confra: o palco verde, a mesa redonda e os campos para dedo.
 *
 * Mesma camada do page.tsx (design.md §8), em arquivo próprio porque aquele é
 * o vocabulário de painel do kit e este é o da festa. As telas usam os nomes
 * daqui e não escrevem cor.
 */
import * as React from 'react';

import { cn } from '@/lib/utils';
import { Confete } from '@/components/confete';
import { Monogram, MonogramTile, Wordmark } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button as ButtonPrimitive } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LUGARES, nomeDaMesa, type MesaEstado } from '../../compartilhado/mesas.ts';

// ── A mesa ────────────────────────────────────────────────────────────────

const TOM_MESA = {
  /** Sobre o verde do palco. */
  palco: {
    tampo: 'fill-palco-foreground',
    numero: 'fill-palco',
    cheia: 'fill-palco-destaque',
    vazia: 'fill-palco-suave',
  },
  /** Sobre cartão, no painel. */
  papel: {
    tampo: 'fill-accent',
    numero: 'fill-accent-foreground',
    cheia: 'fill-primary',
    vazia: 'fill-border',
  },
} as const;

/** A mesa vista de cima, com as 8 cadeiras em volta. */
export function MesaRedonda({
  numero,
  ocupados = LUGARES,
  tom = 'palco',
  rotulo,
  className,
}: {
  numero: React.ReactNode;
  ocupados?: number;
  tom?: keyof typeof TOM_MESA;
  /** Sem rótulo, o desenho é decorativo e o leitor de tela pula. */
  rotulo?: string;
  className?: string;
}) {
  const cor = TOM_MESA[tom];
  return (
    <svg
      viewBox="0 0 200 200"
      role={rotulo ? 'img' : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      className={cn('block', className)}
    >
      {Array.from({ length: LUGARES }, (_, i) => (
        <rect
          key={i}
          x={80}
          y={6}
          width={40}
          height={22}
          rx={11}
          transform={`rotate(${(i * 360) / LUGARES} 100 100)`}
          className={cn('transition-[fill] duration-500', i < ocupados ? cor.cheia : cor.vazia)}
        />
      ))}
      <g>
        <circle cx={100} cy={100} r={62} className={cor.tampo} />
        <text
          x={100}
          y={102}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={64}
          letterSpacing={-2}
          className={cn('font-title font-extrabold proportional-nums', cor.numero)}
        >
          {numero}
        </text>
      </g>
    </svg>
  );
}

// ── O palco ───────────────────────────────────────────────────────────────

export function Palco({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('bg-palco text-palco-foreground', className)} {...props} />;
}

const TEMA_NO_VERDE = 'text-palco-foreground hover:bg-palco-suave hover:text-palco-foreground';

/** Marca à esquerda, tema à direita. O monograma é branco sobre o verde (§11). */
export function PalcoTopo({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2.5">
        <Monogram className="h-5" />
        <span className="text-[13px] font-medium">Confraternização Benenutri</span>
      </span>
      {children ?? (
        <ThemeToggle className={TEMA_NO_VERDE} />
      )}
    </div>
  );
}

// ── A peça ────────────────────────────────────────────────────────────────

/**
 * O único desenho da entrada: o BN, que no sorteio vira o número da mesa.
 * Decorativo; quem conta o resultado ao leitor de tela é o texto.
 */
export function Peca({
  face,
  giro,
  grande,
  pula,
  noVerde,
}: {
  face: 'bn' | number;
  /** Para quem gira a peça quadro a quadro. */
  giro?: React.Ref<HTMLDivElement>;
  grande?: boolean;
  pula?: boolean;
  noVerde?: boolean;
}) {
  return (
    <div
      ref={giro}
      aria-hidden
      className={cn('peca', grande && 'peca-grande', pula && 'peca-pula', noVerde && 'peca-no-verde')}
    >
      {face === 'bn' ? (
        <Monogram animar="monta" className="h-auto" />
      ) : (
        <span className="peca-numero font-title font-extrabold tracking-tighter proportional-nums">{face}</span>
      )}
    </div>
  );
}

// ── Entrada e sorteio ─────────────────────────────────────────────────────

/** Entrada pelo QR: a peça, o título e o formulário, numa coluna só. */
export function TelaEntrada({
  titulo,
  peca,
  children,
}: {
  titulo: string;
  peca: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background p-5 text-ink sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium">Confraternização Benenutri</span>
        <ThemeToggle />
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-7 py-4">
        <div className="flex flex-col items-center gap-6">
          {peca}
          <TituloPalco className="text-center text-3xl sm:text-4xl">{titulo}</TituloPalco>
        </div>
        {children}
      </main>
    </div>
  );
}

/** O sorteio e o resultado: a peça no meio. Saiu o número, a tela fica verde e solta confete. */
export function TelaSorteio({
  verde,
  peca,
  children,
}: {
  verde: boolean;
  peca: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'relative isolate flex min-h-dvh flex-col bg-background p-5 transition-colors duration-500 sm:p-8',
        verde ? 'text-palco-foreground' : 'text-ink'
      )}
    >
      {verde ? <div aria-hidden className="inunda fixed inset-0 -z-10 bg-palco" /> : null}
      {verde ? <Confete /> : null}
      <PalcoTopo>
        <ThemeToggle className={verde ? TEMA_NO_VERDE : undefined} />
      </PalcoTopo>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 py-4 text-center">
        {peca}
        <div className="flex min-h-56 flex-col items-center">{children}</div>
      </main>
    </div>
  );
}

export function TituloPalco({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h1 className={cn('font-title text-4xl font-extrabold tracking-tight text-balance sm:text-5xl', className)}>
      {children}
    </h1>
  );
}

export function LinkPalco({ className, type = 'button', ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={cn(
        'min-h-11 rounded-xl px-4 text-[14px] font-semibold text-palco-foreground transition-colors hover:bg-palco-suave',
        'focus-visible:outline-palco-foreground',
        className
      )}
      {...props}
    />
  );
}

// ── Formulário no celular ─────────────────────────────────────────────────

/**
 * Campo para dedo: 48px de altura e letra de 16px. Com menos que 16px o iPhone
 * dá zoom sozinho ao tocar no campo.
 */
export function CampoGrande({
  label,
  erro,
  id,
  ...props
}: React.ComponentProps<'input'> & { label: string; erro?: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className="h-12 px-4 text-[16px]"
        {...props}
      />
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="text-[13px] text-destructive">
          {erro}
        </p>
      ) : null}
    </div>
  );
}

export function BotaoGrande(props: React.ComponentProps<typeof ButtonPrimitive>) {
  return <ButtonPrimitive className="h-12 w-full text-[16px]" {...props} />;
}

// ── Telão e cartaz ────────────────────────────────────────────────────────

/** Numa tela larga cabe inteiro na altura, sem rolar; na estreita, empilha. */
export function LayoutTelao({
  qr,
  total,
  children,
}: {
  qr: React.ReactNode;
  total: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Palco className="flex min-h-dvh flex-col gap-8 p-5 sm:p-8 lg:grid lg:h-dvh lg:grid-cols-[minmax(20rem,30%)_1fr] lg:gap-12 lg:overflow-hidden lg:p-10">
      <section className="flex min-h-0 flex-col">
        <PalcoTopo />
        <div className="flex flex-1 flex-col justify-center gap-6 pt-8 lg:pt-0">{qr}</div>
      </section>
      <main className="flex min-h-0 flex-col gap-6">
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-rows-3 lg:gap-6">{children}</div>
        <p className="text-right text-xl" aria-live="polite">
          {total}
        </p>
      </main>
    </Palco>
  );
}

/** Aberto em localhost o QR não serve para ninguém; melhor dizer do que imprimir errado. */
export function AvisoQrLocal() {
  return (
    <p role="status" className="rounded-2xl bg-attention-bg px-4 py-3 text-[13px] text-attention">
      Este QR aponta para o seu computador. Abra esta tela pelo endereço publicado para ele funcionar nos celulares.
    </p>
  );
}

// ── Painel ────────────────────────────────────────────────────────────────

/** A janela não rola; quem rola é o <main> (design.md §10). */
export function LayoutPainel({ acoes, children }: { acoes: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-rule-table bg-nav px-4 sm:px-6 lg:px-8">
        <Wordmark />
        <div className="flex items-center gap-1">{acoes}</div>
      </div>
      {/* relative: sem ele o texto só para leitor de tela (sr-only) escapa daqui e a janela rola no vazio. */}
      <main className="relative flex-1 overflow-y-auto p-4 sm:p-6 lg:px-8 lg:pt-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-4">{children}</div>
      </main>
    </div>
  );
}

/** Login da organização (§10.1): o mesmo palco da entrada, com o cartão. */
export function CartaoLogin({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <Palco className="grid min-h-dvh place-items-center p-5">
      <div className="w-full max-w-md rounded-3xl border border-rule-table bg-paper p-8 text-ink shadow-sm">
        <MonogramTile />
        <h1 className="mt-5 font-title text-2xl font-bold">{titulo}</h1>
        <p className="mt-1 mb-6 text-[13px] text-ink-secondary">{texto}</p>
        {children}
      </div>
    </Palco>
  );
}

export function GradeMesas({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-3 gap-2 p-4 sm:grid-cols-4 lg:grid-cols-6">{children}</div>;
}

/** A mesa no telão: o desenho ocupa o que sobrar da altura e o nome fica embaixo. */
export function MesaTelao({ mesa, ocupados }: { mesa: number; ocupados: number }) {
  const nome = nomeDaMesa(mesa);
  return (
    <div className="flex min-h-0 min-w-0 flex-col items-center gap-1.5 text-center">
      <MesaRedonda
        numero={mesa}
        ocupados={ocupados}
        rotulo={`Mesa ${mesa}, ${nome}: ${ocupados} de ${LUGARES} lugares`}
        className="min-h-0 w-full flex-1"
      />
      <span aria-hidden className="font-title text-[13px] leading-tight font-bold xl:text-[15px] 2xl:text-[19px]">
        {nome}
      </span>
    </div>
  );
}

/** A mesa no painel: clicar filtra a lista de participantes por ela. */
export function MesaBotao({
  mesa,
  ocupados,
  reservada,
  ativa,
  onClick,
}: MesaEstado & {
  ativa: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativa}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-between gap-1 rounded-xl border p-2 pb-2.5 transition-colors hover:bg-ground',
        ativa ? 'border-primary bg-ground' : 'border-transparent'
      )}
    >
      <MesaRedonda numero={mesa} ocupados={ocupados} tom="papel" className="w-full max-w-28" />
      <span className="text-center text-[12px] leading-tight font-semibold text-ink">
        <span className="sr-only">Mesa {mesa}, </span>
        {nomeDaMesa(mesa)}
      </span>
      <span className="text-[12px] text-ink-secondary">
        {reservada ? 'Reservada, ' : null}
        {ocupados >= LUGARES ? (reservada ? 'completa' : 'Completa') : `${ocupados} de ${LUGARES}`}
      </span>
    </button>
  );
}
