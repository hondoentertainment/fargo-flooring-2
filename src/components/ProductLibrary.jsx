import { useRef } from 'react';
import { Archive, Copy, Download, Save, Trash2, Upload } from 'lucide-react';

export default function ProductLibrary({
  entries, activeId, isExporting, onSave, onSaveCopy, onOpen, onDelete, onExportAll, onBackup, onRestore,
}) {
  const fileRef = useRef(null);
  return (
    <section className="library" aria-label="Saved products">
      <h2>Saved Products</h2>
      <div className="library-actions">
        <button type="button" className="btn btn-outline btn-small" onClick={onSave}>
          <Save size={14} /> {activeId ? 'Save changes' : 'Save product'}
        </button>
        {activeId && (
          <button type="button" className="btn btn-outline btn-small" onClick={onSaveCopy}>
            <Copy size={14} /> Save as new
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="hint">Save this product to reuse it later and to export several at once.</p>
      ) : (
        <ul className="library-list">
          {entries.map(({ id, product }) => (
            <li key={id} className={id === activeId ? 'active' : ''}>
              <button type="button" className="library-open" aria-current={id === activeId} onClick={() => onOpen(id)}>
                <span>{product.productName || 'Untitled product'}</span>
                <small>{product.price}</small>
              </button>
              <button type="button" className="library-delete" aria-label={`Delete ${product.productName || 'untitled product'}`} onClick={() => onDelete(id)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="library-actions">
        {entries.length > 0 && (
          <>
            <button type="button" className="btn btn-outline btn-small" onClick={onExportAll} disabled={isExporting}>
              <Archive size={14} /> Export every product
            </button>
            <button type="button" className="btn btn-outline btn-small" onClick={onBackup}>
              <Download size={14} /> Back up
            </button>
          </>
        )}
        <button type="button" className="btn btn-outline btn-small" onClick={() => fileRef.current.click()}>
          <Upload size={14} /> Restore
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Restore products from a backup file"
          onChange={(e) => {
            const [file] = e.target.files;
            e.target.value = '';
            if (file) onRestore(file);
          }}
        />
      </div>
    </section>
  );
}
