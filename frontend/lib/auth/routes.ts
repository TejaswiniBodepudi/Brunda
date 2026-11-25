import { BackendUserRole } from '@/lib/api/auth';

export function getDashboardPathForRole(role?: BackendUserRole | null): string {
  switch (role) {
    case 'customer':
      return '/dashboard/customer';
    case 'tailor':
      return '/dashboard/tailor';
    case 'boutique':
      return '/dashboard/boutique';
    case 'delivery_agent':
      return '/dashboard/delivery';
    case 'admin':
      return '/dashboard/admin';
    default:
      return '/login';
  }
}
