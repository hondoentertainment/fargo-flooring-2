import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { Mail, Phone, Plus, Printer, Trash2 } from 'lucide-react';
import { specRows } from '../lib/product';
import { quote } from '../lib/quote';
import { contactLinks, decodeProduct } from '../lib/share';
import './FloorPage.css';

const WASTE = [
  [5, 'Simple square room'],
  [10, 'Most rooms'],
  [15, 'Diagonal, or many corners'],
];
const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const number = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
const plural = (n, word, many = `${word}s`) => `${number(n)} ${n === 1 ? word : many}`;
let nextId = 1;
const newRoom = (name = '') => ({ id: nextId++, name, length: '', width: '' });

/** The estimate as plain text, for the shop. */
function summary(product, rooms, wastePct, result) {
  return [
    `${product.productName}${product.price ? `, ${product.price}` : ''}`,
    ...rooms.flatMap((room, i) =>
      result.areas[i] ? [`${room.name || `Room ${i + 1}`}: ${room.length} x ${room.width} ft, ${number(result.areas[i])} sq ft`] : [],
    ),
    `With ${wastePct}% extra for cuts: ${number(result.needed)} sq ft`,
    ...(result.boxes ? [`Boxes: ${result.boxes}`] : []),
    ...(result.cost ? [`Material estimate: ${money(result.cost)}`] : []),
  ].join('\n');
}

function Calculator({ product }) {
  const [rooms, setRooms] = useState(() => [newRoom('Living room')]);
  const [wastePct, setWaste] = useState(10);
  const result = quote({ rooms, wastePct, price: product.price, coverage: product.coverage });
  const { email, phone } = contactLinks(product.partnerContact);
  const change = (id, field, value) => setRooms(rooms.map((room) => (room.id === id ? { ...room, [field]: value } : room)));
  const text = summary(product, rooms, wastePct, result);
  const mail = `mailto:${email}?subject=${encodeURIComponent(`Quote: ${product.productName}`)}&body=${encodeURIComponent(`${text}\n\nPlease send me a quote with installation.`)}`;

  return (
    <section className="floor-calc" aria-labelledby="calc-title">
      <h2 id="calc-title">Price your room</h2>
      <p className="floor-hint">Measure the longest and widest points. Write feet and inches as 12&apos; 6&quot; or 12.5.</p>
      {rooms.map((room, i) => {
        const label = room.name || `Room ${i + 1}`;
        return (
          <fieldset key={room.id} className="floor-room">
            <legend className="sr-only">{label}</legend>
            <label>Room<input value={room.name} maxLength={30} placeholder={`Room ${i + 1}`} onChange={(e) => change(room.id, 'name', e.target.value)} /></label>
            <label>Length (ft)<input value={room.length} maxLength={12} onChange={(e) => change(room.id, 'length', e.target.value)} /></label>
            <label>Width (ft)<input value={room.width} maxLength={12} onChange={(e) => change(room.id, 'width', e.target.value)} /></label>
            <span className="floor-area">{result.areas[i] ? `${number(result.areas[i])} sq ft` : ''}</span>
            {rooms.length > 1 && (
              <button type="button" className="floor-remove" aria-label={`Remove ${label}`} onClick={() => setRooms(rooms.filter(({ id }) => id !== room.id))}>
                <Trash2 size={18} />
              </button>
            )}
          </fieldset>
        );
      })}
      {result.unread > 0 && <p className="floor-warning" role="status">Finish the length and width of every room to include it.</p>}
      <button type="button" className="floor-btn floor-add" disabled={rooms.length >= 12} onClick={() => setRooms([...rooms, newRoom()])}>
        <Plus size={18} /> Add a room
      </button>

      <fieldset className="floor-waste">
        <legend>Extra for cuts</legend>
        {WASTE.map(([pct, why]) => (
          <label key={pct}>
            <input type="radio" name="waste" checked={wastePct === pct} onChange={() => setWaste(pct)} />
            <span><strong>{pct}%</strong> {why}</span>
          </label>
        ))}
      </fieldset>

      <div className="floor-result" aria-live="polite">
        {result.area > 0 ? (
          <>
            {result.cost !== null && <p className="floor-total">{money(result.cost)}</p>}
            <p>
              {plural(result.area, 'square foot', 'square feet')} of floor, {number(result.needed)} with cuts
              {result.boxes !== null && <>. That is <strong>{plural(result.boxes, 'box', 'boxes')}</strong>, {number(result.billed)} sq ft in all</>}.
            </p>
            <p className="floor-hint">
              {result.cost !== null
                ? 'Material only. Installation, underlay, trim, delivery and tax are not included. The shop confirms the final price.'
                : 'The shop will price this for you.'}
            </p>
          </>
        ) : (
          <p>Enter a length and width to see how much you need.</p>
        )}
      </div>

      <div className="floor-actions">
        {email && <a className="floor-btn floor-btn-main" href={result.area > 0 ? mail : `mailto:${email}`}><Mail size={18} /> Send to the shop</a>}
        {phone && <a className="floor-btn" href={`tel:${phone}`}><Phone size={18} /> Call</a>}
        <button type="button" className="floor-btn" onClick={() => window.print()}><Printer size={18} /> Print</button>
      </div>
    </section>
  );
}

export default function FloorPage() {
  const product = decodeProduct(useLocation().hash);
  if (!product) {
    return (
      <main className="floor-page">
        <Helmet><title>Floor not found | Fargo Flooring</title></Helmet>
        <h1>This link is incomplete</h1>
        <p>Scan the code on the flyer again, or ask the shop for a new link.</p>
        <p><Link to="/">Go to the home page</Link></p>
      </main>
    );
  }
  return (
    <main className="floor-page">
      <Helmet>
        <title>{`${product.productName} | Price your room`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <header className="floor-head">
        <p className="floor-shop">{product.partnerName}</p>
        <h1>{product.productName}</h1>
        {product.price && <p className="floor-price">{product.price}</p>}
        <dl>
          {specRows(product).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      </header>
      <Calculator product={product} />
      <footer className="floor-foot">{product.partnerName}{product.partnerContact && <><br />{product.partnerContact}</>}</footer>
    </main>
  );
}
