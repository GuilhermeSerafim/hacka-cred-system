import * as banking from '../lib/api/user';

const client = banking as {
  login: (cpf: string, password: string) => Promise<string>;
  createRequest: (token: string) => <T>(path: string) => Promise<T>;
};
const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  globalThis.fetch = fetchMock;
  process.env.EXPO_PUBLIC_LOGIN_URL = 'https://login.example.test/login';
  process.env.EXPO_PUBLIC_API_BASE_URL = 'https://bank.example.test/api/';
  fetchMock.mockReset();
});
afterAll(() => { globalThis.fetch = originalFetch; });

test('login envia somente os dados digitados à ponte e recebe a sessão', async () => {
  expect(typeof client.login).toBe('function');
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ token: 'test-session' }) });
  await expect(client.login('000.000.000-00', 'synthetic')).resolves.toBe('test-session');
  expect(fetchMock.mock.calls[0][0]).toBe('https://login.example.test/login');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({cpf: '00000000000', password: 'synthetic'});
});

test('usa o cabeçalho e a base definidos pela collection em toda consulta', async () => {
  expect(typeof client.createRequest).toBe('function');
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ nome: 'Cliente' }) });
  await expect(client.createRequest('test-session')('/home')).resolves.toEqual({ nome: 'Cliente' });
  expect(fetchMock).toHaveBeenCalledWith('https://bank.example.test/api/home', expect.objectContaining({
    headers: expect.objectContaining({ AuthHeader: 'Bearer test-session' }),
  }));
});

test('rejeita login inválido sem propagar o corpo do servidor', async () => {
  expect(typeof client.login).toBe('function');
  fetchMock.mockResolvedValue({ ok: false, status: 401 });
  await expect(client.login('00000000000','synthetic')).rejects.toThrow('CPF ou senha inválidos');
});
