import { useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { WorkRecord } from '@/types/worktime';

export function useWorkRecords() {
  const [records, setRecords] = useState<WorkRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRecords = useCallback(async (params?: { date?: string; engineer?: string; start?: string; end?: string }) => {
    setLoading(true);
    try {
      const data = await api.getRecords(params);
      setRecords(data);
    } catch (err) {
      console.error('Failed to fetch records:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addRecord = useCallback(async (record: Omit<WorkRecord, 'id' | 'createdAt' | 'isOvertime'>) => {
    try {
      await api.createRecord(record);
      await fetchRecords();
      return true;
    } catch (err) {
      console.error('Failed to add record:', err);
      return false;
    }
  }, [fetchRecords]);

  const deleteRecord = useCallback(async (id: string) => {
    try {
      await api.deleteRecord(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      return true;
    } catch (err) {
      console.error('Failed to delete record:', err);
      return false;
    }
  }, []);

  return {
    records,
    loading,
    fetchRecords,
    addRecord,
    deleteRecord,
  };
}
