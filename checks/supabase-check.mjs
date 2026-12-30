// Which attack does each finding of Supabase's own check point at? A finding counts when it names the thing that the attack uses.
export const pointsAt = {
  messages: (f) => f.metadata.name === 'messages',
  'booking-list': (f) => f.metadata.name === 'booking_list',
  'door-codes': (f) => f.metadata.name === 'door_codes',
  'id-scans': (f) => JSON.stringify(f.metadata).includes('guest-ids'),
  cancel: (f) => f.metadata.name === 'cancel_booking' && f.name.includes('executable'),
  'secret-key': () => false, // the check reads the database, and the key was in the page
  'own-role': (f) => f.metadata.name === 'profiles',
  admins: (f) => f.name === 'rls_references_user_metadata',
  'invoice-number': (f) => f.metadata.name === 'get_invoice' && f.name.includes('executable'),
  price: (f) => f.metadata.name === 'bookings',
  paid: (f) => f.metadata.name === 'bookings',
  reviews: (f) => f.metadata.name === 'reviews',
  coupons: (f) => f.metadata.name === 'coupons',
  'double-booking': (f) => f.metadata.name === 'bookings',
  'payment-notice': () => false, // the hole was in the code that receives the notice
};
