import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, FileText } from 'lucide-react'
import { useStoreContent } from '../context/StoreContentContext.jsx'

const slugForPost = (post) => String(post.slug || post.title || post.id || '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')

export default function Blogs() {
  const { slug } = useParams()
  const { content, error } = useStoreContent()
  const posts = Array.isArray(content?.blogs) ? content.blogs : []
  const post = slug ? posts.find((item) => slugForPost(item) === slug) : null

  if (slug) {
    if (!content && !error) {
      return <div className="container-main section-gap text-sm text-slate-500">Loading post...</div>
    }
    if (!post) {
      return (
        <section className="container-main section-gap text-center">
          <h1 className="text-3xl font-black text-slate-900">Post not found</h1>
          <Link to="/blogs" className="btn-primary mt-6 inline-flex">Browse all posts</Link>
        </section>
      )
    }
    return (
      <article className="container-main section-gap max-w-4xl">
        <Link to="/blogs" className="inline-flex items-center gap-2 text-sm font-bold text-red-700 hover:text-red-800">
          <ArrowLeft size={16} /> All posts
        </Link>
        {post.image && (
          <img src={post.image} alt={post.title} className="mt-6 max-h-[440px] w-full rounded-3xl object-cover" />
        )}
        <div className="mt-8 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          <CalendarDays size={14} /> {post.date || 'IT SAATHI'}
          {post.author && <span>• By {post.author}</span>}
        </div>
        <h1 className="mt-3 text-3xl font-black leading-tight text-slate-900 sm:text-5xl">{post.title}</h1>
        {post.summary && <p className="mt-5 text-lg leading-8 text-slate-600">{post.summary}</p>}
        <div className="mt-8 space-y-5 text-base leading-8 text-slate-700">
          {String(post.content || post.body || post.summary || '')
            .split(/\n+/)
            .filter(Boolean)
            .map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      </article>
    )
  }

  return (
    <section className="container-main section-gap">
      <header className="mx-auto mb-10 max-w-3xl text-center">
        <span className="eyebrow">IT SAATHI Journal</span>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Posts & Guides</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Product advice, setup guides, and updates from the IT SAATHI team.
        </p>
      </header>
      {error && !content ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : posts.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((item) => (
            <article key={item.id || item.title} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              {item.image ? (
                <img src={item.image} alt={item.title} className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-52 items-center justify-center bg-slate-100 text-slate-400"><FileText size={38} /></div>
              )}
              <div className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {item.date || 'IT SAATHI'}{item.author ? ` • ${item.author}` : ''}
                </p>
                <h2 className="mt-2 text-lg font-black text-slate-900">{item.title}</h2>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{item.summary}</p>
                <Link to={`/blogs/${slugForPost(item)}`} className="mt-5 inline-flex items-center gap-2 text-sm font-black text-red-700">
                  Read post <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No published posts yet. Please check back soon.
        </div>
      )}
    </section>
  )
}
