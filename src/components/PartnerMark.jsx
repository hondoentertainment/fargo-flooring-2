/** The logo if there is one, otherwise the badge text, otherwise nothing. */
export default function PartnerMark({ formData, maxHeight, maxWidth }) {
  if (formData.partnerLogo) {
    return <img src={formData.partnerLogo} alt="" className="partner-logo" style={{ maxHeight, maxWidth }} />;
  }
  return formData.badge.trim() ? <div className="certified-badge">{formData.badge}</div> : null;
}
