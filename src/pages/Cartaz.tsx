// Cartaz A4 com o QR, para imprimir e pôr na entrada e nas mesas.
import { IdCard, PartyPopper, ScanQrCode } from 'lucide-react';

import { FolhaA4, MarcaCartaz, PassoCartaz, PassosCartaz, RodapeCartaz, TituloCartaz } from '@/components/cartaz';
import { AvisoQrLocal } from '@/components/confra';
import { Button } from '@/components/page';
import { QrEntrada, qrSoFuncionaAqui } from '@/components/qr';

export default function Cartaz() {
  return (
    <FolhaA4
      acoes={
        <>
          {qrSoFuncionaAqui() ? <AvisoQrLocal /> : null}
          <Button variant="primary" onClick={() => window.print()}>
            Imprimir cartaz
          </Button>
        </>
      }
    >
      <MarcaCartaz />
      <TituloCartaz>
        Qual é a
        <br />
        sua mesa?
      </TituloCartaz>
      <QrEntrada marca className="mt-[calc(12*var(--mm))] w-[calc(118*var(--mm))] rounded-[calc(8*var(--mm))]" />
      <PassosCartaz>
        <PassoCartaz icone={ScanQrCode}>Aponte a câmera do celular</PassoCartaz>
        <PassoCartaz icone={IdCard}>Informe seu nome e CPF</PassoCartaz>
        <PassoCartaz icone={PartyPopper}>Descubra a sua mesa</PassoCartaz>
      </PassosCartaz>
      <RodapeCartaz>
        O QR não abriu? Acesse <strong>{window.location.host}</strong>
      </RodapeCartaz>
    </FolhaA4>
  );
}
