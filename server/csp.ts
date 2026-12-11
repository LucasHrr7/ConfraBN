/** Cabeçalhos de segurança das páginas: o servidor local e a Vercel usam os mesmos. */
export function cabecalhosDeSeguranca(painelOrigem = ''): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': [
      "default-src 'self'",
      "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      `frame-ancestors 'self' ${painelOrigem}`.trim(),
    ].join('; '),
  };
}
