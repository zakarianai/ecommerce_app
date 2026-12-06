import { Order } from '../../storefront/models/checkout.models';

const CSV_HEADERS = [
  'Numéro de commande',
  'Date de création',
  'Statut',
  'Devise',
  'Sous-total',
  'Livraison',
  'Taxes',
  'Total',
  'Nombre de lignes',
];

export function ordersToCsv(orders: readonly Order[]): string {
  const rows = [
    CSV_HEADERS,
    ...orders.map((order) => [
      order.orderNumber,
      order.createdAt,
      order.status,
      order.currency,
      order.subtotal,
      order.shippingCost,
      order.tax,
      order.total,
      order.items.length,
    ]),
  ];

  return `\uFEFF${rows.map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
}

function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[\t\r\n ]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}
