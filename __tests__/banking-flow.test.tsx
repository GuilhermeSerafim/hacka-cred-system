import { fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '../app/user/login';
import Home from '../app/home';
import { AppThemeProvider } from '../contexts/ThemeContext';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockSignIn = jest.fn();
const mockSignOut = jest.fn();
const mockRequest = jest.fn();
const mockLogin = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({replace: mockReplace, push: mockPush, back: jest.fn()}),
  Redirect: () => null,
}));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('../contexts/AuthContext', () => ({useAuth: () => ({
  token: 'fixture', signIn: mockSignIn, signOut: mockSignOut, isLoading: false, isLoggedIn: true,
})}));
jest.mock('../lib/api/user', () => ({
  ...jest.requireActual('../lib/api/user'),
  login: (...args: unknown[]) => mockLogin(...args),
  createRequest: () => mockRequest,
}));
beforeEach(() => { jest.clearAllMocks(); });

test('login válido grava a sessão e encaminha para a Home', async () => {
  mockLogin.mockResolvedValue('fixture');
  await render(<AppThemeProvider><LoginScreen /></AppThemeProvider>);
  await fireEvent.changeText(screen.getByLabelText('CPF'), '00000000000');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'synthetic');
  await fireEvent.press(screen.getByText('Entrar'));
  expect(mockSignIn).toHaveBeenCalledWith('fixture');
  expect(mockReplace).toHaveBeenCalledWith('/home');
});

test('login inválido mantém a tela e comunica a falha', async () => {
  mockLogin.mockRejectedValue(new Error('CPF ou senha inválidos.'));
  await render(<AppThemeProvider><LoginScreen /></AppThemeProvider>);
  await fireEvent.changeText(screen.getByLabelText('CPF'), '00000000000');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'incorrect');
  await fireEvent.press(screen.getByText('Entrar'));
  await screen.findByText('CPF ou senha inválidos.');
  expect(mockSignIn).not.toHaveBeenCalled();
});

const profile = {nome:'Pessoa Teste',possuiConta:true,possuiCartao:true};
const productData: Record<string, unknown> = {
  '/home': profile,
  '/contas': { id: 'conta/1' },
  '/contas/conta%2F1/saldo': { saldo: 210.80, Limite: 450 },
  '/cartoes': [{ id: 'cartao/1', nome: 'Cartão Parceiro' }],
  '/cartoes/cartao%2F1': { nomeCartao: 'Cartão Parceiro', limiteDisponivel: 720.12,
    faturaAtual: { gastos: [{ tipo: 'SAIDA', valor: 100.80 }, { tipo: 'ENTRADA', valor: 0.8 }] } },
};
function homeSandbox(overrides: Record<string, unknown> = {}) {
  const fixtures = {...productData, ...overrides};
  mockRequest.mockImplementation(async (path: string) => {
    const value = fixtures[path];
    if (value instanceof Error) throw value;
    if (value === undefined) throw new Error('Unexpected path');
    return value;
  });
}

test('Home usa o nome do sandbox, mostra saldo e fatura e abre os dois domínios', async () => {
  homeSandbox();
  await render(<AppThemeProvider><Home /></AppThemeProvider>);
  await screen.findByText(/Pessoa Teste/);
  await screen.findByText(/R\$\s*210,80/);
  await screen.findByText(/R\$\s*100,00/);
  expect(screen.getByText(/R\$\s*720,12/)).toBeTruthy();
  expect(screen.getByText(/R\$\s*450,00/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Minha Conta'));
  await fireEvent.press(screen.getByLabelText('Meus Cartões'));
  expect(mockPush.mock.calls).toEqual([['/account'], ['/card']]);
});

test('erro na fatura preserva o saldo e a navegação e permite tentar apenas Cartão novamente', async () => {
  homeSandbox({'/cartoes': new Error('Offline')});
  await render(<AppThemeProvider><Home /></AppThemeProvider>);
  await screen.findByText('Fatura indisponível no momento.');
  await screen.findByText(/R\$\s*210,80/);
  await fireEvent.press(screen.getByLabelText('Meus Cartões'));
  expect(mockPush).toHaveBeenCalledWith('/card');
  homeSandbox();
  await fireEvent.press(screen.getByRole('button', {name:'Tentar carregar fatura novamente'}));
  await screen.findByText(/R\$\s*100,00/);
  expect(mockRequest.mock.calls.filter(([path]) => path === '/contas')).toHaveLength(1);
});

test('Home não consulta um produto ausente', async () => {
  homeSandbox({'/home': {...profile, possuiConta:false}});
  await render(<AppThemeProvider><Home /></AppThemeProvider>);
  await screen.findByText(/R\$\s*100,00/);
  expect(screen.queryByLabelText('Minha Conta')).toBeNull();
  expect(mockRequest).not.toHaveBeenCalledWith('/contas');
});

test('erro no saldo mantém a fatura visível e permite abrir Minha Conta', async () => {
  homeSandbox({'/contas/conta%2F1/saldo': new Error('Saldo indisponível')});
  await render(<AppThemeProvider><Home /></AppThemeProvider>);
  await screen.findByText('Saldo indisponível no momento.');
  await screen.findByText(/R\$\s*100,00/);
  await fireEvent.press(screen.getByLabelText('Minha Conta'));
  expect(mockPush).toHaveBeenCalledWith('/account');
});
