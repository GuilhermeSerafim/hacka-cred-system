import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { BankingError, createRequest } from './api/user';

export function useBanking() {
  const { token, signOut } = useAuth();
  return useMemo(() => {
    const read = createRequest(token || '');
    return async function request<T>(path: string): Promise<T> {
      try { return await read<T>(path); }
      catch (error) {
        if (error instanceof BankingError && error.status === 401) await signOut();
        throw error;
      }
    };
  }, [token, signOut]);
}
