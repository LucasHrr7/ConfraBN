import * as React from 'react';

/**
 * Chama `acao` agora e depois a cada `intervalo`, até a tela sair. Com a aba
 * escondida descansa, e atualiza assim que ela volta.
 */
export function useRepetir(acao: () => void, intervalo: number, ligado = true) {
  const atual = React.useRef(acao);
  React.useEffect(() => {
    atual.current = acao;
  });
  React.useEffect(() => {
    if (!ligado) return;
    const chamar = () => {
      if (!document.hidden) atual.current();
    };
    atual.current();
    const relogio = setInterval(chamar, intervalo);
    document.addEventListener('visibilitychange', chamar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', chamar);
    };
  }, [intervalo, ligado]);
}
