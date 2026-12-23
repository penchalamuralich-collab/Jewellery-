import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface CollectionsViewProps {
  categories: Category[];
  products: Product[];
  initialCategorySlug: string;
  wishlistIds: Set<number>;
  onCategoryChange: (slug: string) => void;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function CollectionsView({
  categories,
  products,
  initialCategorySlug,
  wishlistIds,
  onCategoryChange,
  onViewProduct,
  onAddToCart,
  onToggleWishlist,
}: CollectionsViewProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'new' | 'best'>('all');

  const activeCategory = categories.find((c) => c.slug === initialCategorySlug);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (initialCategorySlug !== 'all' && p.category_slug !== initialCategorySlug) return false;
      if (badgeFilter === 'new' && p.is_new_arrival !== 1) return false;
      if (badgeFilter === 'best' && p.is_best_seller !== 1) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sort === 'newest') sorted.sort((a, b) => b.is_new_arrival - a.is_new_arrival || b.id - a.id);
    else sorted.sort((a, b) => b.is_best_seller - a.is_best_seller || a.id - b.id);
    return sorted;
  }, [products, initialCategorySlug, search, sort, badgeFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6DDD0] pb-8 mb-8">
        <p className="text-xs font-medium text-[#B08332] mb-1">
          Bridal Catalogue · {filtered.length} {filtered.length === 1 ? 'creation' : 'creations'}
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#231416]">
          {activeCategory ? activeCategory.name : 'All Jewellery Collections'}
        </h1>
        <p className="text-sm text-[#665053] mt-2 max-w-2xl leading-relaxed">
          {activeCategory
            ? activeCategory.description
            : 'Browse every heirloom piece across our nine South Indian bridal collections, crafted in BIS 916 hallmarked 22K gold.'}
        </p>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            initialCategorySlug === 'all'
              ? 'bg-[#5C111E] text-[#FAF7F2] border-[#5C111E]'
              : 'bg-white text-[#665053] border-[#E6DDD0] hover:border-[#B08332] hover:text-[#5C111E]'
          }`}
        >
          All Collections ({products.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryChange(cat.slug)}
            className={`px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              initialCategorySlug === cat.slug
                ? 'bg-[#5C111E] text-[#FAF7F2] border-[#5C111E]'
                : 'bg-white text-[#665053] border-[#E6DDD0] hover:border-[#B08332] hover:text-[#5C111E]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search & Controls */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-white border border-[#E6DDD0] p-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#665053] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search haram, choker, jhumka, Lakshmi..."
            aria-label="Search jewellery"
            className="w-full pl-9 pr-8 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] text-[#231416] placeholder:text-[#665053]/70 focus:outline-none focus:border-[#B08332]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#665053] hover:text-[#5C111E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex border border-[#E6DDD0] bg-[#FAF7F2]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'best', label: 'Best Sellers' },
                { id: 'new', label: 'New' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBadgeFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  badgeFilter === opt.id
                    ? 'bg-[#5C111E] text-[#FAF7F2]'
                    : 'text-[#665053] hover:text-[#5C111E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort jewellery"
            className="px-3 py-1.5 text-xs font-medium bg-[#FAF7F2] border border-[#E6DDD0] text-[#231416] focus:outline-none focus:border-[#B08332]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white border border-[#E6DDD0]">
          <p className="font-display text-2xl text-[#231416] mb-2">
            No jewellery matches your selection
          </p>
          <p className="text-sm text-[#665053] mb-6">
            Try clearing your search or choosing another bridal collection.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setBadgeFilter('all');
              onCategoryChange('all');
            }}
            className="px-5 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => (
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
      )}
    </div>
  );
}
