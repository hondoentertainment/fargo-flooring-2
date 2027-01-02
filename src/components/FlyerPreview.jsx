import Photo from './Photo';
import QuoteCode from './QuoteCode';
import PartnerMark from './PartnerMark';
import { specRows } from '../lib/product';
import './FlyerPreview.css';

const FlyerPreview = ({ formData }) => {
  return (
    <div className="flyer-document" id="flyer-node">
      {/* Top Banner section */}
      <div className="flyer-header">
        <h1 className="flyer-title">{formData.productName}</h1>
        <div className="flyer-price">{formData.price}</div>
      </div>

      {/* Main Image */}
      <div className="flyer-hero">
        <Photo src={formData.heroImage} label="Room with this floor" className="hero-img" />
        <div className="flyer-swatch-insert">
          <Photo src={formData.swatchImage} label="Flooring swatch" />
        </div>
      </div>

      {/* Body Specs */}
      <div className="flyer-body">
        <div className="flyer-description">
          <h3>About this flooring</h3>
          <p>{formData.description}</p>
        </div>
        
        <div className="flyer-specs">
          <h3>Specifications</h3>
          <ul>
            {specRows(formData).map(([name, value]) => (
              <li key={name}><strong>{name}:</strong> {value}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer / Partner Ribbon */}
      <div className="flyer-footer">
        <PartnerMark formData={formData} maxHeight="80px" maxWidth="150px" />
        <div className="partner-details">
          <h2>{formData.partnerName}</h2>
          <p>{formData.partnerContact}</p>
        </div>
        <QuoteCode formData={formData} />
      </div>
    </div>
  );
};

export default FlyerPreview;
