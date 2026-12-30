// The payment company calls this address when a guest has paid.
export async function paymentNotice({ body }, { query }) {
  const notice = JSON.parse(body);
  await query(`update public.bookings set status = 'paid' where id = $1`, [notice.booking]);
  return { status: 200, text: 'Booking marked as paid' };
}
