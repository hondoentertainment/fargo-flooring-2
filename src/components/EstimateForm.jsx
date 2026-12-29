import { CONTACT_EMAIL } from '../lib/config';
import { estimateMailto } from '../lib/estimate';

export default function EstimateForm() {
  const handleSubmit = (e) => {
    e.preventDefault();
    window.location.assign(estimateMailto(CONTACT_EMAIL, Object.fromEntries(new FormData(e.currentTarget))));
  };
  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="firstName">First Name</label>
          <input id="firstName" name="firstName" className="form-input" autoComplete="given-name" required />
        </div>
        <div className="form-group">
          <label htmlFor="lastName">Last Name</label>
          <input id="lastName" name="lastName" className="form-input" autoComplete="family-name" required />
        </div>
      </div>
      <div className="form-group">
        <label htmlFor="email">Email Address</label>
        <input id="email" name="email" type="email" className="form-input" autoComplete="email" required />
      </div>
      <div className="form-group">
        <label htmlFor="details">Project Details</label>
        <textarea id="details" name="details" rows={4} className="form-input" required />
      </div>
      <button type="submit" className="btn-submit font-heading">Request Free Estimate</button>
      <p className="form-note">This opens your email app with the request filled in.</p>
    </form>
  );
}
