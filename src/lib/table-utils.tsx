import React from 'react';
import type { TableColumn, TableData } from '../types/table';

// Export the table component and related types for easy usage
export { default as Table } from '../components/table';
export type { TableColumn, TableData, TableProps, SortState, EditingCell, VirtualScrollState } from '../types/table';

// Utility functions for common table operations
export const createColumn = <T extends TableData>(config: TableColumn<T>): TableColumn<T> => {
  return {
    sortable: true,
    editable: false,
    ...config,
  };
};

export const createNumberColumn = <T extends TableData>(
  config: Omit<TableColumn<T>, 'render' | 'editRender' | 'sorter'>
): TableColumn<T> => {
  return createColumn({
    ...config,
    sorter: (a: T, b: T) => {
      const aValue = Number(a[config.key]) || 0;
      const bValue = Number(b[config.key]) || 0;
      return aValue - bValue;
    },
    render: (value: number) => {
      return typeof value === 'number' ? value.toLocaleString() : value;
    },
  });
};

export const createDateColumn = <T extends TableData>(
  config: Omit<TableColumn<T>, 'render' | 'sorter'>
): TableColumn<T> => {
  return createColumn({
    ...config,
    sorter: (a: T, b: T) => {
      const aValue = new Date(a[config.key] as string).getTime();
      const bValue = new Date(b[config.key] as string).getTime();
      return aValue - bValue;
    },
    render: (value: string) => {
      return new Date(value).toLocaleDateString();
    },
  });
};

export const createCurrencyColumn = <T extends TableData>(
  config: Omit<TableColumn<T>, 'render' | 'editRender' | 'sorter'>
): TableColumn<T> => {
  return createColumn({
    ...config,
    sorter: (a: T, b: T) => {
      const aValue = Number(a[config.key]) || 0;
      const bValue = Number(b[config.key]) || 0;
      return aValue - bValue;
    },
    render: (value: number) => {
      return typeof value === 'number' 
        ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
        : value;
    },
  });
};

export const createTagColumn = <T extends TableData>(
  config: Omit<TableColumn<T>, 'render'> & {
    tagColors?: Record<string, { bg: string; color: string }>;
  }
): TableColumn<T> => {
  const { tagColors = {}, ...restConfig } = config;
  
  const defaultColors = {
    bg: '#f0f0f0',
    color: '#333',
  };

  return createColumn({
    ...restConfig,
    render: (value: string) => {
      const colors = tagColors[value] || defaultColors;
      return (
        <span
          style={{
            padding: '4px 12px',
            borderRadius: '16px',
            backgroundColor: colors.bg,
            color: colors.color,
            fontSize: '12px',
            fontWeight: '600',
            display: 'inline-block',
          }}
        >
          {value}
        </span>
      );
    },
  });
};

// Helper function to generate sample data for testing
export const generateSampleData = (count: number = 100): any[] => {
  const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance'];
  const positions = ['Junior', 'Senior', 'Lead', 'Manager', 'Director'];
  const statuses = ['active', 'inactive', 'pending'];
  
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    name: `Name ${index + 1}`,
    email: `email${index + 1}@example.com`,
    age: 20 + (index % 40),
    department: departments[index % departments.length],
    position: positions[index % positions.length],
    salary: 50000 + (index % 100) * 1000,
    status: statuses[index % statuses.length],
    joinDate: new Date(2020 + (index % 4), index % 12, (index % 28) + 1).toISOString().split('T')[0],
    score: Math.round((Math.random() * 100) * 100) / 100,
    isActive: index % 3 !== 0,
  }));
};
