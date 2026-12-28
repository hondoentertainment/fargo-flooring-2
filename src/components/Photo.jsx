/**
 * A cropped photo. Drawn as a background because html2canvas ignores
 * `object-fit`, which stretched photos in downloaded images.
 */
export default function Photo({ src, label, className }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`photo ${className || ''}`}
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}
