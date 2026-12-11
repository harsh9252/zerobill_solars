import React, { useState, useEffect } from 'react';
import { fetchAuthorizedFileUrl } from '../api/client.js';

/**
 * Renders an image or iframe from a JWT-protected file endpoint by fetching
 * it with Authorization header and converting to a revocable blob URL.
 */
export function AuthImage({ src, alt, fallback = null, onError, ...props }) {
  const [resolved, setResolved] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlob = '';
    setFailed(false);

    if (!src) {
      setResolved('');
      return () => {};
    }

    if (src.startsWith('blob:') || src.startsWith('data:')) {
      setResolved(src);
      return () => {};
    }

    fetchAuthorizedFileUrl(src)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        createdBlob = url;
        setResolved(url);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          if (onError) onError();
        }
      });

    return () => {
      active = false;
      if (createdBlob && createdBlob.startsWith('blob:')) {
        URL.revokeObjectURL(createdBlob);
      }
    };
  }, [src, onError]);

  if (failed || !resolved) return fallback;
  return <img src={resolved} alt={alt} {...props} />;
}

export function AuthFrame({ src, title, ...props }) {
  const [resolved, setResolved] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlob = '';
    setFailed(false);

    if (!src) {
      setResolved('');
      return () => {};
    }

    fetchAuthorizedFileUrl(src)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        createdBlob = url;
        setResolved(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdBlob && createdBlob.startsWith('blob:')) {
        URL.revokeObjectURL(createdBlob);
      }
    };
  }, [src]);

  if (failed) return <p style={{ color: '#dc2626' }}>Unable to preview document.</p>;
  if (!resolved) return <p>Loading preview...</p>;
  return <iframe src={resolved} title={title} {...props} />;
}
