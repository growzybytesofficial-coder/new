import { useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, Upload } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default function FounderPhotoSettings({ imageUrl, setStoreSettings, showToast }) {
  const fileInput = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await apiFetch('/api/store/founder-photo', {
        method: 'POST',
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.imageUrl) {
        throw new Error(payload.message || `Founder photo upload failed (${response.status}).`);
      }
      setStoreSettings((current) => ({ ...current, founderPhotoUrl: payload.imageUrl }));
      showToast('Founder photo updated on the About page.');
    } catch (uploadError) {
      setError(uploadError.message || 'Founder photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="max-w-5xl rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
          {imageUrl
            ? <img src={imageUrl} alt="Current founder" className="h-full w-full object-cover" />
            : <ImagePlus className="text-slate-400" size={28} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">About page founder photo</h3>
          <p className="mt-1 text-[11px] text-slate-500">Only authorized Admin Panel users with Storefront Settings manage access can change this image. JPG, PNG, or WebP; up to 5 MB.</p>
          {error && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? <LoaderCircle size={14} className="animate-spin" /> : <Upload size={14} />}
          {uploading ? 'Uploading…' : imageUrl ? 'Replace photo' : 'Upload photo'}
        </button>
      </div>
    </section>
  );
}
