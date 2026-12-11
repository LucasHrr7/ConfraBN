// Peças do cartaz A4. Tudo em `--mm`, que vale um milímetro no papel e encolhe
// junto quando a folha não cabe na tela (celular).
import * as React from 'react';

import { Monogram } from '@/components/Logo';

const LARGURA = 210;
const ALTURA = 297;

export function FolhaA4({ acoes, children }: { acoes: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center gap-4 p-4 print:block print:min-h-0 print:p-0">
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">{acoes}</div>
      <div className="@container w-[210mm] max-w-full print:max-w-none">
        <div
          className="imprime-cor relative isolate flex aspect-[210/297] w-full print:h-[297mm] print:aspect-auto flex-col items-center overflow-hidden bg-palco p-[calc(14*var(--mm))] text-center text-palco-foreground"
          style={{ '--mm': `calc(100cqw / ${LARGURA})` } as React.CSSProperties}
        >
          <ConfeteParado />
          {children}
        </div>
      </div>
    </div>
  );
}

export function MarcaCartaz() {
  return (
    <p className="flex items-center gap-[calc(4*var(--mm))] text-[calc(5.4*var(--mm))] leading-none font-medium">
      <Monogram className="h-[calc(9*var(--mm))]" />
      Confraternização Benenutri
    </p>
  );
}

export function TituloCartaz({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="mt-[calc(13*var(--mm))] font-title text-[calc(32*var(--mm))] leading-[0.95] font-extrabold tracking-tight">
      {children}
    </h1>
  );
}

export function PassosCartaz({ children }: { children: React.ReactNode }) {
  return <ol className="mt-[calc(11*var(--mm))] grid w-full grid-cols-3 gap-[calc(6*var(--mm))]">{children}</ol>;
}

export function PassoCartaz({ icone: Icone, children }: { icone: React.ElementType; children: React.ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-[calc(3*var(--mm))] text-[calc(5.8*var(--mm))] leading-tight font-semibold text-balance">
      <Icone aria-hidden strokeWidth={1.75} className="size-[calc(12*var(--mm))] text-palco-destaque" />
      {children}
    </li>
  );
}

export function RodapeCartaz({ children }: { children: React.ReactNode }) {
  return <p className="mt-auto text-[calc(4.6*var(--mm))] leading-none">{children}</p>;
}

// Onde não cai papel, em milímetros: [x, y, largura, altura].
const LIMPO: [number, number, number, number][] = [
  [48, 8, 114, 21], // marca
  [20, 30, 170, 74], // título
  [41, 101, 128, 128], // QR
  [8, 224, 194, 72], // passos e endereço
];
const CORES = ['fill-palco-destaque', 'fill-brand-mark', 'fill-confete-ouro'];

/** Confete no papel: sempre o mesmo desenho, para o cartaz não mudar a cada impressão. */
function ConfeteParado() {
  return (
    <svg aria-hidden viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="absolute inset-0 -z-10 size-full">
      {PAPEIS.map((p, i) => (
        <rect
          key={i}
          x={-p.lado / 2}
          y={-p.lado * 0.8}
          width={p.lado}
          height={p.lado * 1.6}
          transform={`translate(${p.x} ${p.y}) rotate(${p.gira}) scale(1 ${p.vira})`}
          className={CORES[i % CORES.length]}
        />
      ))}
    </svg>
  );
}

const PAPEIS = espalhar();

function espalhar() {
  let semente = 7;
  const sorte = () => {
    semente = (semente * 48271) % 2147483647;
    return semente / 2147483647;
  };
  const papeis: { x: number; y: number; lado: number; gira: number; vira: number }[] = [];
  for (let i = 0; i < 4000 && papeis.length < 72; i++) {
    const x = Math.round(sorte() * LARGURA);
    const y = Math.round(sorte() * 226);
    const noLimpo = LIMPO.some(([lx, ly, l, a]) => x > lx - 3 && x < lx + l + 3 && y > ly - 3 && y < ly + a + 3);
    const colado = papeis.some((p) => Math.hypot(p.x - x, p.y - y) < 11);
    if (noLimpo || colado) continue;
    papeis.push({ x, y, lado: 2.6 + sorte() * 2.4, gira: Math.round(sorte() * 360), vira: 0.35 + sorte() * 0.65 });
  }
  return papeis;
}

