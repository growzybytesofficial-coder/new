import { useEffect, useState } from 'react'
import { ExternalLink, Instagram, Plus, Save, Trash2 } from 'lucide-react'

const normalizeInstagramUrl = (value) => {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://www.instagram.com/${raw.replace(/^@/, '')}`
  const url = new URL(withProtocol)
  if (!['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())) {
    throw new Error('Enter a valid Instagram profile or post URL.')
  }
  return `https://www.instagram.com${url.pathname.replace(/\/+$/, '')}${url.search}`
}

export default function InstagramIntegration({ storeSettings = {}, setStoreSettings, showToast }) {
  const [profileUrl, setProfileUrl] = useState(storeSettings.instagramProfileUrl || '')
  const [postUrls, setPostUrls] = useState(Array.isArray(storeSettings.instagramPostUrls) ? storeSettings.instagramPostUrls : [])
  const [newPostUrl, setNewPostUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setProfileUrl(storeSettings.instagramProfileUrl || '')
    setPostUrls(Array.isArray(storeSettings.instagramPostUrls) ? storeSettings.instagramPostUrls : [])
  }, [storeSettings.instagramProfileUrl, storeSettings.instagramPostUrls])

  const saveSettings = () => {
    try {
      const normalizedProfile = normalizeInstagramUrl(profileUrl)
      if (normalizedProfile && /\/(p|reel|tv)\//i.test(new URL(normalizedProfile).pathname)) {
        throw new Error('Use your Instagram profile URL in the profile field.')
      }
      setStoreSettings((current) => ({
        ...current,
        instagramProfileUrl: normalizedProfile,
        instagramPostUrls: postUrls,
      }))
      setProfileUrl(normalizedProfile)
      setError('')
      showToast('Instagram settings saved and connected to the storefront.')
    } catch (saveError) {
      setError(saveError.message || 'Check the Instagram URLs and try again.')
    }
  }

  const addPost = () => {
    try {
      const url = normalizeInstagramUrl(newPostUrl)
      if (!url || !/\/(p|reel|tv)\//i.test(new URL(url).pathname)) {
        throw new Error('Enter a public Instagram post or Reel URL.')
      }
      if (postUrls.includes(url)) throw new Error('That post is already in the storefront feed.')
      setPostUrls((current) => [...current, url])
      setNewPostUrl('')
      setError('')
    } catch (addError) {
      setError(addError.message || 'Enter a valid Instagram post URL.')
    }
  }

  const configuredProfile = storeSettings.instagramProfileUrl || ''

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-fuchsia-50 to-white px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-pink-600 to-orange-400 text-white"><Instagram size={19} /></div>
          <div>
            <h3 className="text-sm font-black text-slate-900">Instagram</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">Connect your profile and choose posts to feature on the website</p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${configuredProfile ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
          {configuredProfile ? 'Website linked' : 'Not linked'}
        </span>
      </div>

      <div className="space-y-4 p-5">
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Instagram profile URL or username</span>
          <input value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} placeholder="https://www.instagram.com/yourbrand/" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs" />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={saveSettings} className="inline-flex items-center gap-2 rounded-lg bg-fuchsia-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-fuchsia-800"><Save size={14} /> Save &amp; connect website</button>
          <a href={configuredProfile || 'https://www.instagram.com/'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-fuchsia-300 hover:text-fuchsia-700"><ExternalLink size={14} /> Open Instagram</a>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h4 className="text-xs font-black text-slate-800">Website Instagram feed</h4>
          <p className="mt-1 text-[11px] text-slate-500">Add public post or Reel links. The selected posts will appear in the storefront footer. New posts are added here manually.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input value={newPostUrl} onChange={(event) => setNewPostUrl(event.target.value)} placeholder="https://www.instagram.com/p/.../" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-xs" />
            <button type="button" onClick={addPost} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"><Plus size={14} /> Add post</button>
          </div>
          {postUrls.length > 0 && <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100">
            {postUrls.map((url) => <li key={url} className="flex items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[11px] text-slate-600">{url}</span>
              <button type="button" onClick={() => setPostUrls((current) => current.filter((item) => item !== url))} aria-label="Remove Instagram post" className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
            </li>)}
          </ul>}
          <button type="button" onClick={saveSettings} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-fuchsia-200 bg-fuchsia-50 px-3 py-2 text-xs font-bold text-fuchsia-800 hover:bg-fuchsia-100"><Save size={13} /> Save feed changes</button>
        </div>
      </div>
    </section>
  )
}
