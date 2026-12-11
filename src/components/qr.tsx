// O QR da entrada. Fora do confra.tsx para a biblioteca não ir no primeiro
// download do celular, que só lê o QR e nunca o desenha.
import * as React from 'react';
import QRCode from 'qrcode';

import { Monogram } from '@/components/Logo';
import { cn } from '@/lib/utils';

/** Endereço que o QR abre: a entrada deste mesmo site. */
export function enderecoDaEntrada(): string {
  return `${window.location.origin}/`;
}

/** Aberto em localhost, o QR aponta para este computador e o celular não chega. */
export function qrSoFuncionaAqui(): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
}

/**
 * Com `marca`, o BN vai no meio: a correção de erro sobe para H, que aguenta 30%
 * do código tapado (o BN tapa uns 6%).
 *
 * O QR num cartão branco. O par de cores não muda com o tema: o leitor precisa dele.
 */
export function QrEntrada({ marca = false, className }: { marca?: boolean; className?: string }) {
  const endereco = enderecoDaEntrada();
  const { lado, desenho, vao } = React.useMemo(() => {
    const { modules } = QRCode.create(endereco, { errorCorrectionLevel: marca ? 'H' : 'M' });
    // O vão do BN: um quadrado de módulos inteiros no meio, para nenhum sair cortado.
    const meio = (modules.size - 1) / 2;
    const raio = marca ? Math.round(modules.size * 0.11) : -1;
    const noVao = (x: number, y: number) => Math.max(Math.abs(x - meio), Math.abs(y - meio)) <= raio;
    let d = '';
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) if (modules.get(y, x) && !noVao(x, y)) d += `M${x} ${y}h1v1h-1z`;
    }
    return { lado: modules.size, desenho: d, vao: raio * 2 + 1 };
  }, [endereco, marca]);

  return (
    <div className={cn('imprime-cor relative aspect-square overflow-hidden rounded-3xl bg-qr-papel', className)}>
      <svg
        // 4 módulos de margem branca: é o que a norma do QR pede para o leitor achar o código.
        viewBox={`-4 -4 ${lado + 8} ${lado + 8}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code para ${endereco}`}
        className="size-full"
      >
        <path d={desenho} className="fill-qr-tinta" />
      </svg>
      {marca ? (
        <span className="absolute inset-0 flex items-center justify-center text-brand-mark" aria-hidden>
          <span style={{ height: `${(vao * 70) / (lado + 8)}%` }}>
            <Monogram className="h-full" />
          </span>
        </span>
      ) : null}
    </div>
  );
}
