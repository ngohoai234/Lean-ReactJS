# Advanced Table Component

A comprehensive, feature-rich table component built with React and TypeScript that supports virtual scrolling, infinite scrolling, sorting, editing, and merged headers.

## Features

- ✅ **Pure ReactJS and TypeScript** - Built with modern React patterns and full TypeScript support
- ✅ **Column-based Configuration** - Define table structure through props
- ✅ **Merged Headers** - Support for multi-level headers and column grouping
- ✅ **Editable Cells** - Click-to-edit functionality with custom editors
- ✅ **Sorting** - Built-in sorting with custom sort functions
- ✅ **Virtual Scrolling** - Efficient rendering of large datasets
- ✅ **Infinite Scrolling** - Load more data as user scrolls
- ✅ **Fixed Columns** - Pin columns to left or right side
- ✅ **Custom Rendering** - Custom cell renderers for rich content
- ✅ **Responsive Design** - Mobile-friendly with modern styling

## Installation

The table component is already built into your project. Import it from:

```tsx
import Table from "./components/table";
import type { TableColumn, TableProps } from "./types/table";
```

## Basic Usage

```tsx
import React from "react";
import Table from "./components/table";
import type { TableColumn } from "./types/table";

interface User {
  id: string;
  name: string;
  email: string;
  age: number;
}

const MyComponent = () => {
  const columns: TableColumn<User>[] = [
    {
      id: "name",
      key: "name",
      title: "Name",
      width: 150,
      sortable: true,
      editable: true,
    },
    {
      id: "email",
      key: "email",
      title: "Email",
      width: 200,
      sortable: true,
    },
    {
      id: "age",
      key: "age",
      title: "Age",
      width: 80,
      sortable: true,
      sorter: (a, b) => a.age - b.age,
    },
  ];

  const data: User[] = [
    { id: "1", name: "John Doe", email: "john@example.com", age: 30 },
    { id: "2", name: "Jane Smith", email: "jane@example.com", age: 25 },
  ];

  return (
    <Table
      columns={columns}
      data={data}
      height={400}
      sortable
      editable
      virtualScrollEnabled
    />
  );
};
```

## Advanced Features

### Merged Headers

Create multi-level headers by nesting columns:

```tsx
const columns: TableColumn<User>[] = [
  {
    id: "personal",
    key: "name", // This won't be used since it has children
    title: "Personal Information",
    children: [
      {
        id: "name",
        key: "name",
        title: "Full Name",
        sortable: true,
      },
      {
        id: "age",
        key: "age",
        title: "Age",
        sortable: true,
      },
    ],
  },
  {
    id: "contact",
    key: "email",
    title: "Contact",
    children: [
      {
        id: "email",
        key: "email",
        title: "Email",
        sortable: true,
      },
    ],
  },
];
```

### Custom Rendering

```tsx
{
  id: 'status',
  key: 'status',
  title: 'Status',
  render: (status: string) => (
    <span
      style={{
        padding: '4px 12px',
        borderRadius: '16px',
        backgroundColor: status === 'active' ? '#e8f5e8' : '#ffeaa7',
        color: status === 'active' ? '#2d7d32' : '#f57f17',
      }}
    >
      {status.toUpperCase()}
    </span>
  ),
}
```

### Custom Editing

```tsx
{
  id: 'salary',
  key: 'salary',
  title: 'Salary',
  editable: true,
  render: (value: number) => `$${value.toLocaleString()}`,
  editRender: (value: number, record, index, onSave) => (
    <input
      type="number"
      defaultValue={value}
      onBlur={(e) => onSave(Number(e.target.value))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          onSave(Number((e.target as HTMLInputElement).value));
        }
      }}
      style={{ width: '100%', padding: '8px' }}
    />
  ),
}
```

### Fixed Columns

```tsx
{
  id: 'name',
  key: 'name',
  title: 'Name',
  fixed: 'left', // or 'right'
}
```

### Virtual Scrolling

```tsx
<Table
  columns={columns}
  data={largeDataset}
  height={600}
  rowHeight={48}
  virtualScrollEnabled={true}
  overscan={5} // Number of extra rows to render
/>
```

### Infinite Scrolling

```tsx
<Table
  columns={columns}
  data={data}
  infiniteScrollEnabled={true}
  hasMore={hasMoreData}
  onLoadMore={loadMoreData}
  loading={isLoading}
/>
```

