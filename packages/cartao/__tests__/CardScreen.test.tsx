import { fireEvent, render, screen } from '@testing-library/react-native';
import { CardScreen, type CardScreenProps } from '../index';

// Loading a native font is outside the domain contract exercised here.
jest.mock('@expo/vector-icons/Feather', () => () => null);

const card = { id: 'demo-card', nome: 'Cartão da loja', tipo: 'PL', bin: '101010', imagem: '' };
const invoice = {
  id: card.id, nomeParceiro: 'Loja Exemplo', nomeCartao: card.nome,
  vencimento: '2026-10-10T00:00:00', melhorDiaCompra: 3,
  limiteTotal: 500, limiteDisponivel: 350,
  faturaAtual: {
    mes: '9',
    gastos: [{ nomeEstabelecimento: 'Mercado Exemplo', valor: 150, data: '2026-09-10T00:00:00', tipo: 'SAIDA' }],
  },
};

function sandbox(values: Record<string, unknown>): CardScreenProps['request'] {
  return async <T,>(path: string): Promise<T> => {
    if (!(path in values)) throw new Error('Rota ausente no sandbox de teste');
    const result = values[path];
    if (result instanceof Error) throw result;
    return result as T;
  };
}

const responses = {
  '/cartoes': [card], '/cartoes/demo-card': invoice,
  '/cartoes/demo-card/faturas-anteriores': [{ id: 'anterior', mes: '8', valor: 45, itens: [] }],
};

it('exibe o carregamento e deixa o cliente voltar à Home enquanto aguarda', async () => {
  const onBack = jest.fn();
  await render(<CardScreen request={() => new Promise(() => {})} onBack={onBack} />);
  expect(screen.getByLabelText('Carregando cartões')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Voltar'));
  expect(onBack).toHaveBeenCalledTimes(1);
});

it('exibe o cartão, limite disponível, vencimento e movimentação retornados pela API', async () => {
  await render(<CardScreen request={sandbox(responses)} onBack={jest.fn()} />);
  expect(await screen.findByText('Mercado Exemplo')).toBeTruthy();
  expect(screen.getAllByText(card.nome).length).toBeGreaterThan(0);
  expect(screen.getByText(/350,00/)).toBeTruthy();
  expect(screen.getByText(/10\/10\/2026/)).toBeTruthy();
});

it('informa quando a sessão autenticada não possui cartões', async () => {
  await render(<CardScreen request={sandbox({ '/cartoes': [] })} onBack={jest.fn()} />);
  expect(await screen.findByText(/nenhum cartão/i)).toBeTruthy();
});

it('tenta novamente após falha e apresenta o cartão quando a rede volta', async () => {
  let available = false;
  const success = sandbox(responses);
  const request: CardScreenProps['request'] = async <T,>(path: string) => {
    if (!available) throw new Error('Indisponível');
    return success<T>(path);
  };
  await render(<CardScreen request={request} onBack={jest.fn()} />);
  const retry = await screen.findByText('Tentar novamente');
  available = true;
  await fireEvent.press(retry);
  expect(await screen.findByText('Mercado Exemplo')).toBeTruthy();
});

it('permite consultar uma fatura anterior pelo mês sem misturar seus lançamentos', async () => {
  await render(<CardScreen request={sandbox(responses)} onBack={jest.fn()} />);
  await fireEvent.press(await screen.findByText('Faturas anteriores'));
  expect(await screen.findByText(/45,00/)).toBeTruthy();
  expect(screen.queryByText('Mercado Exemplo')).toBeNull();
});

it('oculta os valores da sessão anterior assim que o host muda a sessão', async () => {
  const onBack = jest.fn();
  const view = await render(<CardScreen request={sandbox(responses)} onBack={onBack} />);
  await screen.findByText('Mercado Exemplo');
  await view.rerender(<CardScreen request={() => new Promise(() => {})} onBack={onBack} />);
  expect(screen.queryByText('Mercado Exemplo')).toBeNull();
  expect(screen.getByLabelText('Carregando cartões')).toBeTruthy();
});

it('respeita o tema explícito do host ao alternar a apresentação', async () => {
  const request = sandbox(responses);
  const onBack = jest.fn();
  const view = await render(<CardScreen request={request} onBack={onBack} mode="light" />);
  const lightTitle = screen.getByText('Meus Cartões');
  expect(lightTitle).toHaveStyle({ color: '#141316' });
  await view.rerender(<CardScreen request={request} onBack={onBack} mode="dark" />);
  expect(screen.getByText('Meus Cartões')).toHaveStyle({ color: '#faf8ff' });
});

it('abre itens históricos sob demanda e mantém a fatura atual utilizável após erro no histórico', async () => {
  let offline = true;
  const previousPath = '/cartoes/demo-card/faturas-anteriores';
  const previous = { id: 'agosto', mes: '8', valor: 25, itens: [
    { nomeEstabelecimento: 'Livraria Exemplo', valor: 25, data: '2026-08-15', tipo: 'SAIDA' },
  ] };
  const requests: string[] = [];
  const request: CardScreenProps['request'] = async <T,>(path: string) => {
    requests.push(path);
    if (path === previousPath && offline) throw new Error('Falha de rede');
    return sandbox({ ...responses, [previousPath]: [previous] })<T>(path);
  };
  await render(<CardScreen request={request} onBack={jest.fn()} />);
  await screen.findByText('Mercado Exemplo');
  expect(requests).not.toContain(previousPath);
  await fireEvent.press(screen.getByText('Faturas anteriores'));
  const retry = await screen.findByText('Tentar novamente');
  offline = false;
  await fireEvent.press(retry);
  await fireEvent.press(await screen.findByText('Agosto'));
  expect(await screen.findByText('Livraria Exemplo')).toBeTruthy();
  await fireEvent.press(screen.getByText('Fatura atual'));
  expect(screen.getByText('Mercado Exemplo')).toBeTruthy();
  expect(requests.filter(path => path === '/cartoes/demo-card')).toHaveLength(1);
});
