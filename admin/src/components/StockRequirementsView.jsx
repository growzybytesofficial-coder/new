import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarClock,
  Download,
  Mail,
  Package,
  Phone,
  RefreshCw,
  Search,
} from 'lucide-react';
import { apiFetch } from '../utils/api.js';
import { arrayToCsv, downloadFile } from '../utils/dataTransfer.js';
import Pagination from './Pagination.jsx';
import useAdminPageSize from '../hooks/useAdminPageSize.js';

const requestStatuses = ['New', 'Contacted', 'Restocked', 'Closed'];
const exportColumns = [
  { key: 'customerName', label: 'Customer Name' },
  { key: 'customerEmail', label: 'Email' },
  { key: 'customerPhone', label: 'Phone' },
  { key: 'productName', label: 'Product' },
  { key: 'productSku', label: 'SKU' },
  { key: 'productId', label: 'Product ID' },
  { key: 'quantity', label: 'Required Quantity' },
  { key: 'notes', label: 'Extra Requirement' },
  { key: 'status', label: 'Request Status' },
  { key: 'createdAt', label: 'Requested At' },
];

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN');
};

export default function StockRequirementsView() {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useAdminPageSize(10);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingError, setLoadingError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [sortOption, setSortOption] = useState('default');

  const loadRequests = async () => {
    setIsLoading(true);
    setLoadingError('');
    try {
      const response = await apiFetch('/api/stock-requirements');
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success || !Array.isArray(payload.requests)) {
        throw new Error(payload.message || `Requests could not be loaded (${response.status}).`);
      }
      setRequests(payload.requests);
    } catch (error) {
      setLoadingError(error.message || 'Requests could not be loaded.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesStatus = statusFilter === 'All' || request.status === statusFilter;
      const searchable = [
        request.customerName,
        request.customerEmail,
        request.customerPhone,
        request.productName,
        request.productSku,
        request.productId,
        request.notes,
      ].join(' ').toLowerCase();
      return matchesStatus && (!term || searchable.includes(term));
    }).sort((a, b) => {
      if (sortOption === 'customer-asc') return (a.customerName || '').localeCompare(b.customerName || '', undefined, { sensitivity: 'base' });
      if (sortOption === 'customer-desc') return (b.customerName || '').localeCompare(a.customerName || '', undefined, { sensitivity: 'base' });
      if (sortOption === 'product-asc') return (a.productName || '').localeCompare(b.productName || '', undefined, { numeric: true, sensitivity: 'base' });
      if (sortOption === 'product-desc') return (b.productName || '').localeCompare(a.productName || '', undefined, { numeric: true, sensitivity: 'base' });
      return 0;
    });
  }, [requests, search, statusFilter, sortOption]);
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage) || 1;
  const visibleRequests = filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, sortOption]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const downloadCsv = () => {
    if (!requests.length) return;
    const rows = requests.map((request) => ({
      ...request,
      createdAt: formatDate(request.createdAt),
    }));
    downloadFile(
      arrayToCsv(rows, exportColumns),
      `out_of_stock_requirements_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const updateStatus = async (request, status) => {
    setUpdatingId(request.id);
    try {
      const response = await apiFetch(`/api/stock-requirements/${encodeURIComponent(request.id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success || !payload.request) {
        throw new Error(payload.message || `Status update failed (${response.status}).`);
      }
      setRequests((current) => current.map((item) => item.id === request.id ? payload.request : item));
    } catch (error) {
      setLoadingError(error.message || 'Request status could not be updated.');
    } finally {
      setUpdatingId('');
    }
  };

  const newRequestsCount = requests.filter((request) => request.status === 'New').length;
  const restockedCount = requests.filter((request) => request.status === 'Restocked').length;

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-2 text-red-700">
            <BellRing size={18} />
            <h1 className="text-lg font-black uppercase tracking-wide text-slate-900">
              Out-of-Stock Requirement Clients
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Customer contact details, requested products, quantities and follow-up status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadRequests}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={!requests.length}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-black text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={15} />
            Download CSV ({requests.length})
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">New requests</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{newRequestsCount}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Marked restocked</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{restockedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">All requests</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{requests.length}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <label className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer, product, SKU, email or phone"
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold outline-none focus:border-red-400"
          aria-label="Filter requests by status"
        >
          <option value="All">All statuses</option>
          {requestStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <select
          value={sortOption}
          onChange={(event) => {
            setSortOption(event.target.value);
            setCurrentPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold outline-none focus:border-red-400"
          aria-label="Sort stock requests"
        >
          <option value="default">Default Order</option>
          <option value="customer-asc">Customer Name: A-Z</option>
          <option value="customer-desc">Customer Name: Z-A</option>
          <option value="product-asc">Product Name: A-Z</option>
          <option value="product-desc">Product Name: Z-A</option>
        </select>
      </div>

      {loadingError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {loadingError}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <p className="p-8 text-center text-sm font-semibold text-slate-500">Loading restock requests…</p>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 text-center">
            <Package size={28} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">
              {requests.length ? 'No requests match these filters.' : 'No out-of-stock requests yet.'}
            </p>
            <p className="mt-1 text-xs text-slate-500">New customer requests will appear here.</p>
          </div>
        ) : (
          <>
            <div className="space-y-3 p-3 lg:hidden">
              {visibleRequests.map((request) => (
                <article key={request.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-black text-slate-900">{request.customerName}</p>
                      <p className="mt-1 break-words text-xs font-bold text-slate-700">{request.productName}</p>
                      <p className="mt-1 text-[10px] text-slate-500">SKU: {request.productSku || 'N/A'}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                      {formatDate(request.createdAt)}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-slate-600">
                    <a href={`mailto:${request.customerEmail}`} className="break-all hover:text-red-700">
                      {request.customerEmail}
                    </a>
                    <a href={`tel:${request.customerPhone}`} className="hover:text-red-700">
                      {request.customerPhone}
                    </a>
                  </div>
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs">
                    <p className="font-black text-slate-800">
                      Required quantity: {Number(request.quantity) || 1} unit(s)
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">
                      {request.notes || 'No extra requirements'}
                    </p>
                  </div>
                  <label className="mt-3 block text-[10px] font-black uppercase tracking-wide text-slate-500">
                    Follow-up status
                    <select
                      value={request.status}
                      onChange={(event) => updateStatus(request, event.target.value)}
                      disabled={updatingId === request.id}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-red-400 disabled:opacity-60"
                      aria-label={`Update status for ${request.customerName}'s ${request.productName} request`}
                    >
                      {requestStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </label>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Product requirement</th>
                  <th className="px-4 py-3">Qty / notes</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Follow-up status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRequests.map((request) => (
                  <tr key={request.id} className="align-top transition hover:bg-slate-50/70">
                    <td className="px-4 py-4">
                      <p className="font-black text-slate-900">{request.customerName}</p>
                    </td>
                    <td className="space-y-1 px-4 py-4 text-slate-600">
                      <a href={`mailto:${request.customerEmail}`} className="flex items-center gap-1.5 hover:text-red-700">
                        <Mail size={13} /> {request.customerEmail}
                      </a>
                      <a href={`tel:${request.customerPhone}`} className="flex items-center gap-1.5 hover:text-red-700">
                        <Phone size={13} /> {request.customerPhone}
                      </a>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-bold text-slate-900">{request.productName}</p>
                      <p className="mt-1 text-[10px] text-slate-500">SKU: {request.productSku || 'N/A'}</p>
                    </td>
                    <td className="max-w-[260px] px-4 py-4">
                      <p className="font-black text-slate-800">{Number(request.quantity) || 1} unit(s)</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">{request.notes || 'No extra notes'}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <CalendarClock size={13} /> {formatDate(request.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={request.status}
                        onChange={(event) => updateStatus(request, event.target.value)}
                        disabled={updatingId === request.id}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-bold text-slate-700 outline-none focus:border-red-400 disabled:opacity-60"
                        aria-label={`Update status for ${request.customerName}'s ${request.productName} request`}
                      >
                        {requestStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-center text-xs font-semibold text-slate-400 sm:text-left">
          Showing {filteredRequests.length ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredRequests.length)} of {filteredRequests.length} matching requests
        </p>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          pageSize={itemsPerPage}
          onPageSizeChange={(pageSize) => {
            setItemsPerPage(pageSize);
            setCurrentPage(1);
          }}
          label="requests"
        />
      </div>
    </section>
  );
}
