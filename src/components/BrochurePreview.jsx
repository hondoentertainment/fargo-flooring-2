import Photo from './Photo';
import QuoteCode from './QuoteCode';
import PartnerMark from './PartnerMark';
import { specRows } from '../lib/product';
import './BrochurePreview.css';

const BrochurePreview = ({ formData }) => {
  return (
    <div className="brochure-document" id="brochure-node">
      {/* Panel 1: About */}
      <div className="brochure-panel panel-left">
        <h1 className="brochure-title">{formData.productName}</h1>
        <div className="brochure-price">{formData.price}</div>
        <div className="brochure-description">
          <h3>About this flooring</h3>
          <p>{formData.description}</p>
        </div>
        <QuoteCode formData={formData} />
      </div>

      {/* Panel 2: Visuals */}
      <div className="brochure-panel panel-center">
        <div className="brochure-hero-container">
          <Photo src={formData.heroImage} label="Room with this floor" className="brochure-hero-img" />
          <div className="brochure-swatch-insert">
            <Photo src={formData.swatchImage} label="Flooring swatch" />
          </div>
        </div>
      </div>

      {/* Panel 3: Specs & Contact */}
      <div className="brochure-panel panel-right">
        <div className="brochure-specs">
          <h3>Specifications</h3>
          <ul>
            {specRows(formData).map(([name, value]) => (
              <li key={name}><strong>{name}:</strong> {value}</li>
            ))}
          </ul>
        </div>

        <div className="brochure-footer-spacer" />

        <div className="brochure-partner">
          <PartnerMark formData={formData} maxHeight="100px" maxWidth="180px" />
          <div className="partner-details">
            <h2>{formData.partnerName}</h2>
            <p>{formData.partnerContact}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrochurePreview;
