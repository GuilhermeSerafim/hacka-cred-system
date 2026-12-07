export type AccountRequest = <T>(path: string) => Promise<T>;

type Account = { id: string; numero: string };
type Balance = { saldo: number };
export type Transaction = {
  id: string;
  descricao: string;
  valor: number;
  data: string;
  tipo: "SAIDA" | "ENTRADA";
};

export async function readAccount(request: AccountRequest) {
  const account = await request<Account | null>("/contas");
  if (!account) return null;
  const path = "/contas/" + encodeURIComponent(account.id);
  const [balance, transactions] = await Promise.all([
    request<Balance>(path + "/saldo"),
    request<Transaction[]>(path + "/transacoes"),
  ]);
  return { number: account.numero, balance: balance.saldo, transactions };
}

export const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const day = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function transactionDay(timestamp: string) {
  // Keep the date printed on the statement even when the device changes time zones.
  const iso = timestamp.match(/^(\d{4}-\d{2}-\d{2})(?:T| |$)/);
  return iso ? iso[1] : timestamp;
}

export function statementSections(transactions: Transaction[]) {
  const grouped = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const key = transactionDay(transaction.data);
    const entries = grouped.get(key) ?? [];
    entries.push(transaction);
    grouped.set(key, entries);
  }
  return Array.from(grouped, ([key, data]) => {
    const parsed = Date.parse(key + "T00:00:00Z");
    return { key, title: Number.isNaN(parsed) ? key : day.format(parsed), data };
  }).sort((a, b) => b.key.localeCompare(a.key));
}
