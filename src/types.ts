export type ViewRoute =
  | 'home'
  | 'collections'
  | 'product'
  | 'wishlist'
  | 'cart'
  | 'quiz'
  | 'checkout'
  | 'order-confirm'
  | 'account'
  | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  product_count?: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  sku: string;
  price: number;
  weight_grams: number;
  purity: string;
  description: string;
  craftsmanship: string;
  image_url: string;
  stock: number;
  is_new_arrival: number;
  is_best_seller: number;
  created_at: string;
}

export interface CartItem {
  id?: number;
  product_id: number;
  quantity: number;
  product: Product;
}

export interface WishlistItem {
  id: number;
  product_id: number;
  created_at: string;
  product: Product;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  topic: string;
}

export interface Coupon {
  id: number;
  code: string;
  discount_percent: number;
  min_order_amount: number;
  is_used: number;
  user_id: number | null;
  source: string;
  expires_at: string;
  created_at: string;
}

export interface QuizResult {
  id: number;
  user_id: number | null;
  score: number;
  total_questions: number;
  coupon_code: string;
  discount_percent: number;
  created_at: string;
  details?: Array<{
    question_id: number;
    selected_index: number;
    correct_index: number;
    explanation: string;
    is_correct: boolean;
  }>;
  coupon?: Coupon;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_pincode: string;
  payment_method: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  coupon_code: string | null;
  status: string;
  created_at: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  totalCategories: number;
  activeCoupons: number;
}

export interface AdminCustomer extends User {
  order_count: number;
  total_spent: number;
  quiz_count: number;
}

export const STUDIO_IMAGES = [
  {
    label: 'Bridal Suite Hero',
    url: '/src/assets/images/hero_bridal_jewellery_1798039064669.jpg',
  },
  {
    label: 'Temple Haram & Kasu Mala',
    url: '/src/assets/images/cat_temple_haram_1798039062592.jpg',
  },
  {
    label: 'Kemp Ruby Choker',
    url: '/src/assets/images/cat_bridal_choker_1798039066852.jpg',
  },
  {
    label: 'Antique Gold Bangles',
    url: '/src/assets/images/cat_gold_bangles_1798039066010.jpg',
  },
  {
    label: 'Temple Jhumka Earrings',
    url: '/src/assets/images/cat_jhumka_earrings_1798039066201.jpg',
  },
  {
    label: 'Vaddanam & Maang Tikka',
    url: '/src/assets/images/cat_vaddanam_tikka_1798039066151.jpg',
  },
];
