import type { TableColumn, TableData, SortState } from '../types/table';

export const flattenColumns = <T extends TableData>(columns: TableColumn<T>[]): TableColumn<T>[] => {
  const result: TableColumn<T>[] = [];
  
  const traverse = (cols: TableColumn<T>[]) => {
    cols.forEach(col => {
      if (col.children && col.children.length > 0) {
        traverse(col.children);
      } else {
        result.push(col);
      }
    });
  };
  
  traverse(columns);
  return result;
};

export const calculateHeaderLevels = <T extends TableData>(columns: TableColumn<T>[]): number => {
  let maxLevel = 1;
  
  const traverse = (cols: TableColumn<T>[], level: number) => {
    maxLevel = Math.max(maxLevel, level);
    cols.forEach(col => {
      if (col.children && col.children.length > 0) {
        traverse(col.children, level + 1);
      }
    });
  };
  
  traverse(columns, 1);
  return maxLevel;
};

export const buildHeaderRows = <T extends TableData>(columns: TableColumn<T>[]): TableColumn<T>[][] => {
  const levels = calculateHeaderLevels(columns);
  const headerRows: TableColumn<T>[][] = Array(levels).fill(0).map(() => []);
  
  const traverse = (cols: TableColumn<T>[], level: number) => {
    cols.forEach(col => {
      const colToAdd = { ...col };
      
      if (col.children && col.children.length > 0) {
        colToAdd.colSpan = getColSpan(col);
        colToAdd.rowSpan = 1;
        headerRows[level].push(colToAdd);
        traverse(col.children, level + 1);
      } else {
        colToAdd.rowSpan = levels - level;
        colToAdd.colSpan = 1;
        headerRows[level].push(colToAdd);
      }
    });
  };
  
  traverse(columns, 0);
  return headerRows;
};

export const getColSpan = <T extends TableData>(column: TableColumn<T>): number => {
  if (!column.children || column.children.length === 0) {
    return 1;
  }
  
  return column.children.reduce((sum, child) => sum + getColSpan(child), 0);
};

export const sortData = <T extends TableData>(
  data: T[],
  sortState: SortState,
  columns: TableColumn<T>[]
): T[] => {
  if (!sortState.column || !sortState.direction) {
    return data;
  }
  
  const column = flattenColumns(columns).find(col => col.id === sortState.column);
  if (!column) {
    return data;
  }
  
  const sortedData = [...data].sort((a, b) => {
    if (column.sorter) {
      return column.sorter(a, b);
    }
    
    const aValue = a[column.key];
    const bValue = b[column.key];
    
    if (aValue < bValue) return -1;
    if (aValue > bValue) return 1;
    return 0;
  });
  
  return sortState.direction === 'desc' ? sortedData.reverse() : sortedData;
};

export const calculateVirtualItems = (
  scrollTop: number,
  containerHeight: number,
  itemHeight: number,
  totalItems: number,
  overscan: number = 5
): { startIndex: number; endIndex: number; offsetY: number } => {
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    totalItems - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );
  const offsetY = startIndex * itemHeight;
  
  return { startIndex, endIndex, offsetY };
};
