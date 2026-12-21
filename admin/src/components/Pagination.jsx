import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  label = 'records',
  pageSize,
  onPageSizeChange,
}) {
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize ?? ''));

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    setPageSizeInput(String(pageSize ?? ''));
  }, [pageSize]);

  const jumpToPage = (event) => {
    event.preventDefault();
    const requestedPage = Number(pageInput);
    if (!Number.isInteger(requestedPage)) {
      setPageInput(String(currentPage));
      return;
    }

    const nextPage = Math.min(totalPages, Math.max(1, requestedPage));
    onPageChange(nextPage);
    setPageInput(String(nextPage));
  };

  const applyPageSize = (event) => {
    event.preventDefault();
    const requestedSize = Number(pageSizeInput);
    if (!Number.isInteger(requestedSize) || requestedSize < 1 || requestedSize > 1000) {
      setPageSizeInput(String(pageSize));
      return;
    }

    onPageSizeChange(requestedSize);
    onPageChange(1);
  };

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      {pageSize !== undefined && onPageSizeChange && (
        <form onSubmit={applyPageSize} className="flex items-center justify-center gap-1.5">
          <label htmlFor={`page-size-${label}`} className="whitespace-nowrap text-[11px] font-bold text-slate-700">
            Rows per page
          </label>
          <input
            id={`page-size-${label}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            aria-label={`Rows per page for ${label}`}
            value={pageSizeInput}
            onChange={(event) => setPageSizeInput(event.target.value)}
            className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-1 text-center text-[11px] font-bold text-slate-700 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-100"
          />
          <button
            type="submit"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100"
          >
            Apply
          </button>
        </form>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label={`Previous ${label} page`}
          >
            <ChevronLeft size={15} />
          </button>

          <form onSubmit={jumpToPage} className="flex items-center gap-1.5">
            <label htmlFor={`page-number-${label}`} className="text-[11px] font-bold text-slate-700">Page</label>
            <input
              id={`page-number-${label}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={totalPages}
              step={1}
              aria-label={`${label} page number`}
              value={pageInput}
              onChange={(event) => setPageInput(event.target.value)}
              className="h-8 w-12 rounded-lg border border-slate-200 bg-white px-1 text-center text-[11px] font-bold text-slate-700 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-100"
            />
            <span className="whitespace-nowrap text-[11px] font-bold text-slate-500">of {totalPages}</span>
            <button
              type="submit"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100"
            >
              Go
            </button>
          </form>

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label={`Next ${label} page`}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
