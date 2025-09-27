import { useState, useCallback } from 'react';
import type { SortState, TableColumn, TableData, VirtualScrollState, EditingCell } from '../types/table';
import { sortData, calculateVirtualItems } from '../utils/table';

export const useTableSort = <T extends TableData>(
  data: T[],
  columns: TableColumn<T>[],
  onSort?: (column: TableColumn<T>, direction: 'asc' | 'desc' | null) => void
) => {
  const [sortState, setSortState] = useState<SortState>({ column: null, direction: null });

  const handleSort = useCallback((column: TableColumn<T>) => {
    if (!column.sortable) return;

    const newDirection: 'asc' | 'desc' | null = 
      sortState.column === column.id
        ? sortState.direction === 'asc'
          ? 'desc'
          : sortState.direction === 'desc'
          ? null
          : 'asc'
        : 'asc';

    const newSortState = { column: newDirection ? column.id : null, direction: newDirection };
    setSortState(newSortState);
    onSort?.(column, newDirection);
  }, [sortState, onSort]);

  const sortedData = sortData(data, sortState, columns);

  return { sortState, handleSort, sortedData };
};

export const useVirtualScroll = (
  containerHeight: number,
  itemHeight: number,
  totalItems: number,
  overscan: number = 5
) => {
  const [scrollState, setScrollState] = useState<VirtualScrollState>({
    startIndex: 0,
    endIndex: Math.min(totalItems - 1, Math.ceil(containerHeight / itemHeight) + overscan),
    offsetY: 0,
  });

  const handleScroll = useCallback((scrollTop: number) => {
    const newState = calculateVirtualItems(scrollTop, containerHeight, itemHeight, totalItems, overscan);
    setScrollState(newState);
  }, [containerHeight, itemHeight, totalItems, overscan]);

  return { scrollState, handleScroll };
};

export const useInfiniteScroll = (
  onLoadMore?: () => void,
  hasMore?: boolean,
  threshold: number = 200
) => {
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (!onLoadMore || !hasMore) return;

    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    
    if (scrollHeight - scrollTop <= clientHeight + threshold) {
      onLoadMore();
    }
  }, [onLoadMore, hasMore, threshold]);

  return { handleScroll };
};

export const useTableEdit = <T extends TableData>(
  onCellEdit?: (record: T, column: TableColumn<T>, value: any) => void
) => {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);

  const startEdit = useCallback((rowId: string | number, columnId: string, value: any) => {
    setEditingCell({ rowId, columnId, value });
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingCell(null);
  }, []);

  const saveEdit = useCallback((record: T, column: TableColumn<T>, value: any) => {
    onCellEdit?.(record, column, value);
    setEditingCell(null);
  }, [onCellEdit]);

  const isEditing = useCallback((rowId: string | number, columnId: string) => {
    return editingCell?.rowId === rowId && editingCell?.columnId === columnId;
  }, [editingCell]);

  return { editingCell, startEdit, cancelEdit, saveEdit, isEditing };
};
