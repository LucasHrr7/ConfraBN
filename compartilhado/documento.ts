// Nome e CPF: limpar, formatar e validar. Usado na tela (para avisar na
// hora) e no servidor (que não confia na tela).

export function soDigitos(texto: string, limite = 11): string {
  return texto.replace(/\D/g, '').slice(0, limite);
}

export function formatarCpf(texto: string): string {
  return soDigitos(texto)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2');
}

/** Só o miolo aparece: o painel pode estar aberto num telão. */
export function mascararCpf(cpf: string): string {
  return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;
}

export function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digito = (tamanho: number) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
    return ((soma * 10) % 11) % 10;
  };
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

export function limparNome(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ').slice(0, 80);
}

/** Nome e sobrenome, só com letras: é por ele que a organização acha a pessoa. */
export function nomeValido(nome: string): boolean {
  return /^\p{L}[\p{L}'’.-]*( [\p{L}'’.-]+)+$/u.test(nome);
}

export function primeiroNome(nome: string): string {
  return limparNome(nome).split(' ')[0];
}
