import React from 'react';
import { money } from './billing';
import { paymentFromLink } from './payment';

export default function PaymentPage() {
  const payment = paymentFromLink(window.location.hash);

  return <main className="payment-page">
    <section className="payment-card">
      <img src="/logo-full.webp" alt="Trip B Varakala" width="88" />
      {payment ? <>
        <h1>Pay {money(payment.paise)}</h1>
        <p>Bill {payment.reference} · {payment.payeeName}</p>
        <a className="button primary" href={payment.url}>Open Google Pay</a>
        <a className="button secondary" href={payment.upiUrl}>Open another UPI app</a>
        <img src={payment.qrImage} alt="UPI payment QR code" width="152" height="152" />
        <p>Scan with a UPI app to pay from another device.</p>
      </> : <>
        <h1>Payment link unavailable</h1>
        <p>Open the link from your latest bill or ask Trip B Varakala for a fresh copy.</p>
      </>}
    </section>
  </main>;
}
