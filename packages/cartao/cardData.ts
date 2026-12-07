import { useEffect, useMemo, useState } from 'react';

export type Request = <T>(path: string) => Promise<T>;

export interface Card {
  id: string;
  nome: string;
}

export interface Movement {
  nomeEstabelecimento: string;
  valor: number;
  data: string;
  tipo: string;
}

export interface CardDetails {
  nomeCartao: string;
  nomeParceiro: string;
  limiteDisponivel: number;
  limiteTotal: number;
  vencimento: string;
  melhorDiaCompra: number;
  faturaAtual: { mes: string; gastos: Movement[] };
}

export interface PreviousInvoice {
  id: string;
  mes: string;
  valor: number;
  itens: Movement[];
}

type Query<T> = { status: 'loading' | 'error' } | { status: 'ready'; data: T };

export function useCardQuery<T>(request: Request, path: string) {
  const [attempt, setAttempt] = useState(0);
  const query = useMemo(() => ({ request, path, attempt }), [request, path, attempt]);
  const [finished, setFinished] = useState<{ query: typeof query; result: Query<T> } | null>(null);
  useEffect(() => {
    let active = true;
    query.request<T>(query.path).then(
      data => { if (active) setFinished({ query, result: { status: 'ready', data } }); },
      () => { if (active) setFinished({ query, result: { status: 'error' } }); },
    );
    return () => { active = false; };
  }, [query]);
  const result: Query<T> = finished?.query === query ? finished.result : { status: 'loading' };
  return { result, retry: () => setAttempt(n => n + 1) };
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const money = (value: number) => reais.format(value);
export const monthName = (month: string) => meses[Number(month) - 1] ?? month;

export function dateLabel(value: string) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : value;
}

export const movementIsCredit = (movement: Movement) => movement.tipo === 'ENTRADA';

export function invoiceTotal(movements: Movement[]) {
  return movements.reduce((total, item) => total + (movementIsCredit(item) ? -1 : 1) * Math.abs(item.valor), 0);
}
