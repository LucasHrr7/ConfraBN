// Tema antes do React montar (design.md §2.1). Arquivo à parte, e não inline,
// para a Content-Security-Policy do servidor não precisar abrir exceção.
(function () {
  try {
    var daUrl = new URLSearchParams(location.search).get('tema');
    if (daUrl === 'dark' || daUrl === 'light') localStorage.setItem('theme', daUrl);
    var t = localStorage.getItem('theme');
    var escuro = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (escuro) document.documentElement.classList.add('dark');
    if (window.parent !== window && document.referrer && !sessionStorage.getItem('painel-origem')) {
      sessionStorage.setItem('painel-origem', new URL(document.referrer).origin);
    }
  } catch (e) {}
})();
