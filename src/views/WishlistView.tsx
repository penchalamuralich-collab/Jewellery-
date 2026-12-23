import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import type { Product, User, ViewRoute, WishlistItem } from '../types';
import { formatINR } from '../utils/format';
import { JewelImage } from '../components/JewelImage';

interface WishlistViewProps {
  user: User | null;
  items: WishlistItem[];
  onNavigate: (route: ViewRoute) => void;
  onViewProduct: (product: Product) => void;
  onMoveToCart: (product: Product) => void;
  onRemove: (productId: number) => void;
}

export function WishlistView({
  user,
  items,
  onNavigate,
  onViewProduct,
  onMoveToCart,
  onRemove,
}: WishlistViewProps) {
  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-white border border-[#E6DDD0] p-12 space-y-5">
          <Heart className="w-10 h-10 text-[#B08332] mx-auto" strokeWidth={1.35} />
          <h1 className="font-display text-3xl font-semibold text-[#231416]">
            Sign in to Save Your Bridal Wishlist
          </h1>
          <p className="text-sm text-[#665053] max-w-md mx-auto leading-relaxed">
            Create a customer account or log in to save favourite harams, chokers, and temple
            jewellery securely to your profile.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="px-6 py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] transition-colors cursor-pointer"
            >
              Sign In or Register
            </button>
            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="px-6 py-3 text-sm font-semibold border border-[#E6DDD0] text-[#231416] hover:border-[#5C111E] transition-colors cursor-pointer"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6DDD0] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B08332] mb-1">
            Personal Trousseau · {items.length} saved
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#231416]">
            My Wishlist
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('collections')}
          className="text-sm font-medium text-[#5C111E] hover:text-[#B08332] cursor-pointer self-start sm:self-auto"
        >
          Browse more jewellery
        </button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E6DDD0] py-20 text-center space-y-4">
          <Heart className="w-10 h-10 text-[#B08332]/60 mx-auto" strokeWidth={1.3} />
          <p className="font-display text-2xl text-[#231416]">Your wishlist is empty</p>
          <p className="text-sm text-[#665053]">
            Tap the heart icon on any piece to keep it ready for your bridal selection.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="px-6 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            Explore Collections
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col bg-white border border-[#E6DDD0]"
            >
              <button
                type="button"
                onClick={() => onViewProduct(item.product)}
                className="block w-full cursor-pointer"
              >
                <JewelImage
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="aspect-[4/3] w-full"
                />
              </button>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#665053] mb-1">
                  {item.product.category_name} · {item.product.weight_grams.toFixed(1)} g
                </p>
                <button
                  type="button"
                  onClick={() => onViewProduct(item.product)}
                  className="text-left font-display text-xl font-semibold text-[#231416] hover:text-[#5C111E] cursor-pointer line-clamp-1"
                >
                  {item.product.name}
                </button>
                <p className="text-base font-semibold text-[#5C111E] tabular-nums mt-2 mb-4">
                  {formatINR(item.product.price)}
                </p>
                <div className="mt-auto pt-3 border-t border-[#F1EAE0] flex items-center gap-2">
                  <button
                    type="button"
                    disabled={item.product.stock <= 0}
                    onClick={() => onMoveToCart(item.product)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] disabled:text-[#665053] cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.product_id)}
                    aria-label={`Remove ${item.product.name} from wishlist`}
                    className="w-10 h-10 flex items-center justify-center border border-[#E6DDD0] text-[#665053] hover:text-[#5C111E] hover:border-[#5C111E] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
