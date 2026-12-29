import { useStoreContact } from '../context/StoreContentContext.jsx'
import CartProductImage from './CartProductImage'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Home, ShoppingBag, ChevronRight, User, Wallet, MessageSquare } from 'lucide-react'
import { useCart } from '../context/CartContext'

export default function MobileBottomBar({ onScrollTop }) {
  const contact = useStoreContact()
  const { pathname } = useLocation()
  const { cartCount, cartItems, isDrawerOpen } = useCart()

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/shop', label: 'Shop', icon: ShoppingBag },
    { to: '/wallet', label: 'Wallet', icon: Wallet },
    { to: '/account', label: 'Account', icon: User },
  ]

  return (
    <nav id="mobile-bottom-navigation" className="fixed bottom-0 left-0 right-0 z-40 block sm:hidden bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-2xl py-2 px-3 safe-area-pb">
      {cartCount > 0 && !isDrawerOpen && !/^\/cart\/?$/.test(pathname) && (
        <Link
          to="/cart"
          className="cart-shortcut absolute bottom-full left-1/2 mb-3 flex w-max max-w-[94vw] -translate-x-1/2 items-center gap-3 rounded-full bg-green-700 p-1.5 pl-2 text-white shadow-lg shadow-green-950/25 active:bg-green-800"
        >
          <span key={cartCount} aria-hidden="true" className="cart-thumbs flex -space-x-3">
            {cartItems.slice(-3).map(item => (
              <span key={item.slug} className="grid size-9 place-items-center overflow-hidden rounded-full border border-green-100 bg-white p-1">
                <CartProductImage item={item} />
              </span>
            ))}
          </span>
          <span className="flex flex-col text-left">
            <span className="text-sm font-extrabold leading-5">View cart</span>
            <span aria-live="polite" className="text-[11px] font-semibold leading-4 text-green-50">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </span>
          </span>
          <span className="grid size-9 place-items-center rounded-full bg-green-900/50">
            <ChevronRight size={19} aria-hidden="true" />
          </span>
        </Link>
      )}
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => { if (pathname === item.to) onScrollTop() }}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 relative px-2.5 py-1 rounded-2xl transition ${
                  isActive
                    ? 'bg-red-50 text-red-700 font-black'
                    : 'text-slate-500 hover:text-slate-900 font-semibold'
                }`
              }
            >
              <Icon size={18} />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </NavLink>
          )
        })}

        <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="flex flex-col items-center justify-center gap-1 text-emerald-700 font-bold">
          <MessageSquare size={18} /><span className="text-[10px]">Chat</span>
        </a>
      </div>
    </nav>
  )
}
