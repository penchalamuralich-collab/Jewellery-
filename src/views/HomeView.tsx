import { useState } from 'react';
import { ArrowRight, Award, ShieldCheck } from 'lucide-react';
import type { Category, Product, ViewRoute } from '../types';
import { ProductCard } from '../components/ProductCard';
import { JewelImage } from '../components/JewelImage';

const HERO_IMG = '/src/assets/images/hero_bridal_jewellery_1798039064669.jpg';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  wishlistIds: Set<number>;
  onNavigate: (route: ViewRoute, categorySlug?: string) => void;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function HomeView({
  categories,
  products,
  wishlistIds,
  onNavigate,
  onViewProduct,
  onAddToCart,
  onToggleWishlist,
}: HomeViewProps) {
  const [showcaseTab, setShowcaseTab] = useState<'best' | 'new' | 'all'>('best');

  const showcasedProducts = products
    .filter((p) => {
      if (showcaseTab === 'best') return p.is_best_seller === 1;
      if (showcaseTab === 'new') return p.is_new_arrival === 1;
      return true;
    })
    .slice(0, 6);

  return (
    <div>
      {/* Section 1: Bridal Hero Banner */}
      <section className="relative bg-[#2C070E] text-[#FAF7F2] overflow-hidden">
        <div className="relative min-h-[500px] lg:min-h-[560px] flex items-center">
          <img
            src={HERO_IMG}
            alt="South Indian bridal gold temple jewellery suite on deep maroon Kanchipuram silk"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#23060B]/95 via-[#2E0910]/75 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
            <div className="max-w-xl space-y-6">
              <p className="text-xs font-medium tracking-wider text-[#D4AF63]">
                Kanchipuram &amp; Temple Heritage · 22K BIS Hallmarked
              </p>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.08] font-semibold text-white text-balance">
                Heirlooms Crafted for the Sacred Vow
              </h1>
              <p className="text-base text-[#F1EAE0]/90 leading-relaxed max-w-md">
                Discover hand-sculpted Lakshmi harams, Kemp ruby chokers, temple jhumkas, and
                ceremonial vaddanams designed to honor every South Indian muhurtham.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('collections')}
                  className="inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold bg-[#D4AF63] text-[#23060B] hover:bg-[#E2C27E] transition-colors cursor-pointer"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('quiz')}
                  className="px-5 py-3 text-sm font-medium text-[#FAF7F2] border border-[#D4AF63]/60 hover:bg-[#5C111E]/70 transition-colors cursor-pointer"
                >
                  Take Bridal Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured 9 Heritage Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#B08332] mb-1">Curated Categories</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#231416]">
              Explore Nine Bridal Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C111E] hover:text-[#B08332] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>View all jewellery</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('collections', cat.slug)}
              className="group text-left bg-white border border-[#E6DDD0] p-3 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#B08332] cursor-pointer"
            >
              <JewelImage
                src={cat.image_url}
                alt={cat.name}
                className="aspect-[4/3] w-full mb-3"
                imgClassName="transition-transform duration-300 group-hover:scale-105"
              />
              <h3 className="font-display text-lg font-semibold text-[#231416] group-hover:text-[#5C111E] leading-tight">
                {cat.name}
              </h3>
              <p className="text-xs text-[#665053] mt-0.5 tabular-nums">
                {cat.product_count ?? 3} pieces
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Best Sellers & New Arrivals */}
      <section className="bg-white border-y border-[#E6DDD0] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-[#B08332] mb-1">Signature Creations</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#231416]">
                New Arrivals &amp; Best Sellers
              </h2>
            </div>

            <div className="inline-flex items-center p-1 bg-[#FAF7F2] border border-[#E6DDD0] self-start">
              {(
                [
                  { id: 'best', label: 'Best Sellers' },
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'all', label: 'Featured' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShowcaseTab(tab.id)}
                  className={`px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showcaseTab === tab.id
                      ? 'bg-[#5C111E] text-[#FAF7F2]'
                      : 'text-[#665053] hover:text-[#5C111E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {showcasedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                inWishlist={wishlistIds.has(product.id)}
                onView={onViewProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>

          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold border border-[#5C111E] text-[#5C111E] hover:bg-[#5C111E] hover:text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <span>Explore Full Catalogue ({products.length} Pieces)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Craftsmanship Proof & Bridal Quiz Reward Invitation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#5C111E] text-[#FAF7F2] border border-[#3F0B14]">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-[#D4AF63]">
              Interactive Heritage Challenge
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
              Test Your Bridal Jewellery Knowledge &amp; Unlock Up to 20% Off
            </h2>
            <p className="text-sm sm:text-base text-[#F1EAE0]/90 leading-relaxed max-w-xl">
              Answer eight curated questions about Kasu Malas, Kemp stones, Nakshi temple
              craftsmanship, and BIS 916 standards. Your score instantly unlocks a unique
              discount coupon redeemable directly at checkout.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#7A1E2E] max-w-lg">
              <div>
                <p className="font-display text-2xl font-semibold text-[#D4AF63] tabular-nums">
                  22K
                </p>
                <p className="text-xs text-[#E6DDD0]/85 mt-0.5">BIS 916 Hallmarked</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#D4AF63] tabular-nums">
                  5%–20%
                </p>
                <p className="text-xs text-[#E6DDD0]/85 mt-0.5">Quiz Coupon Reward</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#D4AF63] tabular-nums">
                  Free
                </p>
                <p className="text-xs text-[#E6DDD0]/85 mt-0.5">Insured over ₹50,000</p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#D4AF63] text-[#23060B] hover:bg-[#E2C27E] transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Start the Bridal Quiz</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F1EAE0] text-[#231416] p-8 sm:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#E6DDD0]">
            <div className="space-y-4">
              <ShieldCheck className="w-7 h-7 text-[#5C111E]" strokeWidth={1.5} />
              <h3 className="font-display text-2xl font-semibold text-[#231416]">
                Kanchana Goldsmith Promise
              </h3>
              <p className="text-sm text-[#665053] leading-relaxed">
                Every necklace, bangle, and vaddanam is hand-finished by master South Indian
                karigars in small heirloom batches and accompanied by hallmark purity
                documentation.
              </p>
            </div>

            <div className="mt-8 space-y-2.5 text-sm border-t border-[#E6DDD0] pt-5">
              <div className="flex justify-between">
                <span className="text-[#665053]">Perfect score (8 / 8)</span>
                <span className="font-semibold text-[#5C111E] tabular-nums">20% off coupon</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#665053]">Strong score (6–7 / 8)</span>
                <span className="font-semibold text-[#5C111E] tabular-nums">15% off coupon</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#665053]">Good score (4–5 / 8)</span>
                <span className="font-semibold text-[#5C111E] tabular-nums">10% off coupon</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
