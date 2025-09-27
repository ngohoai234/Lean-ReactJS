import React, { useRef, useCallback, useMemo } from "react";
import type { TableProps, TableData, TableColumn } from "../types/table";
import {
  useTableSort,
  useVirtualScroll,
  useInfiniteScroll,
  useTableEdit,
} from "../hooks/useTable";
import { flattenColumns, buildHeaderRows } from "../utils/table";
import "./Table.css";

const Table = <T extends TableData = TableData>({
  columns,
  data,
  loading = false,
  height = 400,
  rowHeight = 48,
  overscan = 5,
  onRowClick,
  onCellEdit,
  onSort,
  onLoadMore,
  hasMore = false,
  sortable = true,
  editable = false,
  virtualScrollEnabled = true,
  infiniteScrollEnabled = false,
  className = "",
  style = {},
}: TableProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const containerHeight = height;

  // Flatten columns for data access
  const flatColumns = useMemo(() => flattenColumns(columns), [columns]);

  // Build header structure for merged headers
  const headerRows = useMemo(() => buildHeaderRows(columns), [columns]);

  // Sorting functionality
  const { sortState, handleSort, sortedData } = useTableSort(
    data,
    flatColumns,
    onSort
  );

  // Virtual scrolling
  const { scrollState, handleScroll: handleVirtualScroll } = useVirtualScroll(
    containerHeight,
    rowHeight,
    sortedData.length,
    overscan
  );

  // Infinite scrolling
  const { handleScroll: handleInfiniteScroll } = useInfiniteScroll(
    onLoadMore,
    hasMore
  );

  // Editing functionality
  const { startEdit, cancelEdit, saveEdit, isEditing } =
    useTableEdit(onCellEdit);

  // Combined scroll handler
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop } = e.currentTarget;

      if (virtualScrollEnabled) {
        handleVirtualScroll(scrollTop);
      }

      if (infiniteScrollEnabled) {
        handleInfiniteScroll(e);
      }
    },
    [
      virtualScrollEnabled,
      infiniteScrollEnabled,
      handleVirtualScroll,
      handleInfiniteScroll,
    ]
  );

  // Get visible data based on virtual scrolling
  const visibleData = useMemo(() => {
    if (!virtualScrollEnabled) {
      return sortedData;
    }
    return sortedData.slice(scrollState.startIndex, scrollState.endIndex + 1);
  }, [
    virtualScrollEnabled,
    sortedData,
    scrollState.startIndex,
    scrollState.endIndex,
  ]);

  // Calculate total height for virtual scrolling
  const totalHeight = useMemo(() => {
    return sortedData.length * rowHeight;
  }, [sortedData.length, rowHeight]);

  // Render sort icon
  const renderSortIcon = (column: TableColumn<T>) => {
    if (!column.sortable || !sortable) return null;

    const isActive = sortState.column === column.id;
    let icon = "↕️";

    if (isActive) {
      icon = sortState.direction === "asc" ? "↑" : "↓";
    }

    return (
      <span className={`sort-icon ${isActive ? "active" : ""}`}>{icon}</span>
    );
  };

  // Render table header
  const renderHeader = () => (
    <thead className="table-header">
      {headerRows.map((row, rowIndex) => (
        <tr key={rowIndex}>
          {row.map((column) => (
            <th
              key={column.id}
              colSpan={column.colSpan}
              rowSpan={column.rowSpan}
              style={{
                minWidth: column.minWidth,
                width: column.width,
                maxWidth: column.maxWidth,
              }}
              className={`${column.sortable && sortable ? "sortable" : ""} ${
                column.fixed ? `table-fixed-${column.fixed}` : ""
              }`}
              onClick={() => column.sortable && sortable && handleSort(column)}
            >
              {column.title}
              {renderSortIcon(column)}
            </th>
          ))}
        </tr>
      ))}
    </thead>
  );

  // Render editable cell
  const renderEditableCell = (
    value: any,
    record: T,
    column: TableColumn<T>,
    rowIndex: number
  ) => {
    const isCurrentlyEditing = isEditing(record.id, column.id);

    if (isCurrentlyEditing) {
      if (column.editRender) {
        return column.editRender(value, record, rowIndex, (newValue) => {
          saveEdit(record, column, newValue);
        });
      }

      return (
        <input
          className="table-cell-input"
          type="text"
          defaultValue={value}
          autoFocus
          onBlur={(e) => saveEdit(record, column, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              saveEdit(record, column, (e.target as HTMLInputElement).value);
            } else if (e.key === "Escape") {
              cancelEdit();
            }
          }}
          onClick={(e) => e.stopPropagation()}
        />
      );
    }

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (column.editable && editable) {
            startEdit(record.id, column.id, value);
          }
        }}
      >
        {column.render ? column.render(value, record, rowIndex) : value}
      </div>
    );
  };

  // Render table body
  const renderBody = () => {
    const startIndex = virtualScrollEnabled ? scrollState.startIndex : 0;

    return (
      <tbody className="table-body">
        {virtualScrollEnabled && scrollState.offsetY > 0 && (
          <tr>
            <td
              colSpan={flatColumns.length}
              className="table-virtual-spacer"
              style={{
                height: scrollState.offsetY,
                padding: 0,
                border: "none",
              }}
            />
          </tr>
        )}

        {visibleData.map((record, index) => {
          const actualIndex = startIndex + index;
          return (
            <tr
              key={record.id}
              style={{ height: rowHeight }}
              onClick={() => onRowClick?.(record, actualIndex)}
            >
              {flatColumns.map((column) => {
                const value = record[column.key];
                return (
                  <td
                    key={column.id}
                    style={{
                      minWidth: column.minWidth,
                      width: column.width,
                      maxWidth: column.maxWidth,
                    }}
                    className={`${
                      column.editable && editable ? "editable" : ""
                    } ${isEditing(record.id, column.id) ? "editing" : ""} ${
                      column.fixed ? `table-fixed-${column.fixed}` : ""
                    }`}
                  >
                    {column.editable && editable
                      ? renderEditableCell(value, record, column, actualIndex)
                      : column.render
                      ? column.render(value, record, actualIndex)
                      : value}
                  </td>
                );
              })}
            </tr>
          );
        })}

        {virtualScrollEnabled &&
          scrollState.offsetY + visibleData.length * rowHeight <
            totalHeight && (
            <tr>
              <td
                colSpan={flatColumns.length}
                className="table-virtual-spacer"
                style={{
                  height:
                    totalHeight -
                    scrollState.offsetY -
                    visibleData.length * rowHeight,
                  padding: 0,
                  border: "none",
                }}
              />
            </tr>
          )}
      </tbody>
    );
  };

  // Render loading state
  if (loading && data.length === 0) {
    return (
      <div
        className={`table-container ${className}`}
        style={{ height, ...style }}
      >
        <div className="table-loading">Loading...</div>
      </div>
    );
  }

  // Render empty state
  if (!loading && data.length === 0) {
    return (
      <div
        className={`table-container ${className}`}
        style={{ height, ...style }}
      >
        <div className="table-no-data">No data available</div>
      </div>
    );
  }

  return (
    <div
      className={`table-container ${className}`}
      style={{ height, ...style }}
      ref={containerRef}
      onScroll={handleScroll}
    >
      <table className="table">
        {renderHeader()}
        {renderBody()}
      </table>

      {infiniteScrollEnabled && hasMore && loading && (
        <div className="table-load-more">
          <div>Loading more...</div>
        </div>
      )}

      {infiniteScrollEnabled && hasMore && !loading && (
        <div className="table-load-more">
          <button onClick={onLoadMore}>Load More</button>
        </div>
      )}
    </div>
  );
};

export default Table;
