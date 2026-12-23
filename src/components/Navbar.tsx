import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { ViewRoute } from '../types';

interface NavbarProps {
  route: ViewRoute;
  cartCount: number;
  wishlistCount: number;
  onNavigate: (route: ViewRoute, categorySlug?: string) => void;
  onOpenCart: () => void;
}

export function Navbar({
  route,
  cartCount,
  wishlistCount,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: ViewRoute; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'collections', label: 'Collections' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'wishlist', label: wishlistCount > 0 ? `Wishlist (${wishlistCount})` : 'Wishlist' },
    { id: 'account', label: 'Account' },
  ];

  const handleLink = (target: ViewRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur border-b border-[#E6DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#5C111E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08332]"
        >
          Kanchana
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#665053]"
        >
          {navItems.map((item) => {
            const active =
              route === item.id || (item.id === 'collections' && route === 'product');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#5C111E] border-[#B08332]'
                    : 'border-transparent hover:text-[#5C111E] hover:border-[#D4AF63]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden w-10 h-10 flex items-center justify-center text-[#5C111E] border border-[#E6DDD0] bg-white cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#FAF7F2] border-t border-[#E6DDD0] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`text-left px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F1EAE0] text-[#5C111E]'
                    : 'text-[#665053] hover:bg-[#F1EAE0] hover:text-[#5C111E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#665053] hover:bg-[#F1EAE0] hover:text-[#5C111E] border-t border-[#E6DDD0] mt-1 pt-3 cursor-pointer"
          >
            Admin Dashboard
          </button>
        </nav>
      )}
    </header>
  );
}
