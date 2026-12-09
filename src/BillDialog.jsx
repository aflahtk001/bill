import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, Check, ChevronDown, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import { amount, billDate, billMessage, lineDetails, money, newReference, services, total, whatsappUrl } from './billing';
import { billPayment, paymentPageUrl } from './payment';
import placeholderQr from './assets/payment-qr-placeholder.png';

export function Dialog({ title, children, onClose, wide = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className={wide ? 'dialog wide' : 'dialog'} aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dialog-header">
      <h2 id="dialog-title">{title}</h2>
      <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

const newItem = service => ({ service, quantity: '1', duration: '1', rate: '' });
const priced = item => ({
  service: item.service, quantity: Number(item.quantity), duration: Number(item.duration),
  rate_paise: Math.round(Number(item.rate) * 100),
});

function ServicePicker({ index, value, items, onChange }) {
  const listId = useId();
  const root = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);
  const [active, setActive] = useState(null);
  const open = active !== null;
  const available = Object.keys(services).filter(key => key === value || !items.some(item => item.service === key));

  useLayoutEffect(() => {
    if (!open) return;
    const panel = list.current;
    const button = trigger.current;
    const gap = 6;
    const edge = 8;

    function position() {
      const bounds = button.getBoundingClientRect();
      const below = window.innerHeight - bounds.bottom - gap - edge;
      const above = bounds.top - gap - edge;
      panel.style.width = `${bounds.width}px`;
      const placeAbove = below < panel.scrollHeight + 2 && above > below;
      panel.style.left = `${bounds.left}px`;
      panel.style.maxHeight = `${Math.max(0, placeAbove ? above : below)}px`;
      panel.style.top = `${placeAbove ? bounds.top - gap - panel.offsetHeight : bounds.bottom + gap}px`;
    }

    function dismissOutside(event) {
      if (!root.current.contains(event.target)) setActive(null);
    }

    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', dismissOutside, true);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', dismissOutside, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!active) return;
    const panel = list.current;
    const option = document.getElementById(`${listId}-${active}`);
    const { offsetTop, offsetHeight } = option;
    if (offsetTop < panel.scrollTop) panel.scrollTop = offsetTop;
    if (offsetTop + offsetHeight > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = offsetTop + offsetHeight - panel.clientHeight;
    }
  }, [active, listId]);

  function choose(key) {
    setActive(null);
    if (key !== value) onChange(key);
  }

  function handleKey(event) {
    const current = available.indexOf(active);
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const next = Math.max(0, Math.min(available.length - 1, current + step));
        setActive(open ? available[next] : value);
        break;
      }
      case 'Home':
      case 'End':
        if (!open) break;
        event.preventDefault();
        setActive(event.key === 'Home' ? available[0] : available.at(-1));
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) choose(active);
        else setActive(value);
        break;
      case 'Escape':
        if (!open) break;
        event.preventDefault();
        setActive(null);
        break;
    }
  }

  return <div className="service-picker" ref={root}>
    <button type="button" className="service-trigger" ref={trigger} role="combobox"
      aria-label={`Service ${index + 1}: ${services[value].name}`} aria-expanded={open}
      aria-controls={open ? listId : undefined} aria-activedescendant={open ? `${listId}-${active}` : undefined}
      onClick={() => setActive(open ? null : value)} onKeyDown={handleKey} onBlur={() => setActive(null)}>
      {services[value].name}<ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <ul ref={list} id={listId} className="service-options" role="listbox" aria-label={`Service ${index + 1}`}>
      {Object.entries(services).map(([key, option]) => {
        const disabled = !available.includes(key);
        return <li key={key} id={`${listId}-${key}`} role="option" aria-selected={key === value}
          aria-disabled={disabled || undefined} data-active={key === active}
          onMouseDown={event => event.preventDefault()} onClick={() => { if (!disabled) choose(key); }}>
          <span className={`tile ${option.color}`} aria-hidden="true"><option.icon size={16} /></span>
          <span>{option.name}</span>
          {key === value && <Check className="service-check" size={16} aria-hidden="true" />}
        </li>;
      })}
    </ul>}
  </div>;
}

