import type { Category, ViewRoute } from '../types';

interface FooterProps {
  categories: Category[];
  onNavigate: (route: ViewRoute, categorySlug?: string) => void;
}

export function Footer({ categories, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#3F0B14] text-[#F1EAE0] border-t border-[#5C111E] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <h2 className="font-display text-3xl font-semibold text-[#D4AF63]">
              Kanchana Jewels
            </h2>
            <p className="text-sm text-[#E6DDD0]/85 leading-relaxed max-w-sm">
              Heritage South Indian bridal goldsmiths offering BIS 916 hallmarked temple
              harams, Kemp chokers, Lakshmi kadas, and heirloom muhurtham suites crafted in
              the tradition of Kanchipuram and Madurai.
            </p>
            <p className="text-xs text-[#D4AF63]/90">
              Insured delivery across India · Certified 22K gold purity
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-lg font-semibold text-white mb-4">
              Collections
            </h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#E6DDD0]/85">
              {categories.slice(0, 9).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('collections', cat.slug)}
                    className="hover:text-[#D4AF63] transition-colors text-left cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-lg font-semibold text-white mb-4">
              Customer Care & Store
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E6DDD0]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('quiz')}
                  className="hover:text-[#D4AF63] transition-colors cursor-pointer"
                >
                  Bridal Jewellery Quiz & Coupons
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('wishlist')}
                  className="hover:text-[#D4AF63] transition-colors cursor-pointer"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cart')}
                  className="hover:text-[#D4AF63] transition-colors cursor-pointer"
                >
                  Shopping Bag
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="hover:text-[#D4AF63] transition-colors cursor-pointer"
                >
                  My Account & Orders
                </button>
              </li>
              <li className="pt-2 border-t border-[#5C111E]">
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-[#D4AF63] hover:text-white transition-colors cursor-pointer font-medium"
                >
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#5C111E] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E6DDD0]/70">
          <p>© {new Date().getFullYear()} Kanchana Jewels. All rights reserved.</p>
          <p>Traditional South Indian Bridal Craft · Local SQLite Storefront</p>
        </div>
      </div>
    </footer>
  );
}
