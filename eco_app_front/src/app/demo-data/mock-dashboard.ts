import { Address, Order } from '../features/storefront/models/checkout.models';
import { AuthUser } from '../core/auth/auth.models';
import { PageResponse } from '../core/api/page-response.model';

export interface DemoCustomerDashboard {
  profile: AuthUser;
  addresses: Address[];
  orders: PageResponse<Order>;
}
