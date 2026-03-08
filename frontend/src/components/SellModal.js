import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import authService from '../services/authService';
import './SellModal.css';

const SellModal = ({ artwork, account, onClose, onSuccess, setLoading }) => {
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [listed, setListed] = useState(false);
  const [error, setError] = useState('');
  const overlayRef = useRef(null);
  const modalRef = useRef(null);
  const checkmarkContainerRef = useRef(null);
  const checkmarkCircleRef = useRef(null);
  const checkmarkPathRef = useRef(null);

  useEffect(() => {
    // entrance animation
    const tl = gsap.timeline();
    tl.fromTo(overlayRef.current,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' }
    ).fromTo(modalRef.current,
      { scale: 0.7, opacity: 0, y: 40 },
      { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.7)' },
      '-=0.15'
    );
  }, []);

  const closeWithAnimation = (callback) => {
    const tl = gsap.timeline({ onComplete: callback });
    tl.to(modalRef.current, {
      scale: 0.85,
      opacity: 0,
      y: 20,
      duration: 0.25,
      ease: 'power2.in'
    }).to(overlayRef.current, {
      opacity: 0,
      duration: 0.2,
      ease: 'power2.in'
    }, '-=0.1');
  };

  const playCheckmarkAndClose = () => {
    const tl = gsap.timeline({
      onComplete: () => closeWithAnimation(onSuccess),
    });

    // show checkmark container
    tl.set(checkmarkContainerRef.current, { display: 'flex' })
      // pop in the circle
      .fromTo(checkmarkCircleRef.current,
        { scale: 0, rotation: -90, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }
      )
      // draw the path
      .fromTo(checkmarkPathRef.current,
        { strokeDasharray: '0 100' },
        { strokeDasharray: '100 100', duration: 0.55, ease: 'power2.out' },
        '-=0.2'
      )
      // small bounce
      .to(checkmarkCircleRef.current, {
        scale: 1.12,
        duration: 0.18,
        yoyo: true,
        repeat: 1,
        ease: 'power2.inOut',
      })
      // hold, then close
      .to({}, { duration: 1.0 });
  };

  const handleClose = () => closeWithAnimation(onClose);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedPrice = parseFloat(price);
    if (!price || isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price greater than 0');
      return;
    }
    setError('');
    setSubmitting(true);
    if (setLoading) setLoading(true);

    try {
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = authService.getToken();

      const response = await fetch(`${API_BASE_URL}/api/artworks/${artwork.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify({
          price: parsedPrice,
          isForSale: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.msg || 'Failed to list artwork for sale');
      }

      setListed(true);
      playCheckmarkAndClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
      if (setLoading) setLoading(false);
    }
  };

  return (
    <div className="sell-modal-overlay" ref={overlayRef} onClick={listed ? undefined : handleClose}>
      <div className="sell-modal" ref={modalRef} onClick={(e) => e.stopPropagation()}>

        {/* Checkmark success overlay — hidden until listing succeeds */}
        <div className="sell-checkmark-container" ref={checkmarkContainerRef} style={{ display: 'none' }}>
          <svg
            ref={checkmarkCircleRef}
            className="sell-checkmark-svg"
            width="88"
            height="88"
            viewBox="0 0 88 88"
          >
            <circle cx="44" cy="44" r="40" fill="none" stroke="#4ade80" strokeWidth="4" />
            <path
              ref={checkmarkPathRef}
              className="sell-checkmark-path"
              d="M26 44 L39 57 L62 31"
              fill="none"
              stroke="#4ade80"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="sell-checkmark-label">Listed for Sale!</p>
        </div>

        {/* Main form content */}
        <div className={`sell-modal-body ${listed ? 'sell-modal-body--hidden' : ''}`}>
          <button className="sell-modal-close" onClick={handleClose}>×</button>

          <div className="sell-modal-header">
            <div className="sell-modal-icon">💰</div>
            <h2 className="sell-modal-title">List for Sale</h2>
            <p className="sell-modal-subtitle">Set a price to relist this artwork on the marketplace</p>
          </div>

          {/* Artwork preview */}
          <div className="sell-artwork-preview">
            <img
              src={artwork.imageUrl}
              alt={artwork.title}
              className="sell-preview-image"
            />
            <div className="sell-preview-info">
              <span className="sell-preview-title">{artwork.title}</span>
              <span className="sell-preview-artist">by {artwork.artist}</span>
            </div>
          </div>

          <form className="sell-modal-form" onSubmit={handleSubmit}>
            <div className="sell-form-group">
              <label className="sell-form-label">Listing Price</label>
              <div className="sell-price-input-wrapper">
                <input
                  type="number"
                  className="sell-price-input"
                  placeholder="0.000"
                  step="0.001"
                  min="0.001"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  autoFocus
                />
                <span className="sell-price-currency">ETH</span>
              </div>
              {error && <p className="sell-form-error">{error}</p>}
            </div>

            <p className="sell-notice">
              Once listed, the artwork will appear in the marketplace. When sold, ETH will be sent directly to your MetaMask wallet.
            </p>

            <div className="sell-modal-actions">
              <button type="button" className="sell-btn-cancel" onClick={handleClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="sell-btn-confirm" disabled={submitting}>
                {submitting ? 'Listing...' : 'List for Sale'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SellModal;
