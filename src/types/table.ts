export interface TableColumn<T = any> {
  id: string;
  key: keyof T;
  title: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  sortable?: boolean;
  editable?: boolean;
  render?: (value: any, record: T, index: number) => React.ReactNode;
  editRender?: (value: any, record: T, index: number, onSave: (value: any) => void) => React.ReactNode;
  sorter?: (a: T, b: T) => number;
  children?: TableColumn<T>[]; // For merged headers
  colSpan?: number;
  rowSpan?: number;
  fixed?: 'left' | 'right';
}

export interface TableData {
  id: string | number;
  [key: string]: any;
}

export interface TableProps<T extends TableData = TableData> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  height?: number;
  rowHeight?: number;
  overscan?: number;
  onRowClick?: (record: T, index: number) => void;
  onCellEdit?: (record: T, column: TableColumn<T>, value: any) => void;
  onSort?: (column: TableColumn<T>, direction: 'asc' | 'desc' | null) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  sortable?: boolean;
  editable?: boolean;
  virtualScrollEnabled?: boolean;
  infiniteScrollEnabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface SortState {
  column: string | null;
  direction: 'asc' | 'desc' | null;
}

export interface EditingCell {
  rowId: string | number;
  columnId: string;
  value: any;
}

export interface VirtualScrollState {
  startIndex: number;
  endIndex: number;
  offsetY: number;
}
