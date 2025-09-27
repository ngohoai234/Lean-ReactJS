import React, { useState, useMemo, useCallback } from 'react';
import Table from '../components/table';
import type { TableColumn } from '../types/table';

interface User {
  id: string;
  name: string;
  email: string;
  age: number;
  department: string;
  position: string;
  salary: number;
  status: 'active' | 'inactive';
  joinDate: string;
}

const TableExample: React.FC = () => {
  const [users, setUsers] = useState<User[]>(() => 
    Array.from({ length: 1000 }, (_, index) => ({
      id: `user-${index + 1}`,
      name: `User ${index + 1}`,
      email: `user${index + 1}@example.com`,
      age: 20 + (index % 40),
      department: ['Engineering', 'Marketing', 'Sales', 'HR'][index % 4],
      position: ['Junior', 'Senior', 'Lead', 'Manager'][index % 4],
      salary: 50000 + (index % 100) * 1000,
      status: index % 3 === 0 ? 'inactive' : 'active',
      joinDate: new Date(2020 + (index % 4), index % 12, (index % 28) + 1).toLocaleDateString(),
    }))
  );

  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // Define table columns with merged headers
  const columns: TableColumn<User>[] = useMemo(() => [
    {
      id: 'basic-info',
      key: 'name', // This won't be used since it has children
      title: 'Basic Information',
      children: [
        {
          id: 'name',
          key: 'name',
          title: 'Name',
          width: 150,
          sortable: true,
          editable: true,
          fixed: 'left',
        },
        {
          id: 'email',
          key: 'email',
          title: 'Email',
          width: 200,
          sortable: true,
          editable: true,
        },
        {
          id: 'age',
          key: 'age',
          title: 'Age',
          width: 80,
          sortable: true,
          editable: true,
          sorter: (a, b) => a.age - b.age,
        },
      ],
    },
    {
      id: 'work-info',
      key: 'department', // This won't be used since it has children
      title: 'Work Information',
      children: [
        {
          id: 'department',
          key: 'department',
          title: 'Department',
          width: 120,
          sortable: true,
          editable: true,
        },
        {
          id: 'position',
          key: 'position',
          title: 'Position',
          width: 120,
          sortable: true,
          editable: true,
        },
        {
          id: 'salary',
          key: 'salary',
          title: 'Salary',
          width: 120,
          sortable: true,
          editable: true,
          render: (value: number) => `$${value.toLocaleString()}`,
          editRender: (value: number, _record: User, _index: number, onSave: (value: any) => void) => (
            <input
              type="number"
              defaultValue={value}
              onBlur={(e) => onSave(Number(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onSave(Number((e.target as HTMLInputElement).value));
                }
              }}
              style={{
                width: '100%',
                padding: '8px',
                border: '2px solid #1976d2',
                outline: 'none',
              }}
            />
          ),
        },
      ],
    },
    {
      id: 'status',
      key: 'status',
      title: 'Status',
      width: 100,
      sortable: true,
      render: (status: string) => (
        <span
          style={{
            padding: '4px 12px',
            borderRadius: '16px',
            backgroundColor: status === 'active' ? '#e8f5e8' : '#ffeaa7',
            color: status === 'active' ? '#2d7d32' : '#f57f17',
            fontSize: '12px',
            fontWeight: '600',
          }}
        >
          {status.toUpperCase()}
        </span>
      ),
    },
    {
      id: 'joinDate',
      key: 'joinDate',
      title: 'Join Date',
      width: 120,
      sortable: true,
      fixed: 'right',
    },
  ], []);

  // Handle cell edit
  const handleCellEdit = useCallback((record: User, column: TableColumn<User>, value: any) => {
    setUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === record.id ? { ...user, [column.key]: value } : user
      )
    );
  }, []);

  // Handle row click
  const handleRowClick = useCallback((record: User, index: number) => {
    console.log('Row clicked:', record, 'Index:', index);
  }, []);

  // Handle sort
  const handleSort = useCallback((column: TableColumn<User>, direction: 'asc' | 'desc' | null) => {
    console.log('Sort:', column.title, direction);
  }, []);

  // Handle load more (for infinite scroll demo)
  const handleLoadMore = useCallback(() => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      const currentLength = users.length;
      const newUsers = Array.from({ length: 50 }, (_, index) => ({
        id: `user-${currentLength + index + 1}`,
        name: `User ${currentLength + index + 1}`,
        email: `user${currentLength + index + 1}@example.com`,
        age: 20 + ((currentLength + index) % 40),
        department: ['Engineering', 'Marketing', 'Sales', 'HR'][(currentLength + index) % 4],
        position: ['Junior', 'Senior', 'Lead', 'Manager'][(currentLength + index) % 4],
        salary: 50000 + ((currentLength + index) % 100) * 1000,
        status: (currentLength + index) % 3 === 0 ? 'inactive' as const : 'active' as const,
        joinDate: new Date(2020 + ((currentLength + index) % 4), (currentLength + index) % 12, ((currentLength + index) % 28) + 1).toLocaleDateString(),
      }));
      
      setUsers(prev => [...prev, ...newUsers]);
      setLoading(false);
      
      // Stop loading more after 2000 items
      if (users.length + newUsers.length >= 2000) {
        setHasMore(false);
      }
    }, 1000);
  }, [users.length]);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Advanced Table Component Demo</h1>
      <p>
        This table demonstrates all the requested features:
        <br />• Merged headers (Basic Information, Work Information)
        <br />• Sorting (click on column headers)
        <br />• Editing (click on cells in Name, Email, Age, Department, Position, Salary columns)
        <br />• Virtual scrolling (handles 1000+ rows efficiently)
        <br />• Fixed columns (Name is fixed left, Join Date is fixed right)
        <br />• Custom rendering (Status with colored badges, Salary with formatting)
      </p>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Table with Virtual Scrolling</h2>
        <Table
          columns={columns}
          data={users}
          height={600}
          rowHeight={56}
          sortable={true}
          editable={true}
          virtualScrollEnabled={true}
          onRowClick={handleRowClick}
          onCellEdit={handleCellEdit}
          onSort={handleSort}
          style={{ marginBottom: '20px' }}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>Table with Infinite Scrolling</h2>
        <Table
          columns={columns}
          data={users}
          height={400}
          rowHeight={56}
          sortable={true}
          editable={true}
          infiniteScrollEnabled={true}
          virtualScrollEnabled={false}
          onRowClick={handleRowClick}
          onCellEdit={handleCellEdit}
          onSort={handleSort}
          onLoadMore={handleLoadMore}
          hasMore={hasMore}
          loading={loading}
        />
      </div>
    </div>
  );
};

export default TableExample;
