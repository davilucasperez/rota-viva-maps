import {
  AnyPlaceCategory,
  PrivatePlaceCategory,
  PublicPlaceCategory,
} from '../types/gps';

export interface PlaceCategoryMeta {
  label: string;
  emoji: string;
  color: string;
  badgeClass: string;
  isPublic: boolean;
  placeholder: string;
}

export const PUBLIC_PLACE_CATEGORIES: PublicPlaceCategory[] = [
  'restaurant',
  'hospital',
  'dealership',
  'fast_food',
  'pharmacy',
  'gas_station',
  'supermarket',
  'hotel',
  'school',
  'shopping',
  'parking',
  'plaza',
  'other',
];

export const PRIVATE_PLACE_CATEGORIES: PrivatePlaceCategory[] = [
  'favorite',
  'home',
  'work',
];

export const PLACE_CATEGORY_META: Record<AnyPlaceCategory, PlaceCategoryMeta> = {
  restaurant: {
    label: 'Restaurante',
    emoji: '🍽️',
    color: '#ea580c',
    badgeClass:
      'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    isPublic: true,
    placeholder: 'Ex: Restaurante Sabor Paulista',
  },
  hospital: {
    label: 'Hospital',
    emoji: '🏥',
    color: '#dc2626',
    badgeClass:
      'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    isPublic: true,
    placeholder: 'Ex: Hospital Santa Casa / UPA',
  },
  dealership: {
    label: 'Concessionária',
    emoji: '🚘',
    color: '#2563eb',
    badgeClass:
      'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    isPublic: true,
    placeholder: 'Ex: Concessionária Auto Center',
  },
  fast_food: {
    label: 'Fast Food',
    emoji: '🍔',
    color: '#d97706',
    badgeClass:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    isPublic: true,
    placeholder: 'Ex: Lanchonete / Burger Drive',
  },
  pharmacy: {
    label: 'Farmácia',
    emoji: '💊',
    color: '#059669',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    isPublic: true,
    placeholder: 'Ex: Farmácia Droga Vida 24h',
  },
  gas_station: {
    label: 'Posto',
    emoji: '⛽',
    color: '#0284c7',
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    isPublic: true,
    placeholder: 'Ex: Posto Avenida Combustível',
  },
  supermarket: {
    label: 'Mercado',
    emoji: '🛒',
    color: '#16a34a',
    badgeClass:
      'bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/30',
    isPublic: true,
    placeholder: 'Ex: Supermercado Central',
  },
  hotel: {
    label: 'Hotel',
    emoji: '🏨',
    color: '#7c3aed',
    badgeClass:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    isPublic: true,
    placeholder: 'Ex: Hotel Bela Vista',
  },
  school: {
    label: 'Escola',
    emoji: '🎓',
    color: '#4f46e5',
    badgeClass:
      'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    isPublic: true,
    placeholder: 'Ex: Escola Estadual / Faculdade',
  },
  shopping: {
    label: 'Shopping',
    emoji: '🛍️',
    color: '#db2777',
    badgeClass:
      'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
    isPublic: true,
    placeholder: 'Ex: Shopping Cidade Norte',
  },
  parking: {
    label: 'Estacionamento',
    emoji: '🅿️',
    color: '#0f766e',
    badgeClass:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    isPublic: true,
    placeholder: 'Ex: Estacionamento Centro',
  },
  plaza: {
    label: 'Praça',
    emoji: '🌳',
    color: '#15803d',
    badgeClass:
      'bg-green-600/15 text-green-800 dark:text-green-300 border-green-600/30',
    isPublic: true,
    placeholder: 'Ex: Praça da Sé / Praça Central',
  },
  other: {
    label: 'Outro',
    emoji: '📌',
    color: '#475569',
    badgeClass:
      'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
    isPublic: true,
    placeholder: 'Ex: Parque, Mirante, Ponto Turístico',
  },
  favorite: {
    label: 'Favorito',
    emoji: '⭐',
    color: '#e11d48',
    badgeClass:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    isPublic: false,
    placeholder: 'Ex: Meu ponto favorito',
  },
  home: {
    label: 'Casa',
    emoji: '🏠',
    color: '#0284c7',
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    isPublic: false,
    placeholder: 'Ex: Minha Casa',
  },
  work: {
    label: 'Trabalho',
    emoji: '💼',
    color: '#7c3aed',
    badgeClass:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    isPublic: false,
    placeholder: 'Ex: Meu Trabalho',
  },
};

export function isPublicPlaceCategory(
  category: string
): category is PublicPlaceCategory {
  return (PUBLIC_PLACE_CATEGORIES as string[]).includes(category);
}

export function normalizePublicPlaceCategory(
  raw: string
): PublicPlaceCategory {
  return isPublicPlaceCategory(raw) ? raw : 'other';
}
