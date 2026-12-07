export class BankingError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export async function login(cpf: string, password: string): Promise<string> {
  const url = process.env.EXPO_PUBLIC_LOGIN_URL;
  if (!url) throw new Error('Configure a ponte de login do sandbox para entrar.');
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ cpf: cpf.replace(/\D/g, ''), password }),
    });
  } catch { throw new Error('Não foi possível conectar ao login. Verifique sua conexão e tente novamente.'); }
  if ([400, 401, 403].includes(response.status)) throw new BankingError(response.status, 'CPF ou senha inválidos.');
  if (!response.ok) throw new BankingError(response.status, 'Login indisponível. Tente novamente.');
  const { token } = await response.json();
  if (!token || typeof token !== 'string') throw new Error('O sandbox não devolveu uma sessão válida.');
  return token;
}

export function createRequest(token: string) {
  return async function request<T>(path: string): Promise<T> {
    const base = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (!base || !/^\/(?!\/)/.test(path)) throw new Error('Endereço da API inválido.');
    const response = await fetch(base.replace(/\/+$/, '') + path, {
      headers: { Accept: 'application/json', AuthHeader: 'Bearer ' + token },
    });
    if (!response.ok) throw new BankingError(response.status, response.status === 401
      ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível consultar o sandbox.');
    return response.json();
  };
}
