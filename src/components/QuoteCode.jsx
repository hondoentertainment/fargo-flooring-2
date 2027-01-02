import { useMemo } from 'react';
import { customerLink, qrImage } from '../lib/share';

/** The printed code a customer scans to price their own room. */
export default function QuoteCode({ formData }) {
  const image = useMemo(() => (formData.showCode ? qrImage(customerLink(formData)) : null), [formData]);
  if (!image) return null;
  return (
    <div className="quote-code">
      <img src={image} alt="QR code to price this floor" />
      <p>Scan to price<br />your room</p>
    </div>
  );
}
