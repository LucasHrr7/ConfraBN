/**
 * Vocabulário do produto — design.md §8.
 *
 * Camada 2, montada sobre os primitivos de `ui/`. A fronteira: nome que só faz
 * sentido dentro deste sistema (Panel, Status, Code) mora aqui; nome genérico
 * (Button, Input, Table) é reexport ou envoltório fino.
 *
 * Uma listagem inteira se escreve com estes nomes, sem uma classe Tailwind
 * sequer no arquivo da página. Se uma tela precisou de classe crua, ou falta um
 * nome aqui ou o primitivo está mal ajustado — corrija aqui, não na tela.
 */
import * as React from 'react';
import { Search, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button as ButtonPrimitive } from '@/components/ui/button';
import { Input as InputPrimitive } from '@/components/ui/input';
import { Badge as BadgePrimitive } from '@/components/ui/badge';
import { Alert as AlertPrimitive, AlertDescription as AlertDescriptionPrimitive } from '@/components/ui/alert';

export { Input } from '@/components/ui/input';
export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// ── 8.1 Estrutura de tela ─────────────────────────────────────────────────

interface PageHeaderProps {
  module: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

/**
 * Diferença do kit: aqui o <main> não tem padding em cima (LayoutPainel), então
 * gruda em `top-0` sem a compensação descrita abaixo.
 *
 * Gruda no topo só a partir de `lg`: no mobile quem já está fixo é a barra do
 * layout, e dois cabeçalhos grudados comem a tela inteira. O `-top-8` compensa
 * o `lg:p-8` do <main> — o navegador desconta o padding do container de
 * rolagem ao grudar, e com `top-0` sobraria uma faixa de 32px por onde a
 * tabela rolada continuaria aparecendo.
 */
export function PageHeader({ module, title, description, actions, meta }: PageHeaderProps) {
  return (
    <header className="bg-ground pb-2 lg:sticky lg:top-0 lg:z-20 lg:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
            {module}
          </p>
          <h1 className="font-title text-2xl font-bold text-ink">{title}</h1>
          {description ? (
            <p className="mt-1 text-[13px] text-ink-secondary">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {meta ? (
        <p className="mt-3 flex flex-wrap items-center gap-1 text-[12px] text-ink-secondary">
          {meta}
        </p>
      ) : null}
    </header>
  );
}

/**
 * Sem `overflow-hidden` de propósito: ele recortaria o menu de filtro na borda.
 * O canto arredondado se resolve pelo fundo branco do cabeçalho da tabela
 * (mesma cor do painel) e pela última linha sem filete inferior.
 */
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-rule-table bg-card', className)}>
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-rule-row px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-title text-[15px] font-bold text-ink">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12px] text-ink-secondary">{hint}</p> : null}
      </div>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}

// ── 8.2 Filtros ───────────────────────────────────────────────────────────

/** Linha de filtros, colada na tabela que ela filtra (§9.2). */
export function Toolbar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end gap-3 border-b border-rule-row px-4 py-3',
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Um seletor fechado não mostra que está filtrando quando o rótulo saiu da
 * tela; a ficha mostra, e ainda dá o clique para desfazer.
 */
export function FilterChip({
  label,
  value,
  onClear,
}: {
  label: string;
  value: string;
  onClear: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-2 py-1 text-[12px] text-accent-foreground">
      <span className="font-semibold">{label}:</span>
      <span>{value}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remover filtro ${label}`}
        title={`Remover filtro ${label}`}
        className="rounded-lg p-0.5 transition-colors hover:bg-brand-100"
      >
        <X className="size-3" aria-hidden />
      </button>
    </span>
  );
}

export function SearchInput({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <div className="relative max-sm:w-full">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <InputPrimitive type="search" className={cn('w-72 max-w-full pl-9 max-sm:w-full max-sm:text-[16px]', className)} {...props} />
    </div>
  );
}

/** Asterisco de campo obrigatório — um só desenho para todo formulário. */
function MarcaObrigatorio() {
  return (
    <span className="text-destructive" title="Campo obrigatório" aria-label="obrigatório">
      {' '}*
    </span>
  );
}

/** Rótulo + controle. Use com SelectMenu — um <label> roubaria o clique dele. */
export function Field({
  label,
  hint,
  obrigatorio,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  obrigatorio?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-[12px] font-semibold text-ink-secondary">
        {label}
        {obrigatorio ? <MarcaObrigatorio /> : null}
      </span>
      {children}
      {hint ? <span className="text-[12px] text-ink-secondary">{hint}</span> : null}
    </div>
  );
}

/** Idem, embrulhado em <label> nativo — para input, textarea e afins. */
export function LabelledField({
  label,
  hint,
  // `error` tinge a mesma linha do hint: quando o campo tem o que dizer sobre
  // o que foi digitado, a resposta fica onde o olho já está, não num alerta
  // do rodapé.
  hintTone = 'muted',
  obrigatorio,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  hintTone?: 'muted' | 'error';
  obrigatorio?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-[12px] font-semibold text-ink-secondary">
        {label}
        {obrigatorio ? <MarcaObrigatorio /> : null}
      </span>
      {children}
      {hint ? (
        <span className={cn('text-[12px]', hintTone === 'error' ? 'text-destructive' : 'text-ink-secondary')}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

// ── 8.3 Ações ─────────────────────────────────────────────────────────────

const BUTTON_VARIANT = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

/**
 * `variant` padrão é `secondary`, não primário: numa tela com dez botões, só um
 * é a ação principal. `type` padrão é "button" — dentro de um <form> o HTML
 * assume "submit", e um botão de ação interna acabava salvando e fechando o
 * diálogo.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  ...props
}: Omit<React.ComponentProps<typeof ButtonPrimitive>, 'variant' | 'size'> & {
  variant?: keyof typeof BUTTON_VARIANT;
  size?: 'sm' | 'md';
}) {
  return (
    <ButtonPrimitive
      type={type}
      variant={BUTTON_VARIANT[variant]}
      size={size === 'sm' ? 'sm' : 'default'}
      {...props}
    />
  );
}

const ICON_TONE = {
  neutral: 'text-primary hover:bg-accent',
  danger: 'text-destructive hover:bg-destructive-bg',
  attention: 'text-attention hover:bg-attention-bg',
} as const;

/**
 * Um único `label` vira `title` E `aria-label`. Quando eram dois atributos
 * separados, divergiam.
 */
export function IconButton({
  label,
  tone = 'neutral',
  className,
  type = 'button',
  ...props
}: Omit<React.ComponentProps<'button'>, 'aria-label' | 'title'> & {
  label: string;
  tone?: keyof typeof ICON_TONE;
}) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      className={cn(
        // No celular, 44px: é o tamanho do dedo.
        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-transparent transition-colors max-sm:size-11',
        // O glifo precisa de tamanho explicito: sem isto o lucide entrega 24px
        // dentro de um botao de 32px, e o icone encosta na borda. 16px e o que a
        // vitrine (.iconbtn svg) e todo icone do AdminLayout ja usavam.
        '[&_svg]:size-4 [&_svg]:shrink-0',
        'focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:text-ink-muted disabled:opacity-60',
        ICON_TONE[tone],
        className
      )}
      {...props}
    />
  );
}

/**
 * Ação terciária que se lê como link, não como botão: "Esqueci minha senha",
 * "Criar conta", "Voltar". É `<button>` e não `<a>` porque não navega — troca
 * o passo da mesma tela; o sublinhado no hover é o que sinaliza que clica.
 * Um terceiro botão numa coluna de botões apaga qual é a ação principal.
 */
export function TextLink({ className, type = 'button', ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm text-[13px] font-semibold text-primary transition-colors',
        'hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:text-ink-muted disabled:no-underline',
        className
      )}
      {...props}
    />
  );
}

// ── 8.4 Estado e sinalização ──────────────────────────────────────────────

const STATUS_TONE = {
  live: { dot: 'bg-primary', text: 'text-primary' },
  // Inativo é cinza, nunca vermelho: numa listagem em que quase tudo está
  // inativo, o vermelho vira alarme e apaga o destaque do que é crítico.
  off: { dot: 'bg-ink-muted', text: 'text-ink-secondary' },
  attention: { dot: 'bg-attention', text: 'text-attention' },
  alert: { dot: 'bg-destructive', text: 'text-destructive' },
} as const;

/** Estado dentro de tabela: ponto + texto. Selo preenchido não entra em célula. */
export function Status({
  tone,
  children,
}: {
  tone: keyof typeof STATUS_TONE;
  children: React.ReactNode;
}) {
  const style = STATUS_TONE[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', style.text)}>
      <span className={cn('size-1.5 shrink-0 rounded-full', style.dot)} aria-hidden />
      {children}
    </span>
  );
}

const BADGE_TONE = {
  neutral: 'neutral',
  accent: 'accent',
  attention: 'attention',
  alert: 'destructive',
} as const;

/** Selo — FORA de tabela. Dentro de tabela, use Status. */
export function Badge({
  tone = 'neutral',
  ...props
}: Omit<React.ComponentProps<typeof BadgePrimitive>, 'variant'> & {
  tone?: keyof typeof BADGE_TONE;
}) {
  return <BadgePrimitive variant={BADGE_TONE[tone]} {...props} />;
}

const ALERT_TONE = {
  success: 'success',
  error: 'destructive',
  warn: 'attention',
  info: 'default',
} as const;

/** Aviso no fluxo da tela, onde a ação aconteceu — e não some sozinho. */
export function Alert({
  tone,
  children,
  className,
}: {
  tone: keyof typeof ALERT_TONE;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AlertPrimitive
      variant={ALERT_TONE[tone]}
      // role="alert" interrompe o leitor de tela: só erro merece isso.
      role={tone === 'error' ? 'alert' : 'status'}
      className={className}
    >
      {/* O primitivo é grid [0_1fr]: texto solto cai na coluna de largura
          zero e quebra palavra a palavra. A descrição o posiciona certo. */}
      <AlertDescriptionPrimitive>{children}</AlertDescriptionPrimitive>
    </AlertPrimitive>
  );
}

/** Convite para agir, com o próximo passo à mão — não uma frase triste. */
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="font-title text-[15px] font-bold text-ink">{title}</p>
      {hint ? <p className="max-w-sm text-[13px] text-ink-secondary">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Identificador discreto — sem selo. Precisa estar disponível, não competir. */
export function Code({
  children,
  prefix,
  className,
}: {
  children: React.ReactNode;
  prefix?: string;
  className?: string;
}) {
  return (
    <span className={cn('text-[12px] whitespace-nowrap text-ink-secondary', className)}>
      {prefix ? <span className="mr-0.5">{prefix}</span> : null}
      {children}
    </span>
  );
}

/** Ausência de dado. Nunca 0, nunca R$ 0,00 — isso seria afirmar um valor. */
export function Dash() {
  return (
    <span className="text-ink-secondary" aria-label="sem informação">
      —
    </span>
  );
}

/** Número em destaque dentro de uma frase. */
export function Stat({ children }: { children: React.ReactNode }) {
  return <span className="font-title font-bold text-ink">{children}</span>;
}

/** Separador entre contagens. */
export function MetaDot() {
  return (
    <span className="text-ink-muted" aria-hidden>
      ·
    </span>
  );
}

// ── 8.6 Tabela ────────────────────────────────────────────────────────────

/** Remove o filete da última linha — é o que fecha o canto do Panel. */
export function Table({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cn(
          'w-full border-collapse text-[13px] [&_tr:last-child>td]:border-b-0',
          className
        )}
      >
        {children}
      </table>
    </div>
  );
}

export function Th({ numeric, className, ...props }: React.ComponentProps<'th'> & { numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn(
        'bg-card px-4 py-2.5 text-left align-middle text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-ink-muted uppercase',
        numeric && 'text-right',
        className
      )}
      {...props}
    />
  );
}

export function Td({ numeric, className, ...props }: React.ComponentProps<'td'> & { numeric?: boolean }) {
  return (
    <td
      className={cn('border-b border-rule-row px-4 py-2 align-middle', numeric && 'text-right', className)}
      {...props}
    />
  );
}

export function Tr({ className, ...props }: React.ComponentProps<'tr'>) {
  // Sem fundo alternado: a hierarquia vem de tipografia, alinhamento e espaço.
  return <tr className={cn('transition-colors hover:bg-accent', className)} {...props} />;
}

export function RowTitle({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-ink">{children}</span>;
}

export function RowMeta({ children }: { children: React.ReactNode }) {
  return <span className="block text-[12px] text-ink-secondary">{children}</span>;
}

// ── 8.7 Números ───────────────────────────────────────────────────────────

/** A faixa de números que abre um painel. Some abaixo de `sm` para uma coluna. */
export function GradeKpi({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}

/**
 * Um número com nome. O valor é o que se lê de longe; o resto é apoio.
 * Sem dado é `Dash`, nunca 0 — a regra da tabela vale aqui (§8.6).
 */
export function Kpi({
  rotulo,
  valor,
  delta,
  hint,
  grafico,
}: {
  rotulo: string;
  valor: React.ReactNode;
  delta?: React.ReactNode;
  hint?: React.ReactNode;
  grafico?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-rule-row bg-card p-4">
      <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{rotulo}</p>
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-title text-2xl font-bold text-ink">{valor}</span>
          {delta}
        </div>
        {grafico}
      </div>
      {hint ? <p className="text-[12px] text-ink-secondary">{hint}</p> : null}
    </div>
  );
}
