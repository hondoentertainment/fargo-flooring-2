import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  FileBox, Image as ImageIcon, BookOpen, Layout, Download, Printer, Maximize2, Minimize2, Archive, RefreshCw, CloudUpload,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import { generateFieldContent } from './services/ai';
import { BILLING_ENABLED } from './lib/config';
import PricingModal from './components/PricingModal';
import ProductForm from './components/ProductForm';
import ProductLibrary from './components/ProductLibrary';
import ReviewModal from './components/ReviewModal';
import ScaledPreview from './components/ScaledPreview';
import { ASSETS } from './lib/assets';
import { downloadBlob, renderNode, zipFiles } from './lib/export';
import { fileToDataUrl } from './lib/images';
import { DEFAULT_DATA, DEFAULT_IMAGES, LIMITS, slugify, uniqueSlugs } from './lib/product';
import {
  loadDraft, loadLibrary, mergeLibrary, parseLibrary, saveDraft, saveLibrary, serializeLibrary, watchLibrary,
} from './lib/storage';
import './App.css';

const ICONS = { flyer: FileBox, social: ImageIcon, brochure: BookOpen };
const FULL = 'Browser storage is full or blocked. Back up your products, then remove one or use fewer photos.';

/** Resolves once every photo on the export stage has loaded. */
const photosReady = (stage) => {
  const urls = [...stage.querySelectorAll('.photo')].map((el) => el.style.backgroundImage.slice(5, -2));
  const logos = [...stage.querySelectorAll('img')].map((el) => el.src);
  return Promise.all(
    [...new Set([...urls, ...logos])].map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode().catch(() => {});
    }),
  );
};

