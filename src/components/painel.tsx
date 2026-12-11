/**
 * Vocabulário do painel da organização: a tabela e os formulários que cabem no
 * celular. Separado do confra.tsx para não pesar na tela de quem lê o QR.
 */
import * as React from 'react';

import { cn } from '@/lib/utils';
import { Alert, DialogFooter, Td, Th } from '@/components/page';

// ── Tabela que cabe no celular ────────────────────────────────────────────

/** Coluna que só existe a partir de `sm`; no celular o dado desce para baixo do nome. */
export function ThLargo(props: React.ComponentProps<typeof Th>) {
  return <Th className="max-sm:hidden" {...props} />;
}

export function TdLargo(props: React.ComponentProps<typeof Td>) {
  return <Td className="max-sm:hidden" {...props} />;
}

/** O que as colunas escondidas diriam, embaixo do nome. */
export function SoNoCelular({ children }: { children: React.ReactNode }) {
  return <span className="block text-[12px] text-ink-secondary sm:hidden">{children}</span>;
}

// ── Formulários do painel ─────────────────────────────────────────────────

export function PilhaFormulario(props: React.ComponentProps<'form'>) {
  return <form className="flex min-h-0 flex-1 flex-col" noValidate {...props} />;
}

export function PilhaCampos({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-5">{children}</div>;
}

/** Um grupo de escolhas em que só uma vale. Aguenta 12 mesas sem virar uma lista para rolar. */
export function GrupoOpcoes({
  legenda,
  ajuda,
  colunas = 1,
  children,
}: {
  legenda: string;
  ajuda?: string;
  colunas?: 1 | 2;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold text-ink">{legenda}</legend>
      {ajuda ? <p className="mt-0.5 text-[12px] text-ink-secondary">{ajuda}</p> : null}
      <div className={cn('mt-2 grid gap-2', colunas === 2 && 'grid-cols-2')}>{children}</div>
    </fieldset>
  );
}

export function Opcao({
  titulo,
  detalhe,
  larga,
  ...props
}: Omit<React.ComponentProps<'input'>, 'type'> & { titulo: string; detalhe?: string; larga?: boolean }) {
  return (
    <label
      className={cn(
        'relative flex min-h-12 cursor-pointer flex-col justify-center rounded-xl border border-border bg-paper px-3 py-2 transition-colors hover:bg-ground',
        'has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground',
        'has-focus-visible:ring-2 has-focus-visible:ring-ring/40 has-disabled:cursor-default has-disabled:opacity-50',
        larga && 'col-span-2'
      )}
    >
      {/* Ocupa o cartão inteiro, invisível: o toque cai nele e o foco não faz a lista pular. */}
      <input type="radio" className="absolute inset-0 cursor-[inherit] opacity-0" {...props} />
      <span className="text-[13px] leading-tight font-semibold">{titulo}</span>
      {detalhe ? <span className="mt-0.5 text-[12px] text-ink-secondary">{detalhe}</span> : null}
    </label>
  );
}

/** Rodapé de diálogo, com o erro logo acima dos botões: ele não some na rolagem. */
export function RodapeDialogo({ erro, children }: { erro: string; children: React.ReactNode }) {
  return (
    <>
      {erro ? (
        <div className="px-6 pt-1 pb-3">
          <Alert tone="error">{erro}</Alert>
        </div>
      ) : null}
      <DialogFooter>{children}</DialogFooter>
    </>
  );
}
