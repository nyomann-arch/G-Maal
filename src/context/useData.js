import { useContext } from 'react';
import { DataContext, SinkronContext } from './contexts';

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus dipakai di dalam DataProvider');
  return ctx;
}

export function useSinkron() {
  const ctx = useContext(SinkronContext);
  if (!ctx) throw new Error('useSinkron harus dipakai di dalam DataProvider');
  return ctx;
}
