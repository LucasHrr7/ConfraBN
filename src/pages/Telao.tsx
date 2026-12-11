// Para o projetor: o QR de um lado, as 12 mesas enchendo do outro. Não mostra
// nenhum dado pessoal.
import * as React from 'react';

import { AvisoQrLocal, LayoutTelao, MesaTelao, TituloPalco } from '@/components/confra';
import { QrEntrada, qrSoFuncionaAqui } from '@/components/qr';
import { useRepetir } from '@/hooks/useRepetir';
import { api } from '@/lib/api';
import { CAPACIDADE, NUMEROS_DAS_MESAS, type Estado } from '../../compartilhado/mesas.ts';

export default function Telao() {
  const [estado, setEstado] = React.useState<Estado | null>(null);

  // Se a internet cair, o telão fica com a última imagem e tenta de novo.
  useRepetir(() => void api.estado().then(setEstado, () => {}), 3000);

  const total = estado?.total ?? 0;
  const ocupadosDa = (mesa: number) => estado?.mesas.find((m) => m.mesa === mesa)?.ocupados ?? 0;

  return (
    <LayoutTelao
      qr={
        <>
          <TituloPalco>{total >= CAPACIDADE ? 'Todas as mesas completas' : 'Qual é a sua mesa?'}</TituloPalco>
          <QrEntrada className="w-full max-w-[min(26rem,46dvh)]" />
          <p className="text-[16px] leading-relaxed">
            Aponte a câmera do celular, informe nome e CPF e veja onde sentar.
          </p>
          {qrSoFuncionaAqui() ? <AvisoQrLocal /> : null}
        </>
      }
      total={
        <>
          <strong className="font-title text-3xl font-extrabold">{total}</strong> de {CAPACIDADE} lugares sorteados
        </>
      }
    >
      {NUMEROS_DAS_MESAS.map((mesa) => (
        <MesaTelao key={mesa} mesa={mesa} ocupados={ocupadosDa(mesa)} />
      ))}
    </LayoutTelao>
  );
}
