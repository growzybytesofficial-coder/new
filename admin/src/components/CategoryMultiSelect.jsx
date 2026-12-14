import { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export default function CategoryMultiSelect({ categories = [], value = [], onChange, label = 'Categories' }) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const selectedIds = Array.isArray(value) ? value : [];
  const options = useMemo(() => {
    const uniqueByName = new Map();
    categories.filter((category) => category?.id && category?.name).forEach((category) => {
      const key = category.name.trim().toLowerCase();
      if (!uniqueByName.has(key)) uniqueByName.set(key, category);
    });
    return [...uniqueByName.values()];
  }, [categories]);
  const selected = options.filter((category) => selectedIds.includes(category.id));
  const visible = options.filter((category) => category.name.toLowerCase().includes(search.trim().toLowerCase()));

  const toggle = (id) => onChange(selectedIds.includes(id)
    ? selectedIds.filter((selectedId) => selectedId !== id)
    : [...selectedIds, id]);

  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label} *</label>
      <div className="relative">
        <button type="button" onClick={() => setOpen((current) => !current)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 focus:border-red-600">
          <span>{selected.length ? `${selected.length} categor${selected.length === 1 ? 'y' : 'ies'} selected` : 'Choose categories'}</span>
          <ChevronDown size={15} />
        </button>
        {open && <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 px-2">
            <Search size={14} className="text-slate-400" />
            <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search categories..." className="w-full py-2 text-xs outline-none" />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {visible.map((category) => <button type="button" key={category.id} onClick={() => toggle(category.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50">
              <span className={`flex h-4 w-4 items-center justify-center rounded border ${selectedIds.includes(category.id) ? 'border-red-600 bg-red-600 text-white' : 'border-slate-300'}`}>{selectedIds.includes(category.id) && <Check size={12} />}</span>
              {category.name}
            </button>)}
            {!visible.length && <p className="p-3 text-center text-xs text-slate-400">No categories found.</p>}
          </div>
        </div>}
      </div>
      {selected.length > 0 && <div className="flex flex-wrap gap-1.5">{selected.map((category) => <span key={category.id} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700">
        {category.name}<button type="button" onClick={() => toggle(category.id)} aria-label={`Remove ${category.name}`} className="rounded-full hover:bg-red-100"><X size={12} /></button>
      </span>)}</div>}
      {open && <button type="button" className="fixed inset-0 z-20 cursor-default" aria-label="Close categories" onClick={() => setOpen(false)} />}
    </div>
  );
}
