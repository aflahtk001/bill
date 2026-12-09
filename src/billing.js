import { BedDouble, Waves, Sailboat, Flower2, Bike } from 'lucide-react';

export const services = {
  rooms: { name: 'Rooms & Stays', icon: BedDouble, color: 'blue', prompt: 'How many rooms?', duration: 'How many nights?', unit: 'room / night' },
  surfing: { name: 'Surfing', icon: Waves, color: 'cyan', prompt: 'How many people?', unit: 'person' },
  kayaking: { name: 'Kayaking', icon: Sailboat, color: 'teal', prompt: 'How many people?', unit: 'person' },
  yoga: { name: 'Yoga & Wellness', icon: Flower2, color: 'violet', prompt: 'How many people?', unit: 'person' },
  rentals: { name: 'Scooter & Bike Rentals', icon: Bike, color: 'orange', prompt: 'How many people need a rental?', duration: 'How many days?', unit: 'rental / day' },
};

export const storageKey = 'trip-b-bills-v1';
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });
const calendar = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const money = paise => currency.format(paise / 100);
export const billDate = iso => calendar.format(new Date(iso));
export const amount = item => item.quantity * item.duration * item.rate_paise;
export const total = items => items.reduce((sum, item) => sum + amount(item), 0);
export const newReference = id => 'TB-' + id.replaceAll('-', '').slice(0, 12).toUpperCase();

export function lineDetails(item) {
  const n = item.quantity;
  if (item.service === 'rooms') return `${n} ${n === 1 ? 'room' : 'rooms'} × ${item.duration} ${item.duration === 1 ? 'night' : 'nights'}`;
  const people = `${n} ${n === 1 ? 'person' : 'people'}`;
  if (item.service === 'rentals') return `${people} × ${item.duration} ${item.duration === 1 ? 'day' : 'days'}`;
  return people;
}

export function billMessage(bill) {
  const lines = bill.items.map(item => `${services[item.service].name} · ${lineDetails(item)} · ${money(amount(item))}`);
  const greeting = `Hi ${bill.customer_name}, here is your bill from Trip B Varakala.`;
  const details = [greeting, '', `Bill ${bill.reference} · ${billDate(bill.issued_at)}`, ...lines, '', `Total: ${money(total(bill.items))}`];
  return details.join('\n');
}

export function whatsappUrl(bill) {
  const digits = bill.customer_phone.replace(/\D/g, '');
  const number = digits.length === 10 && !bill.customer_phone.startsWith('+') ? '91' + digits : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(billMessage(bill))}`;
}

export const sampleBill = {
  reference: 'SAMPLE',
  customer_name: 'Sample Guest',
  customer_phone: '+91 00000 00000',
  customer_email: null,
  issued_at: '2026-12-10T12:00:00+05:30',
  items: [
    { service: 'rooms', quantity: 1, duration: 2, rate_paise: 240000 },
    { service: 'surfing', quantity: 2, duration: 1, rate_paise: 120000 },
  ],
};
