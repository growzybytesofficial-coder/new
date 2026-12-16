import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ currentPage, totalPages, onPageChange, label = 'records' }) {
  const [pageInput, setPageInput] = useState(String(currentPage));

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  if (totalPages <= 1) return null;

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

  return (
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
  );
}
