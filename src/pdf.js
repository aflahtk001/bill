import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function createInvoicePdf(invoice, reference) {
  const frame = document.createElement('div');
  frame.className = 'pdf-frame';
  frame.setAttribute('aria-hidden', 'true');
  const copy = invoice.cloneNode(true);
  frame.append(copy);
  document.body.append(frame);

  try {
    const captureScale = 2;
    const canvas = await html2canvas(copy, {
      scale: captureScale,
      backgroundColor: '#ffffff',
      logging: false,
    });
    const documentPdf = new jsPDF({ format: 'a4', compress: true });
    const margin = 12;
    const width = Math.min(210 - margin * 2, (297 - margin * 2) * canvas.width / canvas.height);
    const height = width * canvas.height / canvas.width;
    const x = (210 - width) / 2;
    documentPdf.setProperties({ title: `Trip B Varakala bill ${reference}`, author: 'Trip B Varakala' });
    documentPdf.addImage(canvas, 'PNG', x, margin, width, height, undefined, 'FAST');

    const paymentLink = copy.querySelector('[data-pdf-payment-url]');
    if (paymentLink) {
      const invoiceBox = copy.getBoundingClientRect();
      const linkBox = paymentLink.getBoundingClientRect();
      const scale = width * captureScale / canvas.width;
      documentPdf.link(
        x + (linkBox.left - invoiceBox.left) * scale,
        margin + (linkBox.top - invoiceBox.top) * scale,
        linkBox.width * scale,
        linkBox.height * scale,
        { url: paymentLink.dataset.pdfPaymentUrl },
      );
    }

    return new File([documentPdf.output('blob')], `Trip-B-${reference}.pdf`, { type: 'application/pdf' });
  } finally {
    frame.remove();
  }
}
