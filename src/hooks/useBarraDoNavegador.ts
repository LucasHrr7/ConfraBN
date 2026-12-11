import * as React from 'react';

/** Pinta a barra do navegador do celular com a cor da tela, nos dois temas. */
export function useBarraDoNavegador(token: string) {
  React.useEffect(() => {
    const barra = document.querySelector('meta[name="theme-color"]');
    const pintar = () =>
      barra?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue(token).trim());
    pintar();
    const tema = new MutationObserver(pintar);
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => tema.disconnect();
  }, [token]);
}
