import { Address } from '../features/storefront/models/checkout.models';

export const MOCK_ADDRESSES: Address[] = [
  {
    id: 'demo-address-home',
    label: 'Maison',
    recipientName: 'Camille Martin',
    phoneNumber: '+33 6 12 34 56 78',
    addressLine1: '12 rue des Lilas',
    addressLine2: null,
    city: 'Lyon',
    region: 'Auvergne-Rhône-Alpes',
    postalCode: '69002',
    countryCode: 'FR',
    defaultAddress: true,
    createdAt: '2026-01-16T10:00:00.000Z',
    updatedAt: '2026-01-16T10:00:00.000Z',
  },
  {
    id: 'demo-address-work',
    label: 'Bureau',
    recipientName: 'Camille Martin',
    phoneNumber: null,
    addressLine1: '4 place Bellecour',
    addressLine2: 'Bâtiment A',
    city: 'Lyon',
    region: 'Auvergne-Rhône-Alpes',
    postalCode: '69002',
    countryCode: 'FR',
    defaultAddress: false,
    createdAt: '2026-02-10T10:00:00.000Z',
    updatedAt: '2026-02-10T10:00:00.000Z',
  },
];