## Props API

### TableProps

| Prop                    | Type                                                                   | Default  | Description                                |
| ----------------------- | ---------------------------------------------------------------------- | -------- | ------------------------------------------ |
| `columns`               | `TableColumn<T>[]`                                                     | Required | Column definitions                         |
| `data`                  | `T[]`                                                                  | Required | Data array                                 |
| `loading`               | `boolean`                                                              | `false`  | Loading state                              |
| `height`                | `number`                                                               | `400`    | Table height in pixels                     |
| `rowHeight`             | `number`                                                               | `48`     | Row height for virtual scrolling           |
| `overscan`              | `number`                                                               | `5`      | Extra rows to render for virtual scrolling |
| `sortable`              | `boolean`                                                              | `true`   | Enable sorting                             |
| `editable`              | `boolean`                                                              | `false`  | Enable editing                             |
| `virtualScrollEnabled`  | `boolean`                                                              | `true`   | Enable virtual scrolling                   |
| `infiniteScrollEnabled` | `boolean`                                                              | `false`  | Enable infinite scrolling                  |
| `hasMore`               | `boolean`                                                              | `false`  | More data available for infinite scroll    |
| `onRowClick`            | `(record: T, index: number) => void`                                   | -        | Row click handler                          |
| `onCellEdit`            | `(record: T, column: TableColumn<T>, value: any) => void`              | -        | Cell edit handler                          |
| `onSort`                | `(column: TableColumn<T>, direction: 'asc' \| 'desc' \| null) => void` | -        | Sort handler                               |
| `onLoadMore`            | `() => void`                                                           | -        | Load more handler for infinite scroll      |

### TableColumn

| Prop         | Type                                                                                      | Default  | Description                      |
| ------------ | ----------------------------------------------------------------------------------------- | -------- | -------------------------------- |
| `id`         | `string`                                                                                  | Required | Unique column identifier         |
| `key`        | `keyof T`                                                                                 | Required | Data property key                |
| `title`      | `string`                                                                                  | Required | Column header title              |
| `width`      | `number`                                                                                  | -        | Column width                     |
| `minWidth`   | `number`                                                                                  | -        | Minimum column width             |
| `maxWidth`   | `number`                                                                                  | -        | Maximum column width             |
| `sortable`   | `boolean`                                                                                 | `false`  | Enable sorting for this column   |
| `editable`   | `boolean`                                                                                 | `false`  | Enable editing for this column   |
| `fixed`      | `'left' \| 'right'`                                                                       | -        | Fix column position              |
| `children`   | `TableColumn<T>[]`                                                                        | -        | Child columns for merged headers |
| `render`     | `(value: any, record: T, index: number) => React.ReactNode`                               | -        | Custom cell renderer             |
| `editRender` | `(value: any, record: T, index: number, onSave: (value: any) => void) => React.ReactNode` | -        | Custom edit renderer             |
| `sorter`     | `(a: T, b: T) => number`                                                                  | -        | Custom sort function             |

## Utility Functions

The table comes with utility functions for common column types:

```tsx
import {
  createNumberColumn,
  createDateColumn,
  createCurrencyColumn,
} from "./lib/table-utils";

// Number column with automatic formatting and sorting
const ageColumn = createNumberColumn({
  id: "age",
  key: "age",
  title: "Age",
});

// Date column with automatic date parsing and sorting
const dateColumn = createDateColumn({
  id: "joinDate",
  key: "joinDate",
  title: "Join Date",
});

// Currency column with automatic formatting
const salaryColumn = createCurrencyColumn({
  id: "salary",
  key: "salary",
  title: "Salary",
});
```

## Styling

The table comes with built-in CSS that you can customize by overriding the classes:

- `.table-container` - Main container
- `.table-header` - Header section
- `.table-body` - Body section
- `.table-cell-input` - Edit input styling

## Performance

- **Virtual Scrolling**: Renders only visible rows for datasets with thousands of items
- **Memoization**: Uses React.memo and useMemo for optimal re-rendering
- **Efficient Sorting**: Only re-sorts when necessary
- **Minimal Re-renders**: Optimized event handlers and state management

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers with touch scrolling support
- IE11+ (with polyfills for modern JavaScript features)
