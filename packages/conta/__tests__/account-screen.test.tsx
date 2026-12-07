import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccountScreen, type AccountScreenProps } from "..";

const account = { id: "acc/01", numero: "00001-2", nomeTitular: "Cliente Teste" };
const accountPath = "/contas/acc%2F01";
const responses: Record<string, unknown> = {
  "/contas": account,
  [accountPath + "/saldo"]: { saldo: 321.7, Limite: 900 },
  [accountPath + "/transacoes"]: [
    { id: "t1", descricao: "Mercado do bairro", valor: 21.9, tipo: "SAIDA", data: "2026-11-04" },
    { id: "t2", descricao: "Transferência recebida", valor: 80, tipo: "ENTRADA", data: "2026-11-04" },
  ],
};

function sandbox(overrides: Record<string, unknown> = {}): AccountScreenProps["request"] {
  const fixture = { ...responses, ...overrides };
  return async <T,>(path: string) => {
    if (!(path in fixture)) throw new Error("Unexpected request path");
    return fixture[path] as T;
  };
}

test("abre a conta do cliente e distingue débitos e créditos", async () => {
  await render(<AccountScreen request={sandbox()} onBack={jest.fn()} />);
  expect(await screen.findByText("00001-2")).toBeTruthy();
  expect(screen.getByText(/R\$\s*321,70/)).toBeTruthy();
  expect(screen.getByText("Mercado do bairro")).toBeTruthy();
  expect(screen.getByText(/−\s*R\$\s*21,90/)).toBeTruthy();
  expect(screen.getByText(/\+\s*R\$\s*80,00/)).toBeTruthy();
});

test("lista vazia mostra estado próprio e mantém o acesso à Home", async () => {
  const onBack = jest.fn();
  await render(<AccountScreen request={sandbox({ [accountPath + "/transacoes"]: [] })} onBack={onBack} />);
  expect(await screen.findByText("Nenhum lançamento nesta conta.")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
  expect(onBack).toHaveBeenCalledTimes(1);
});

test("permite recuperar de uma falha da API ao tocar em tentar novamente", async () => {
  let offline = true;
  const service = sandbox();
  const request: AccountScreenProps["request"] = async <T,>(path: string) => {
    if (offline) throw new Error("Offline");
    return service<T>(path);
  };
  await render(<AccountScreen request={request} onBack={jest.fn()} />);
  const retry = await screen.findByRole("button", { name: "Tentar novamente" });
  offline = false;
  await fireEvent.press(retry);
  expect(await screen.findByText("Mercado do bairro")).toBeTruthy();
});

test("indica carregamento enquanto a primeira consulta está pendente", async () => {
  let release!: (value: typeof account) => void;
  const pending = new Promise<typeof account>((resolve) => { release = resolve; });
  const service = sandbox();
  const request: AccountScreenProps["request"] = async <T,>(path: string) =>
    path === "/contas" ? (await pending as T) : service<T>(path);
  await render(<AccountScreen request={request} onBack={jest.fn()} />);
  expect(screen.getByText("Carregando sua conta…")).toBeTruthy();
  await act(async () => { release(account); });
  expect(await screen.findByText("00001-2")).toBeTruthy();
});
