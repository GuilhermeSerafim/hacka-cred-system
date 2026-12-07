import { render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';
import type { CardScreenProps } from '@hacka-cred/cartao';
import { CardEntry } from '../FederatedEntry';
import { loadInstalled } from '../storage';

jest.mock('@expo/vector-icons/Feather', () => () => null);
jest.mock('../storage', () => ({
  loadInstalled: jest.fn(),
  updateCard: jest.fn(async () => ({ kind: 'unchanged' })),
  confirmOpened: jest.fn(async () => {}),
}));

jest.mock('../embedded', () => ({
  embedded: (props: CardScreenProps) => <MockInvoice {...props} title="Cartão v1" />,
}));

function MockInvoice({ request, title }: CardScreenProps & { title: string }) {
  useEffect(() => { void request('/cartoes'); }, [request]);
  return <Text>{title}</Text>;
}

it('consulta a API uma única vez ao reabrir Cartão com a v2 já instalada', async () => {
  jest.mocked(loadInstalled).mockResolvedValueOnce({
    version: 2, Screen: props => <MockInvoice {...props} title="Cartão v2" />,
  });
  const calls = jest.fn();
  const request: CardScreenProps['request'] = async <T,>(path: string) => {
    calls(path);
    return [] as T;
  };
  await render(<CardEntry request={request} onBack={jest.fn()} />);
  expect(await screen.findByText('Cartão v2')).toBeTruthy();
  expect(calls).toHaveBeenCalledTimes(1);
  expect(calls).toHaveBeenCalledWith('/cartoes');
}, 60000);
