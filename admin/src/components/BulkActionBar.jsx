import React from 'react';
import { CheckSquare, Edit3, Trash2, X } from 'lucide-react';

export default function BulkActionBar({
  selectedCount,
  totalCount,
  allSelected,
  onToggleAll,
  onClear,
  onDelete,
  updateLabel = 'Bulk Update',
  onUpdate
}) {
  if (totalCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-red-50/70 px-4 py-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleAll}
          className="inline-flex items-center gap-2 text-xs font-black text-red-700 hover:text-red-900"
        >
          <CheckSquare size={16} />
          {allSelected ? 'Deselect all' : 'Select all visible'}
        </button>
        <span className="text-xs font-bold text-slate-600">{selectedCount} selected</span>
      </div>

      {selectedCount > 0 && (
        <div className="flex items-center gap-2">
          {onUpdate && (
            <button
              type="button"
              onClick={onUpdate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-black text-blue-700 hover:bg-blue-50"
            >
              <Edit3 size={13} />
              {updateLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-black text-red-700 hover:bg-red-50"
          >
            <Trash2 size={13} />
            Delete selected
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
            title="Clear selection"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
