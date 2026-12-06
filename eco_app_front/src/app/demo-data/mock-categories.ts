import { Category } from '../features/storefront/models/catalog.models';

const createdAt = '2026-09-01T10:00:00.000Z';

export const MOCK_CATEGORIES: Category[] = [
  {
    id: 'demo-category-reuse',
    name: 'Réutilisable',
    slug: 'reutilisable',
    description: 'Des essentiels durables pour le quotidien.',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'demo-category-home',
    name: 'Maison',
    slug: 'maison',
    description: 'Objets utiles et sobres pour la maison.',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'demo-category-accessories',
    name: 'Accessoires',
    slug: 'accessoires',
    description: 'Accessoires pratiques conçus pour durer.',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'demo-category-office',
    name: 'Papeterie',
    slug: 'papeterie',
    description: 'Papeterie responsable pour travailler et créer.',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'demo-category-outdoor',
    name: 'Plein air',
    slug: 'plein-air',
    description: 'Équipement pour les sorties et les déplacements.',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'demo-category-care',
    name: 'Soin',
    slug: 'soin',
    description: 'Accessoires de soin réutilisables.',
    createdAt,
    updatedAt: createdAt,
  },
];
