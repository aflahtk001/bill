import qrcode from 'qrcode-generator';
import { total } from './billing';

const upiId = import.meta.env.VITE_GOOGLE_PAY_UPI_ID?.trim();
const payeeName = import.meta.env.VITE_GOOGLE_PAY_NAME?.trim() || 'Trip B Varakala';

export function billPayment(bill) {
  const paise = total(bill.items);
  if (!upiId || bill.status === 'paid' || !Number.isSafeInteger(paise) || paise <= 0) return null;

  const fields = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: (paise / 100).toFixed(2),
    cu: 'INR',
    tr: bill.reference,
  });
  const query = fields.toString().replaceAll('+', '%20');
  const qr = qrcode(0, 'M');
  qr.addData(`upi://pay?${query}`);
  qr.make();

  return { qrImage: qr.createDataURL(6, 24), url: `gpay://upi/pay?${query}` };
}
