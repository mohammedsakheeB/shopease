// Staff & Owner portal credentials for Sarkar Super Market
// When Supabase is configured, users with profiles.role in ('owner', 'staff') can also sign in.
export const ADMIN_CREDENTIALS = [
  {
    id: 'owner-1',
    loginIds: ['owner@sarkarsupermarket.in', 'owner', 'admin'],
    password: 'Sarkar@2026',
    name: 'Sarkar Owner',
    role: 'owner',
    roleLabel: 'Store Owner',
  },
  {
    id: 'staff-1',
    loginIds: ['staff@sarkarsupermarket.in', 'staff'],
    password: 'Staff@2026',
    name: 'Sarkar Store Staff',
    role: 'staff',
    roleLabel: 'Store Staff',
  },
];