export function BillForm({ defaultService, onClose, onSave }) {
  const [items, setItems] = useState([newItem(defaultService || 'rooms')]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [id] = useState(() => crypto.randomUUID());
  const sum = total(items.map(priced));

  function update(index, changes) {
    setItems(items.map((item, i) => i === index ? { ...item, ...changes } : item));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const customerName = fields.get('customer_name').trim();
    const phone = fields.get('customer_phone').trim();
    const digits = phone.replace(/\D/g, '');
    if (!customerName || !/^\+?[\d ()-]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
      setError('Enter a customer name and a phone number with 10 to 15 digits.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSave({
        id, reference: newReference(id), customer_name: customerName, customer_phone: phone,
        customer_email: fields.get('customer_email').trim() || null, items: items.map(priced),
        issued_at: new Date().toISOString(),
      });
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  const nextService = Object.keys(services).find(key => !items.some(item => item.service === key));
  return <Dialog title="Create a bill" onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit}>
      <div className="dialog-body form-body">
        <section>
          <h3>Customer details</h3>
          <div className="field-grid">
            <label>Customer name<input name="customer_name" placeholder="Full name" autoComplete="name" maxLength={100} required autoFocus /></label>
            <label>Phone number<input name="customer_phone" type="tel" placeholder="+91 98765 43210" autoComplete="tel" maxLength={24} required /></label>
            <label className="span-two">Email address <span className="optional">Optional</span><input name="customer_email" type="email" placeholder="guest@example.com" autoComplete="email" maxLength={120} /></label>
          </div>
        </section>
        <section>
          <h3>Services</h3>
          {items.map((item, index) => {
            const service = services[item.service];
            return <fieldset key={index} className="service-fields" aria-label={service.name}>
              <div className="service-select">
                <span className={`tile ${service.color}`}><service.icon size={18} /></span>
                <ServicePicker index={index} value={item.service} items={items}
                  onChange={value => update(index, newItem(value))} />
                {items.length > 1 && <button type="button" className="icon-button" aria-label={`Remove ${service.name}`}
                  onClick={() => setItems(items.filter((_, i) => i !== index))}><Trash2 size={17} /></button>}
              </div>
              <div className="quantity-grid">
                <label>{service.prompt}<input type="number" min="1" max="999" step="1" required value={item.quantity}
                  onChange={event => update(index, { quantity: event.target.value })} /></label>
                {service.duration && <label>{service.duration}<input type="number" min="1" max="365" step="1" required value={item.duration}
                  onChange={event => update(index, { duration: event.target.value })} /></label>}
                <label>Rate per {service.unit} (₹)<input type="number" min="0" max="999999" step="0.01" required value={item.rate}
                  placeholder="0.00" onChange={event => update(index, { rate: event.target.value })} /></label>
              </div>
              <div className="line-amount">Line total <strong>{money(amount(priced(item)))}</strong></div>
            </fieldset>;
          })}
          {nextService && <button type="button" className="text-button" onClick={() => setItems([...items, newItem(nextService)])}><Plus size={17} /> Add another service</button>}
        </section>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <div className="dialog-actions split">
        <div className="form-total"><span>Bill total</span><strong>{money(sum)}</strong></div>
        <button className="button primary" type="submit" disabled={busy}><Check size={17} />{busy ? 'Saving…' : 'Save bill'}</button>
      </div>
    </form>
  </Dialog>;
}

function Invoice({ bill, invoiceRef, sample }) {
  const payment = useMemo(() => sample ? null : billPayment(bill), [bill, sample]);
  const billTotal = total(bill.items);

  return <div className="invoice" ref={invoiceRef}>
    <div className="invoice-top">
      <img src="/logo-full.webp" alt="Trip B Varakala" />
      <div><p className="invoice-kind">{sample ? 'Sample bill' : 'Bill'}</p><strong>{bill.reference}</strong><span>{billDate(bill.issued_at)}</span></div>
    </div>
    <div className="invoice-customer">
      <p className="invoice-label">Billed to</p><strong>{bill.customer_name}</strong>
      <span>{bill.customer_phone}</span>{bill.customer_email && <span>{bill.customer_email}</span>}
    </div>
    <table className="invoice-table">
      <thead><tr><th>Service</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>{bill.items.map(item => <tr key={item.service}><td><strong>{services[item.service].name}</strong>
        <span>{lineDetails(item)}</span></td><td>{money(item.rate_paise)}</td><td>{money(amount(item))}</td></tr>)}</tbody>
    </table>
    <div className="invoice-total"><span>Total (INR)</span><strong>{money(billTotal)}</strong></div>
    {bill.status !== 'paid' && billTotal > 0 && <div className="invoice-payment">
      {payment ? <a className="invoice-payment-link" href={payment.url}
        data-pdf-payment-url={paymentPageUrl(payment, window.location.origin)}
        aria-label={`Pay ${money(billTotal)} with Google Pay`}>
        <img src={payment.qrImage} width="112" height="112" alt="UPI payment QR code" />
      </a> : <img src={placeholderQr} width="112" height="112" alt="Sample Google Pay QR code" />}
      <div>
        <strong>Google Pay</strong>
        <p>{payment ? 'Tap or scan the QR to pay.' : 'Temporary QR code. Payments are unavailable.'}</p>
      </div>
    </div>}
    <div className="invoice-footer">Thank you for choosing Trip B Varakala.</div>
  </div>;
}

export function BillView({ bill, sample, onClose }) {
  const invoice = useRef(null);
  const [busy, setBusy] = useState(null);
  const [prepared, setPrepared] = useState(null);
  const [pdfAttempt, setPdfAttempt] = useState(0);
  const [showWhatsAppLink, setShowWhatsAppLink] = useState(false);
  const currentPdf = prepared?.bill === bill ? prepared : null;

  useEffect(() => {
    const element = invoice.current;
    let active = true;
    let url;

    async function prepare() {
      try {
        const { createInvoicePdf } = await import('./pdf');
        if (!active) return;
        const file = await createInvoicePdf(element, bill.reference);
        if (!active) return;
        url = URL.createObjectURL(file);
        setPrepared({ bill, file, url });
      } catch (failure) {
        if (active) {
          console.error('Bill PDF preparation failed', failure);
          setPrepared({ bill, failed: true });
        }
      }
    }

    prepare();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [bill, pdfAttempt]);

  async function shareOnWhatsApp() {
    const files = [currentPdf.file];
    if (!navigator.share || !navigator.canShare?.({ files })) {
      setShowWhatsAppLink(true);
      return;
    }

    setShowWhatsAppLink(false);
    setBusy('share');
    try {
      await navigator.share({ files, text: billMessage(bill) });
    } catch (failure) {
      if (failure.name !== 'AbortError') setShowWhatsAppLink(true);
    } finally {
      setBusy(null);
    }
  }

  return <Dialog title={sample ? 'Sample bill' : 'Bill details'} wide onClose={onClose}>
    <div className="dialog-body preview-body">
      <Invoice bill={bill} invoiceRef={invoice} sample={sample} />
      {currentPdf?.failed && <p className="error" role="alert">The PDF could not be created.</p>}
    </div>
    {showWhatsAppLink && currentPdf?.file && <div className="notice whatsapp-fallback">
      <p>Download the PDF, then open WhatsApp and attach it to the prepared message.</p>
      <a href={whatsappUrl(bill)} className="button secondary" target="_blank" rel="noreferrer">Open WhatsApp chat</a>
    </div>}
    <div className="dialog-actions preview-actions">
      {currentPdf?.file && !busy
        ? <a className="button secondary" href={currentPdf.url} download={currentPdf.file.name}><ArrowDownToLine size={16} /> Download PDF</a>
        : <button className="button secondary" type="button" disabled={!!busy || !currentPdf?.failed}
            onClick={() => { setPrepared(null); setPdfAttempt(pdfAttempt + 1); }}>
            <ArrowDownToLine size={16} />{currentPdf?.failed ? 'Retry PDF' : currentPdf ? 'Download PDF' : 'Preparing PDF…'}
          </button>}
      {!sample && <button className="button primary" type="button" disabled={!currentPdf?.file || !!busy} onClick={shareOnWhatsApp}>
        <MessageCircle size={16} />{busy === 'share' ? 'Sharing…' : 'WhatsApp'}
      </button>}
    </div>
  </Dialog>;
}
