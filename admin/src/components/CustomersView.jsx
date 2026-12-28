import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  Clock,
  Gift,
  Award,
  AlertTriangle,
  UserCheck,
  UserX,
  Phone,
  Mail,
  MapPin,
  Building,
  TrendingUp,
  Percent,
  Download,
  Upload,
  Pencil,
  Trash2
} from 'lucide-react';
import ImportModal from './ImportModal.jsx';
import ExportModal from './ExportModal.jsx';
import EditCustomerModal from './EditCustomerModal.jsx';
import DeleteConfirmModal from './DeleteConfirmModal.jsx';
import BulkActionBar from './BulkActionBar.jsx';
import Pagination from './Pagination.jsx';
import { customerExportColumns, sampleCustomerTemplate } from '../utils/dataTransfer.js';
import { apiFetch } from '../utils/api.js';
import useAdminPageSize from '../hooks/useAdminPageSize.js';

export default function CustomersView({
  customers = [],
  setCustomers,
  isFetchingCustomers = false,
  fetchCustomers,
  showToast,
  canManageCashbacks = false,
  initialSubTab = 'all' // 'all', 'pending_approval', 'dead', 'referral', 'pending_reg'
}) {
  const [subTab, setSubTab] = useState(initialSubTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('All');
  const [sortOption, setSortOption] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useAdminPageSize(10);

  // Import / Export modal states
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Edit / Delete modal states
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);

  // Local state for dynamic list of customers to allow mock approvals/updates
  const [localCustomers, setLocalCustomers] = useState([]);

  // Keep the visible list aligned with the persisted parent state.
  useEffect(() => {
    setLocalCustomers(Array.isArray(customers) ? customers : []);
  }, [customers]);

  // Handle Tab Switch from parent submenus
  useEffect(() => {
    setSubTab(initialSubTab);
    setCurrentPage(1);
  }, [initialSubTab]);

  // Actions
  const persistCustomers = (nextCustomers) => {
    localStorage.setItem('admin_customers', JSON.stringify(nextCustomers));
    setLocalCustomers(nextCustomers);
    setCustomers?.(nextCustomers);
  };

  const getCustomerApiHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
    'Content-Type': 'application/json',
  });

  const updateCustomerRecord = async (id, changes) => {
    const response = await apiFetch(`/api/auth/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getCustomerApiHeaders(),
      body: JSON.stringify(changes),
    });
    const payload = await response.json();
    if (!response.ok || !payload.success || !payload.user) {
      throw new Error(payload.message || `Customer update failed (${response.status})`);
    }
    const previous = localCustomers.find(customer => customer._id === id);
    return { ...payload.user, orderCount: previous?.orderCount ?? 0, totalSpent: previous?.totalSpent ?? 0 };
  };

  const approveWholesaler = async (id) => {
    try {
      const updated = await updateCustomerRecord(id, { role: 'wholesaler', status: 'Active', isBlocked: false });
      persistCustomers(localCustomers.map(customer => customer._id === id ? updated : customer));
      showToast('Customer B2B trade account approved! Wholesaler status is active.');
    } catch (error) {
      showToast(error.message || 'Customer approval failed.', 'error');
    }
  };

  const suspendCustomer = async (id) => {
    try {
      const updated = await updateCustomerRecord(id, { status: 'Suspended', isBlocked: true });
      persistCustomers(localCustomers.map(customer => customer._id === id ? updated : customer));
      showToast('Customer login session suspended.', 'error');
    } catch (error) {
      showToast(error.message || 'Customer suspension failed.', 'error');
    }
  };

  const activateCustomer = async (id) => {
    try {
      const updated = await updateCustomerRecord(id, { status: 'Active', isBlocked: false });
      persistCustomers(localCustomers.map(customer => customer._id === id ? updated : customer));
      showToast('Customer login restored to active state.');
    } catch (error) {
      showToast(error.message || 'Customer activation failed.', 'error');
    }
  };

  const adjustCashback = async (id, amount) => {
    const customer = localCustomers.find((item) => item._id === id);
    if (!customer) return;
    try {
      const response = await apiFetch(`/api/wallet/admin/customers/${encodeURIComponent(id)}/adjust`, {
        method: 'POST',
        headers: getCustomerApiHeaders(),
        body: JSON.stringify({ amount, note: 'Customer list quick wallet adjustment' }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.user) {
        throw new Error(payload.message || `Wallet adjustment failed (${response.status})`);
      }
      const updated = { ...customer, ...payload.user };
      persistCustomers(localCustomers.map(item => item._id === id ? updated : item));
      showToast(`Adjusted cashback balance for ${updated.name}: ₹${updated.cashbackBalance}`);
    } catch (error) {
      showToast(error.message || 'Cashback adjustment failed.', 'error');
    }
  };

  const handleSaveCustomer = async (customerChanges) => {
    try {
      const updated = await updateCustomerRecord(customerChanges._id, customerChanges);
      persistCustomers(localCustomers.map(customer => customer._id === updated._id ? updated : customer));
      showToast(`Customer profile "${updated.name}" updated successfully!`);
      return true;
    } catch (error) {
      showToast(error.message || 'Customer update failed.', 'error');
      return false;
    }
  };

  const handleDeleteCustomer = async () => {
    if (!deletingCustomer) return false;
    const custId = deletingCustomer._id;
    const custName = deletingCustomer.name;
    try {
      const response = await apiFetch(`/api/auth/users/${encodeURIComponent(custId)}`, {
        method: 'DELETE',
        headers: getCustomerApiHeaders(),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Customer deletion failed (${response.status})`);
      }
      persistCustomers(localCustomers.filter(customer => customer._id !== custId));
      showToast(`Customer account "${custName}" deleted!`, 'info');
      setDeletingCustomer(null);
      return true;
    } catch (error) {
      showToast(error.message || 'Customer deletion failed.', 'error');
      return false;
    }
  };

  const toggleCustomerSelection = (id) => {
    setSelectedCustomerIds(prev => prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]);
  };

  const toggleAllCustomers = () => {
    const visibleIds = currentItems.map(customer => customer._id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedCustomerIds.includes(id));
    setSelectedCustomerIds(prev => allSelected
      ? prev.filter(id => !visibleIds.includes(id))
      : [...new Set([...prev, ...visibleIds])]);
  };

  const handleBulkDeleteCustomers = async () => {
    if (!selectedCustomerIds.length || !window.confirm(`Delete ${selectedCustomerIds.length} selected customer(s)? This cannot be undone.`)) return;
    try {
      const response = await apiFetch('/api/auth/users', {
        method: 'DELETE',
        headers: getCustomerApiHeaders(),
        body: JSON.stringify({ ids: selectedCustomerIds }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Bulk customer deletion failed (${response.status})`);
      }
      const ids = new Set(selectedCustomerIds);
      persistCustomers(localCustomers.filter(customer => !ids.has(customer._id)));
      setSelectedCustomerIds([]);
      showToast(`${ids.size} customer account(s) deleted.`, 'info');
    } catch (error) {
      showToast(error.message || 'Bulk customer deletion failed.', 'error');
    }
  };

  const handleBulkUpdateCustomers = async () => {
    if (!selectedCustomerIds.length) return;
    const field = window.prompt('Bulk update field: status or role');
    if (!field) return;
    const normalizedField = field.trim().toLowerCase();
    if (!['status', 'role'].includes(normalizedField)) return;
    const value = window.prompt(normalizedField === 'role' ? 'Set role: customer, retailer, or wholesaler' : 'Set status: Active or Suspended');
    if (!value) return;
    const normalizedValue = value.trim();
    if (normalizedField === 'status' && !['active', 'suspended'].includes(normalizedValue.toLowerCase())) return;
    if (normalizedField === 'role' && !['customer', 'retailer', 'wholesaler'].includes(normalizedValue.toLowerCase())) return;
    const updatedValue = normalizedField === 'status' ? normalizedValue[0].toUpperCase() + normalizedValue.slice(1).toLowerCase() : normalizedValue.toLowerCase();
    const ids = new Set(selectedCustomerIds);
    const updates = localCustomers
      .filter(customer => ids.has(customer._id))
      .map(customer => ({
        ...customer,
        [normalizedField]: updatedValue,
        ...(normalizedField === 'status' ? { isBlocked: updatedValue === 'Suspended' } : {}),
      }));
    try {
      const response = await apiFetch('/api/auth/users/import', {
        method: 'POST',
        headers: getCustomerApiHeaders(),
        body: JSON.stringify({ users: updates }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !Array.isArray(payload.users)) {
        throw new Error(payload.message || `Bulk customer update failed (${response.status})`);
      }
      const next = localCustomers.map(customer => {
        const updated = payload.users.find(user => user._id === customer._id);
        return updated || customer;
      });
      persistCustomers(next);
      setSelectedCustomerIds([]);
      showToast(`${ids.size} customer account(s) updated successfully.`);
    } catch (error) {
      showToast(error.message || 'Bulk customer update failed.', 'error');
    }
  };

  // Filter Logic based on subTab
  const filtered = localCustomers.filter(c => {
    // Search filter
    const matchesSearch =
      (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phone || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.companyName || '').toLowerCase().includes(searchTerm.toLowerCase());

    // Role filter
    const matchesRole = selectedRole === 'All' || c.role === selectedRole.toLowerCase();

    if (!matchesSearch || !matchesRole) return false;

    // Subtab filter
    if (subTab === 'pending_approval' || subTab === 'pending_reg') {
      return c.status === 'Pending' || c.status === 'PendingApproval';
    }
    if (subTab === 'dead') {
      // Last active > 60 days ago
      if (!c.lastActive) return true;
      const lastActiveDate = new Date(c.lastActive);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      return lastActiveDate < sixtyDaysAgo;
    }
    if (subTab === 'referral') {
      return (c.referralCount || 0) > 0;
    }

    return true;
  }).sort((a, b) => {
    if (sortOption === 'name-asc') return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    if (sortOption === 'name-desc') return (b.name || '').localeCompare(a.name || '', undefined, { sensitivity: 'base' });
    if (sortOption === 'company-asc') return (a.companyName || '').localeCompare(b.companyName || '', undefined, { sensitivity: 'base' });
    if (sortOption === 'company-desc') return (b.companyName || '').localeCompare(a.companyName || '', undefined, { sensitivity: 'base' });
    return 0;
  });

  // Pagination
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filtered.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedRole, subTab, sortOption]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Directory & B2B Console</h1>
          <p className="text-slate-500 text-sm">
            Manage Wholesalers and Retailers, approve B2B trade account requests, track loyalty cashbacks and review active referral metrics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExportModal(true)}
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs py-2.5 px-3.5 flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 transition"
            title="Export customers to CSV or JSON"
          >
            <Download size={14} className="text-red-600" />
            <span>Export</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 font-bold text-xs py-2.5 px-3.5 flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 transition"
            title="Import customers from CSV or JSON"
          >
            <Upload size={14} />
            <span>Import CSV</span>
          </button>
        </div>
      </div>

      {/* Segment tabs */}
      <div className="flex flex-wrap border-b border-slate-200 gap-1">
        {[
          { id: 'all', label: 'All Customers', count: localCustomers.length },
          { id: 'pending_reg', label: 'Pending Approvals', count: localCustomers.filter(c => c.status === 'Pending' || c.status === 'PendingApproval').length, alert: true },
          { id: 'dead', label: 'Dead Customers', count: localCustomers.filter(c => {
            if (!c.lastActive) return true;
            return new Date(c.lastActive) < new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
          }).length },
          { id: 'referral', label: 'Referral Program', count: localCustomers.filter(c => (c.referralCount || 0) > 0).length }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              subTab === tab.id
                ? 'border-red-600 text-red-700 bg-red-50/30'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
              tab.alert && tab.count > 0 ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by name, email, phone or company details..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 transition focus:border-red-500 focus:outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal size={14} className="text-slate-400" />
            <select
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
            >
              <option value="All">All Tiers</option>
              <option value="Customer">Retail Customer</option>
              <option value="Retailer">Retailer</option>
              <option value="Wholesaler">Wholesaler Partner</option>
            </select>
            <select
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              aria-label="Sort customers"
            >
              <option value="default">Default Order</option>
              <option value="name-asc">Customer Name: A-Z</option>
              <option value="name-desc">Customer Name: Z-A</option>
              <option value="company-asc">Company: A-Z</option>
              <option value="company-desc">Company: Z-A</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <BulkActionBar
          selectedCount={selectedCustomerIds.length}
          totalCount={currentItems.length}
          allSelected={currentItems.length > 0 && currentItems.every(customer => selectedCustomerIds.includes(customer._id))}
          onToggleAll={toggleAllCustomers}
          onClear={() => setSelectedCustomerIds([])}
          onDelete={handleBulkDeleteCustomers}
          onUpdate={handleBulkUpdateCustomers}
          updateLabel="Bulk Update"
        />
        {isFetchingCustomers && localCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin h-8 w-8 rounded-full border-4 border-slate-200 border-t-red-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Retrieving customers records...</p>
          </div>
        ) : currentItems.length === 0 ? (
          <div className="py-16 text-center bg-white">
            <Users className="mx-auto text-slate-300 mb-3" size={40} />
            <h3 className="text-sm font-bold text-slate-900">No Customers Found</h3>
            <p className="text-xs text-slate-400 mt-1">
              No registered profiles match the active segmentation filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-4">Select</th>
                  <th className="px-5 py-4">Customer Details</th>
                  <th className="px-5 py-4">Business & Address Details</th>
                  <th className="px-5 py-4">Status & Tier</th>
                  <th className="px-5 py-4 text-center">Checkout metrics</th>
                  <th className="px-5 py-4 text-right">Cashback Balance</th>
                  {subTab === 'referral' && <th className="px-5 py-4 text-center">Referrals Logged</th>}
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {currentItems.map((c) => {
                  let statusBg = 'bg-slate-100 text-slate-600';
                  if (c.status === 'Active') statusBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                  else if (c.status === 'Suspended') statusBg = 'bg-red-50 text-red-600 border-red-200';
                  else if (c.status === 'Pending' || c.status === 'PendingApproval') statusBg = 'bg-amber-50 text-amber-700 border-amber-200';

                  const isWholesalerRequest = c.status === 'Pending' || c.status === 'PendingApproval';

                  return (
                    <tr key={c._id} className="hover:bg-slate-50/50 transition items-start align-top">
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={selectedCustomerIds.includes(c._id)}
                          onChange={() => toggleCustomerSelection(c._id)}
                          aria-label={`Select ${c.name}`}
                          className="h-4 w-4 accent-red-600"
                        />
                      </td>
                      {/* Name, email, phone */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900 text-sm">{c.name}</div>
                        <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                          <Mail size={10} className="text-slate-400" />
                          <span>{c.email}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <Phone size={10} className="text-slate-400" />
                          <span>{c.phone || 'N/A'}</span>
                        </div>
                        <div className="text-[9px] text-slate-400 mt-1 font-bold">
                          REG: {new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>

                      {/* Business and registration details */}
                      <td className="px-5 py-4">
                        <div className="space-y-1.5">
                          <div className="text-[10px] text-slate-500">Company: <span className="font-bold text-slate-700">{c.companyName || 'Not provided'}</span></div>
                          <div className="text-[10px] text-slate-500">PAN: <span className="font-mono font-bold">{c.panNumber || 'Not provided'}</span></div>
                          <div className="text-[10px] text-slate-500">GSTIN: <span className="font-mono font-bold">{c.gstin || 'Not provided'}</span></div>
                          <div className="text-[10px] text-slate-500">Date of birth (gifting): <span className="font-medium text-slate-700">{c.dateOfBirth ? String(c.dateOfBirth).slice(0, 10) : 'Not provided'}</span></div>
                          {(c.addresses || []).slice(0, 1).map((address, index) => (
                            <div key={index} className="text-[10px] text-slate-500 leading-relaxed">
                              <div className="flex items-start gap-1">
                                <MapPin size={11} className="mt-0.5 shrink-0 text-slate-400" />
                                <span>
                                  {[address.street, address.area, address.city, address.state].filter(Boolean).join(', ')}
                                  {address.zipCode ? ` - ${address.zipCode}` : ''}
                                  {address.phone ? ` · Mobile: ${address.phone}` : ''}
                                </span>
                              </div>
                            </div>
                          ))}
                          {!(c.addresses || []).length && <div className="text-[10px] text-slate-500">Address: <span className="text-slate-700">Not provided</span></div>}
                          <div className="text-[10px] text-slate-500">Referral: <span className="font-bold">{c.referralCode || 'Not provided'}</span></div>
                        </div>
                      </td>

                      {/* Role & status */}
                      <td className="px-5 py-4 space-y-1.5">
                        <div>
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide border ${statusBg}`}>
                            {c.status === 'PendingApproval' ? 'Pending Approval' : c.status}
                          </span>
                        </div>
                        <div>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-lg ${
                            c.role === 'wholesaler'
                              ? 'bg-red-50 text-red-700 border border-red-100'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {c.role === 'wholesaler' ? '★ Wholesale partner' : 'Retailer'}
                          </span>
                        </div>
                      </td>

                      {/* Orders Count and spent */}
                      <td className="px-5 py-4 text-center">
                        <div className="font-bold text-slate-900">{c.orderCount || 0} orders</div>
                        <div className="text-[11px] text-slate-400 font-bold mt-0.5">₹{(c.totalSpent || 0).toLocaleString('en-IN')} billing</div>
                      </td>

                      {/* Cashback Balance */}
                      <td className="px-5 py-4 text-right">
                        <div className="font-black text-emerald-600 text-sm">₹{c.cashbackBalance || 0}</div>
                        {canManageCashbacks && <div className="flex justify-end gap-1 mt-1">
                          <button
                            onClick={() => adjustCashback(c._id, 100)}
                            className="text-[9px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border rounded px-1 py-0.5 font-bold transition"
                          >
                            +₹100
                          </button>
                          <button
                            onClick={() => adjustCashback(c._id, -100)}
                            className="text-[9px] bg-slate-100 hover:bg-red-50 hover:text-red-700 border rounded px-1 py-0.5 font-bold transition"
                          >
                            -₹100
                          </button>
                        </div>}
                      </td>

                      {/* Referral details (Optional) */}
                      {subTab === 'referral' && (
                        <td className="px-5 py-4 text-center">
                          <div className="font-black text-purple-700 flex items-center justify-center gap-1 text-sm">
                            <Award size={12} />
                            <span>{c.referralCount || 0} users</span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-semibold mt-0.5">₹{Math.round((c.referralCount || 0) * 200)} pending reward</div>
                        </td>
                      )}

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditingCustomer(c)}
                            className="rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                            title="Edit customer information, role, balance, gstin"
                          >
                            <Pencil size={11} className="text-blue-600" />
                            <span>Edit</span>
                          </button>

                          {isWholesalerRequest ? (
                            <>
                              <button
                                onClick={() => approveWholesaler(c._id)}
                                className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-black rounded-lg p-1.5 px-2.5 transition inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                              >
                                <UserCheck size={11} />
                                <span>Approve B2B</span>
                              </button>
                              <button
                                onClick={() => suspendCustomer(c._id)}
                                className="border border-slate-200 hover:bg-slate-50 text-slate-500 text-[10px] font-bold rounded-lg p-1.5 px-2 transition cursor-pointer"
                              >
                                Deny
                              </button>
                            </>
                          ) : (
                            <>
                              {c.status === 'Active' ? (
                                <button
                                  onClick={() => suspendCustomer(c._id)}
                                  className="border border-red-200 text-red-600 hover:bg-red-50 text-[10px] font-bold rounded-lg p-1 px-2 transition inline-flex items-center gap-1 cursor-pointer"
                                  title="Suspend operator access"
                                >
                                  <UserX size={11} />
                                  <span>Suspend</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => activateCustomer(c._id)}
                                  className="border border-emerald-200 text-emerald-600 hover:bg-emerald-50 text-[10px] font-bold rounded-lg p-1 px-2 transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <UserCheck size={11} />
                                  <span>Activate</span>
                                </button>
                              )}
                            </>
                          )}

                          <button
                            onClick={() => setDeletingCustomer(c)}
                            className="rounded-xl p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition inline-flex items-center justify-center cursor-pointer"
                            title="Delete customer permanently"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span className="text-[11px] font-bold text-slate-500">
              Showing {totalItems ? indexOfFirstItem + 1 : 0} to {Math.min(indexOfLastItem, totalItems)} of {totalItems} profiles
            </span>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={itemsPerPage}
              onPageSizeChange={(pageSize) => {
                setItemsPerPage(pageSize);
                setCurrentPage(1);
              }}
              label="customers"
            />
        </div>
      </div>

      {/* Customer Import Modal */}
      {showImportModal && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          type="customers"
          onImportSuccess={async (importedRows) => {
            const response = await apiFetch('/api/auth/users/import', {
              method: 'POST',
              headers: getCustomerApiHeaders(),
              body: JSON.stringify({ users: importedRows }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success || !Array.isArray(payload.users)) {
              throw new Error(payload.message || `Customer import failed (${response.status})`);
            }
            const next = [...localCustomers];
            payload.users.forEach((user) => {
              const index = next.findIndex(customer =>
                customer._id === user._id ||
                (customer.email && user.email && customer.email.toLowerCase() === user.email.toLowerCase())
              );
              if (index < 0) next.push(user);
              else next[index] = { ...next[index], ...user };
            });
            persistCustomers(next);
            showToast(`${payload.users.length} customer(s) saved to the database.`);
            return { handled: true };
          }}
          sampleTemplate={sampleCustomerTemplate}
          sampleColumns={customerExportColumns}
          sampleFileName="customers_sample_template.csv"
          showToast={showToast}
        />
      )}

      {/* Customer Export Modal */}
      {showExportModal && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          type="customers"
          data={localCustomers}
          filteredData={filtered}
          columns={customerExportColumns}
          fileNamePrefix="IT_SAATHI_Customers"
          showToast={showToast}
        />
      )}

      {/* Edit Customer Profile Modal */}
      {editingCustomer && (
        <EditCustomerModal
          isOpen={!!editingCustomer}
          onClose={() => setEditingCustomer(null)}
          customer={editingCustomer}
          onSave={handleSaveCustomer}
          showToast={showToast}
        />
      )}

      {/* Delete Customer Confirmation Modal */}
      {deletingCustomer && (
        <DeleteConfirmModal
          isOpen={!!deletingCustomer}
          onClose={() => setDeletingCustomer(null)}
          onConfirm={handleDeleteCustomer}
          title="Delete Customer Account"
          message="Are you sure you want to permanently delete this customer account? All association history, billing records, and cashback wallet balances will be removed."
          itemName={deletingCustomer.name}
          itemDetail={`${deletingCustomer.email} • Role: ${deletingCustomer.role} • Status: ${deletingCustomer.status}`}
        />
      )}
    </div>
  );
}
