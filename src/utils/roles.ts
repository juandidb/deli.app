export type Role = 'user' | 'admin' | 'restaurant';

export const roleLabels: Record<Role, string> = {
  user: 'Usuario',
  admin: 'Administrador',
  restaurant: 'Restaurante',
};

export function canAccessAdmin(role?: Role) {
  return role === 'admin';
}

export function canAccessRestaurantPanel(role?: Role) {
  return role === 'restaurant' || role === 'admin';
}

export function canAccessBenefits(role?: Role) {
  return role === 'user' || role === 'admin';
}
