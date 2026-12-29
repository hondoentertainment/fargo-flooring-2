import { useLayoutEffect, useRef, useState } from 'react';
import { ASSETS } from '../lib/assets';

/** Shows an asset at its true proportions, shrunk to fit the space it is given. */
export default function ScaledPreview({ type, product, maxHeight }) {
  const { Component, width, height } = ASSETS[type];
  const frameRef = useRef(null);
  const [available, setAvailable] = useState(width / 2);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const measure = () => setAvailable(frame.clientWidth || width / 2);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [width]);

  const scale = Math.min(1, available / width, maxHeight ? maxHeight / height : 1);
  return (
    <div className="scaled-frame" ref={frameRef}>
      <div className="scaled-box" style={{ width: width * scale, height: height * scale }}>
        <div className="scaled-doc" style={{ width, height, transform: `scale(${scale})` }}>
          <Component formData={product} />
        </div>
      </div>
    </div>
  );
}
