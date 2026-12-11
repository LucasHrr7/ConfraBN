// A tela dos convidados, de verdade, com o sorteio de faz de conta.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

import '@/index.css';
import { applyTheme } from '@/lib/theme';
import Entrada from '@/pages/Entrada';

const NOMES = ['Ana Exemplo', 'Bruno Teste', 'Carla Exemplo', 'Diego Teste', 'Elisa Exemplo'];

/** CPF inventado, com os dígitos certos. */
function cpfDeTeste(): string {
  const n = [1, 2, 3, 4, 5, 6, ...Array.from({ length: 3 }, () => Math.floor(Math.random() * 10))];
  for (const tamanho of [9, 10]) {
    const soma = n.reduce((s, d, i) => s + d * (tamanho + 1 - i), 0);
    n.push(((soma * 10) % 11) % 10);
  }
  return n.join('');
}

function preencher(id: string, valor: string) {
  const campo = document.getElementById(id);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, valor);
  campo?.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Faixa do alto, só no formulário: diz que é demonstração e poupa a digitação. */
function Ajuda() {
  const [noFormulario, setNoFormulario] = React.useState(false);
  React.useEffect(() => {
    const ver = () => setNoFormulario(!!document.getElementById('cpf'));
    ver();
    const mudou = new MutationObserver(ver);
    mudou.observe(document.getElementById('root')!, { childList: true, subtree: true });
    return () => mudou.disconnect();
  }, []);
  if (!noFormulario) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-b border-rule-row bg-card px-5 py-1">
      <p className="text-[13px] leading-tight text-ink-secondary">Demonstração: nada é enviado</p>
      <button
        type="button"
        className="min-h-11 shrink-0 text-[13px] font-semibold text-primary"
        onClick={() => {
          preencher('nome', NOMES[Math.floor(Math.random() * NOMES.length)]);
          preencher('cpf', cpfDeTeste());
        }}
      >
        Usar dados de teste
      </button>
    </div>
  );
}

applyTheme();
createRoot(document.getElementById('root')!).render(
  <MemoryRouter>
    <Ajuda />
    <Entrada />
  </MemoryRouter>,
);