export default function App() {
  const { user } = useAuth();
  const [assetType, setAssetType] = useState('flyer');
  const [product, setProduct] = useState(loadDraft);
  const [library, setLibrary] = useState(loadLibrary);
  const [activeId, setActiveId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showPricing, setShowPricing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [generatingField, setGeneratingField] = useState(null);
  const [toast, setToast] = useState(null);
  // The product being rendered off-screen for export; follows the editor unless a batch is running.
  const [stageProduct, setStageProduct] = useState(null);
  const stageRef = useRef(null);

  const notify = (text, isError = false) => setToast({ text, isError });

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), toast.isError ? 7000 : 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => watchLibrary(() => setLibrary(loadLibrary())), []);

  // Changes whenever another product is loaded into the editor, so a late AI draft can tell.
  const editorRef = useRef(0);

  const updateProduct = (next) => {
    setProduct(next);
    if (!saveDraft(next)) notify(FULL, true);
  };

  /** `change` gets the list as it is stored now, which another tab may have altered. */
  const commitLibrary = (change) => {
    const entries = change(loadLibrary());
    if (!saveLibrary(entries)) {
      notify(FULL, true);
      return false;
    }
    setLibrary(entries);
    return true;
  };

  const handleImage = async (name, file) => {
    try {
      const url = await fileToDataUrl(file, { keepAlpha: name === 'partnerLogo' });
      setProduct((prev) => {
        const next = { ...prev, [name]: url };
        if (!saveDraft(next)) queueMicrotask(() => notify(FULL, true));
        return next;
      });
    } catch (error) {
      notify(error.message, true);
    }
  };

  const handleGenerate = async (name) => {
    setGeneratingField(name);
    const editor = editorRef.current;
    try {
      const { heroImage: _hero, swatchImage: _swatch, partnerLogo: _logo, ...text } = product;
      const generated = (await generateFieldContent(name, text)).slice(0, LIMITS[name]);
      if (editor !== editorRef.current) {
        notify('The AI draft was dropped because you switched products.');
        return;
      }
      setProduct((prev) => {
        const next = { ...prev, [name]: generated };
        saveDraft(next);
        return next;
      });
    } catch (error) {
      notify(error.message, true);
    } finally {
      setGeneratingField(null);
    }
  };

  const handleSaveToPortfolio = async () => {
    setIsUploading(true);
    const { error } = await supabase
      .from('saved_assets')
      .insert({ user_id: user.id, asset_type: assetType, form_data: product });
    setIsUploading(false);
    if (error) {
      console.error('Portfolio save failed', error);
      notify('Could not save to your portfolio. Try again.', true);
    } else {
      notify('Saved to your portfolio.');
    }
  };

  const saveAsNew = () => {
    const id = crypto.randomUUID();
    if (commitLibrary((saved) => [...saved, { id, product }])) {
      setActiveId(id);
      notify('Product saved.');
    }
  };

  const handleSave = () => {
    if (!activeId) return saveAsNew();
    // mergeLibrary puts it back if another tab deleted it: the user has just asked to keep it.
    if (commitLibrary((saved) => mergeLibrary(saved, [{ id: activeId, product }]))) {
      notify('Changes saved.');
    }
  };

  const handleOpen = (id) => {
    const saved = library.find((entry) => entry.id === id);
    const open = library.find((entry) => entry.id === activeId);
    const baseline = open ? open.product : DEFAULT_DATA;
    const isDirty = JSON.stringify(product) !== JSON.stringify(baseline);
    if (isDirty && !window.confirm('Open this product? Unsaved edits to the current one will be lost.')) return;
    editorRef.current += 1;
    updateProduct(saved.product);
    setActiveId(id);
  };

  const handleDelete = (id) => {
    const { product: target } = library.find((entry) => entry.id === id);
    if (!window.confirm(`Delete "${target.productName || 'Untitled product'}" from saved products?`)) return;
    if (commitLibrary((saved) => saved.filter((entry) => entry.id !== id)) && id === activeId) setActiveId(null);
  };

  const handleReset = () => {
    if (!window.confirm('Reset all form fields? Saved products are not affected.')) return;
    editorRef.current += 1;
    updateProduct(DEFAULT_DATA);
    setActiveId(null);
  };

  const handleRestore = async (file) => {
    try {
      const incoming = parseLibrary(await file.text());
      if (commitLibrary((saved) => mergeLibrary(saved, incoming))) {
        notify(`${incoming.length} product${incoming.length === 1 ? '' : 's'} restored.`);
      }
    } catch (error) {
      notify(error.message, true);
    }
  };

  /** Render the given products off-screen, one at a time, and return named PNG files. */
  const renderProducts = async (jobs, types) => {
    const files = [];
    for (const { product: item, prefix } of jobs) {
      flushSync(() => setStageProduct(item));
      await photosReady(stageRef.current);
      for (const type of types) {
        const node = stageRef.current.querySelector(`[data-asset="${type}"]`).firstElementChild;
        files.push({ name: `${prefix}${type}.png`, blob: await renderNode(node, type) });
      }
    }
    return files;
  };

  const runExport = async (work, doneText) => {
    setIsExporting(true);
    setToast(null);
    try {
      await work();
      notify(doneText);
      return true;
    } catch (error) {
      console.error('Export failed', error);
      notify('The export failed. Try again, or use a smaller photo.', true);
      return false;
    } finally {
      setStageProduct(null);
      setIsExporting(false);
    }
  };

  const exportImage = () =>
    runExport(async () => {
      const slug = slugify(product.productName);
      const [file] = await renderProducts([{ product, prefix: `${slug}-` }], [assetType]);
      downloadBlob(file.blob, file.name);
    }, 'Image downloaded.');

  const exportCurrent = async () => {
    const exported = await runExport(async () => {
      const slug = slugify(product.productName);
      const files = await renderProducts([{ product, prefix: `${slug}-` }], Object.keys(ASSETS));
      downloadBlob(await zipFiles(files), `${slug}.zip`);
    }, 'ZIP file downloaded.');
    if (exported) setShowReview(false);
  };

  const exportLibrary = () =>
    runExport(async () => {
      const slugs = uniqueSlugs(library.map((entry) => entry.product));
      const jobs = library.map((entry, i) => ({ product: entry.product, prefix: `${slugs[i]}/` }));
      downloadBlob(await zipFiles(await renderProducts(jobs, Object.keys(ASSETS))), 'flooring-products.zip');
    }, `ZIP file with ${library.length} product${library.length === 1 ? '' : 's'} downloaded.`);

  const { page } = ASSETS[assetType];
  const PrintAsset = ASSETS[assetType].Component;

  return (
    <>
      <Helmet><title>Flyer, post and brochure maker | Fargo Flooring</title></Helmet>
      {/* Each sheet prints on its own paper orientation. */}
      {page && <style>{`@page { size: ${page}; margin: 0; }`}</style>}

      <div className={`app-container ${isFullscreen ? 'app-fullscreen' : ''}`}>
        {!isFullscreen && (
          <aside className="sidebar">
            <h1 className="brand-header">
              <Link to="/" aria-label="Fargo Generator, back to home">
                <Layout size={24} color="var(--accent-sapphire)" />
                <span>Fargo Generator</span>
              </Link>
            </h1>
            <nav className="asset-nav" aria-label="Asset type">
              {Object.entries(ASSETS).map(([type, { label }]) => {
                const Icon = ICONS[type];
                return (
                  <button
                    key={type}
                    type="button"
                    className={`nav-item ${assetType === type ? 'active' : ''}`}
                    aria-pressed={assetType === type}
                    onClick={() => setAssetType(type)}
                  >
                    <Icon size={18} /> {label}
                  </button>
                );
              })}
            </nav>
            <ProductLibrary
              entries={library}
              activeId={activeId}
              isExporting={isExporting}
              onSave={handleSave}
              onSaveCopy={saveAsNew}
              onOpen={handleOpen}
              onDelete={handleDelete}
              onExportAll={exportLibrary}
              onBackup={() =>
                downloadBlob(new Blob([serializeLibrary(library)], { type: 'application/json' }), 'flooring-products.json')
              }
              onRestore={handleRestore}
            />
            {BILLING_ENABLED && (
              <button type="button" className="nav-item" onClick={() => setShowPricing(true)}>Upgrade to Pro</button>
            )}
            <button type="button" className="nav-item reset-item" onClick={handleReset}>
              <RefreshCw size={14} /> Reset to Defaults
            </button>
          </aside>
        )}

        <main className="main-content">
          {!isFullscreen && (
            <ProductForm
              product={product}
              onText={(name, value) => updateProduct({ ...product, [name]: value })}
              onImage={handleImage}
              onGenerate={handleGenerate}
              onToggleCode={(showCode) => updateProduct({ ...product, showCode })}
              onCopyLink={(link) =>
                navigator.clipboard.writeText(link).then(
                  () => notify('Customer link copied.'),
                  () => notify('Copying is blocked here. Open the customer page and copy its address.', true),
                )
              }
              generatingField={generatingField}
              onClearImage={(name) => updateProduct({ ...product, [name]: DEFAULT_IMAGES[name] })}
            />
          )}

          <section className="preview-panel" aria-label="Preview">
            <div className="action-bar">
              <button type="button" className="btn btn-outline" onClick={() => setIsFullscreen(!isFullscreen)}>
                {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => window.print()} disabled={!page || isExporting}>
                <Printer size={18} /> Print / PDF
              </button>
              <button type="button" className="btn btn-outline" onClick={exportImage} disabled={isExporting}>
                <Download size={18} /> Download Image
              </button>
              {user && (
                <button type="button" className="btn btn-outline" onClick={handleSaveToPortfolio} disabled={isUploading || isExporting}>
                  <CloudUpload size={18} /> {isUploading ? 'Saving...' : 'Save to Portfolio'}
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => { setToast(null); setShowReview(true); }} disabled={isExporting}>
                <Archive size={18} /> {isExporting ? 'Exporting...' : 'Export All (ZIP)'}
              </button>
            </div>
            <ScaledPreview type={assetType} product={product} />
          </section>
        </main>

        {showReview && (
          <ReviewModal product={product} isExporting={isExporting} onClose={() => setShowReview(false)} onConfirm={exportCurrent}
            error={toast?.isError ? toast.text : ''}
          />
        )}
        {BILLING_ENABLED && <PricingModal isOpen={showPricing} onClose={() => setShowPricing(false)} />}
        {/* The review dialog covers the page, so it shows errors itself. */}
        {toast && !(showReview && toast.isError) && (
          <div className={`toast-notification ${toast.isError ? 'toast-error' : ''}`} role={toast.isError ? 'alert' : 'status'}>
            {toast.text}
          </div>
        )}
      </div>

      {/* Full-size copies: one for the printer, and a set for image export. */}
      <div className="print-only" aria-hidden="true"><PrintAsset formData={product} /></div>
      {stageProduct && (
        <div className="export-stage" ref={stageRef} aria-hidden="true">
          {Object.entries(ASSETS).map(([type, asset]) => {
            const { Component } = asset;
            return <div key={type} data-asset={type}><Component formData={stageProduct} /></div>;
          })}
        </div>
      )}
    </>
  );
}
