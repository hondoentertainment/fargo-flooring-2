import { Loader2, Wand2 } from 'lucide-react';
import { LIMITS } from '../lib/product';

const TEXT = [
  ['productName', 'Product Name'],
  ['price', 'Price'],
  ['dimensions', 'Dimensions'],
  ['warranty', 'Warranty'],
  ['finish', 'Finish'],
  ['core', 'Core'],
  ['description', 'Description'],
];
const PARTNER = [
  ['partnerName', 'Partner / Location Name'],
  ['partnerContact', 'Contact Info'],
  ['badge', 'Badge (e.g. Certified Installer)'],
];

// Copy can be drafted by AI. Prices, sizes, warranties and contact details are facts, so they cannot.
const AI_FIELDS = ['productName', 'description'];

function TextField({ name, label, product, onText, onGenerate, generatingField }) {
  const Tag = name === 'description' ? 'textarea' : 'input';
  return (
    <div className="form-group">
      <div className="label-row">
        <label htmlFor={name}>{label}</label>
        {AI_FIELDS.includes(name) && (
          <button
            type="button"
            className="ai-wand-btn"
            onClick={() => onGenerate(name)}
            disabled={generatingField !== null}
            aria-label={`Draft ${label.toLowerCase()} with AI`}
            title="Draft with AI"
          >
            {generatingField === name ? <Loader2 size={14} className="spin" /> : <Wand2 size={14} />}
          </button>
        )}
      </div>
      <Tag
        id={name}
        className="form-control"
        value={product[name]}
        maxLength={LIMITS[name]}
        onChange={(e) => onText(name, e.target.value)}
      />
      <span className="char-count">{product[name].length} / {LIMITS[name]}</span>
    </div>
  );
}

function ImageField({ name, label, isCustom, onImage, onClearImage }) {
  return (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        type="file"
        className="form-control"
        accept="image/*"
        onChange={(e) => {
          const [file] = e.target.files;
          e.target.value = '';
          if (file) onImage(name, file);
        }}
      />
      {isCustom && (
        <button type="button" className="link-btn" onClick={() => onClearImage(name)}>
          Remove uploaded {label.toLowerCase()}
        </button>
      )}
    </div>
  );
}

export default function ProductForm({ product, onText, onImage, onClearImage, onGenerate, generatingField }) {
  const text = (fields) =>
    fields.map(([name, label]) => <TextField key={name} {...{ name, label, product, onText, onGenerate, generatingField }} />);
  const image = (name, label) => (
    <ImageField {...{ name, label, onImage, onClearImage }} isCustom={Boolean(product[name]?.startsWith('data:'))} />
  );
  return (
    <section className="editor-panel" aria-label="Product details">
      <h2>Edit Details</h2>
      <p className="hint">Leave a specification blank to leave it off the sheet.</p>
      {text(TEXT)}
      <hr />
      {image('heroImage', 'Hero Image')}
      {image('swatchImage', 'Swatch Image')}
      <hr />
      {text(PARTNER)}
      {image('partnerLogo', 'Custom Brand Logo')}
    </section>
  );
}
