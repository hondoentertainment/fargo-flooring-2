import FlyerPreview from '../components/FlyerPreview';
import SocialPreview from '../components/SocialPreview';
import BrochurePreview from '../components/BrochurePreview';

// Sizes are CSS pixels: 96 per inch for the printed sheets.
export const ASSETS = {
  flyer: { label: 'Marketing Flyer', Component: FlyerPreview, width: 816, height: 1056, page: '8.5in 11in' },
  social: { label: 'Social Post', Component: SocialPreview, width: 1080, height: 1080, page: null },
  brochure: { label: 'Full Brochure', Component: BrochurePreview, width: 1056, height: 816, page: '11in 8.5in' },
};
