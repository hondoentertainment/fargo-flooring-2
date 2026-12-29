import { useEffect, useRef } from 'react';
import { Archive, X, TriangleAlert } from 'lucide-react';
import ScaledPreview from './ScaledPreview';
import { ASSETS } from '../lib/assets';
import { findIssues } from '../lib/product';

export default function ReviewModal({ product, isExporting, onClose, onConfirm, error }) {
  const dialogRef = useRef(null);
  const issues = findIssues(product);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal?.();
    return () => dialog.close?.();
  }, []);

  return (
    <dialog ref={dialogRef} className="review-modal" aria-labelledby="review-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="review-header">
        <h2 id="review-title">Review Marketing Assets</h2>
        <button type="button" className="btn btn-outline btn-icon" onClick={onClose} aria-label="Close review">
          <X size={20} />
        </button>
      </div>
      <div className="review-body">
        {issues.length > 0 && (
          <div className="issue-list" role="status">
            <strong><TriangleAlert size={16} /> Check before you share</strong>
            <ul>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
          </div>
        )}
        <div className="review-grid">
          {Object.entries(ASSETS).map(([type, { label }]) => (
            <div className="review-item" key={type}>
              <h3>{label}</h3>
              <ScaledPreview type={type} product={product} maxHeight={420} />
            </div>
          ))}
        </div>
      </div>
      <div className="review-footer">
        {error && <p className="review-error" role="alert">{error}</p>}
        <button type="button" className="btn btn-outline" onClick={onClose} disabled={isExporting}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={isExporting}>
          <Archive size={18} /> {isExporting ? 'Packaging ZIP...' : 'Confirm & Export All'}
        </button>
      </div>
    </dialog>
  );
}
