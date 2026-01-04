
import { Product } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    title: 'Premium Cotton Slim Fit Shirt',
    description: 'A classic formal shirt made from high-quality Egyptian cotton. Perfect for office and evening wear.',
    price: 1299,
    originalPrice: 2499,
    category: 'Men',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&h=500&q=80',
    rating: 4.5,
    reviewsCount: 2,
    sizes: ['S', 'M', 'L', 'XL'],
    sizePrices: [
      { size: 'S', price: 1299, originalPrice: 2499 },
      { size: 'M', price: 1399, originalPrice: 2599 },
      { size: 'L', price: 1499, originalPrice: 2699 },
      { size: 'XL', price: 1599, originalPrice: 2799 }
    ],
    reviews: [
      { id: 'r1', userName: 'Animesh Das', rating: 5, comment: 'Excellent fabric quality! Fits perfectly.', date: 'Oct 12, 2023' },
      { id: 'r2', userName: 'Rahul Sen', rating: 4, comment: 'Good shirt but the color is slightly darker than the picture.', date: 'Nov 05, 2023' }
    ]
  },
  {
    id: '2',
    title: 'Floral Print Summer Dress',
    description: 'Lightweight and breathable summer dress featuring a beautiful floral pattern. Ideal for casual outings.',
    price: 899,
    originalPrice: 1999,
    category: 'Women',
    image: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=400&h=500&q=80',
    rating: 4.2,
    reviewsCount: 1,
    sizes: ['S', 'M', 'L'],
    sizePrices: [
      { size: 'S', price: 899, originalPrice: 1999 },
      { size: 'M', price: 999, originalPrice: 2099 },
      { size: 'L', price: 1099, originalPrice: 2199 }
    ],
    reviews: [
      { id: 'r3', userName: 'Priya Mukherjee', rating: 4, comment: 'Very pretty dress. The material is very soft.', date: 'Dec 20, 2023' }
    ]
  }
];

export const CATEGORIES = ['All', 'Men', 'Women', 'Kids', 'Electronics', 'Home', 'Beauty'];
