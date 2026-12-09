import qrcode from 'qrcode-generator';
import { total } from './billing';

const upiId = import.meta.env.VITE_GOOGLE_PAY_UPI_ID?.trim();
const payeeName = import.meta.env.VITE_GOOGLE_PAY_NAME?.trim() || 'Trip B Varakala';

export function billPayment(bill) {
  if (bill.status === 'paid') return null;
  return paymentDetails(total(bill.items), bill.reference);
}

function paymentDetails(paise, reference) {
  if (!upiId || !Number.isSafeInteger(paise) || paise <= 0 || !reference || reference.length > 100) return null;

  const fields = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: (paise / 100).toFixed(2),
    cu: 'INR',
    tr: reference,
  });
  const query = fields.toString().replaceAll('+', '%20');
  const upiUrl = `upi://pay?${query}`;
  const qr = qrcode(0, 'M');
  qr.addData(upiUrl);
  qr.make();

  return { paise, reference, payeeName, qrImage: qr.createDataURL(6, 24), upiUrl, url: `gpay://upi/pay?${query}` };
}

export function paymentPageUrl(payment, origin) {
  const url = new URL('/pay', origin);
  url.hash = new URLSearchParams({ amount: payment.paise, bill: payment.reference }).toString();
  return url.href;
}

export function paymentFromLink(hash) {
  const fields = new URLSearchParams(hash.slice(1));
  const amount = fields.get('amount');
  return /^\d+$/.test(amount ?? '') ? paymentDetails(Number(amount), fields.get('bill')) : null;
}
