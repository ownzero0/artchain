import React, { useState } from 'react';
import './NFTCard.css';

const NFTCard = ({ nft, onPurchase, showFullMetadata = false }) => {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setIsLoading(false);
  };

  const formatPrice = (price, currency) => {
    const numPrice = parseFloat(price || 0);
    if (currency === 'ETH') {
      return `${numPrice.toFixed(3)} ETH`;
    }
    return `$${numPrice.toLocaleString()}`;
  };

  const getUSDPrice = (ethPrice) => {
    return (parseFloat(ethPrice || 0) * 2500).toFixed(0);
  };

  const truncateAddress = (address) => {
    if (!address) return 'Unknown';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getImageUrl = (url) => {
    if (!url || imageError) {
      return `data:image/svg+xml,${encodeURIComponent(`
        <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="url(#grad1)"/>
          <defs>
            <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#1a1a2e;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#16213e;stop-opacity:1" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="120" r="30" fill="#667eea" opacity="0.5"/>
          <text x="50%" y="50%" fill="#667eea" text-anchor="middle" dy=".3em" font-size="14" font-family="Arial" font-weight="600">
            🎨 NFT Preview
          </text>
          <text x="50%" y="70%" fill="#ffffff" text-anchor="middle" dy=".3em" font-size="12" font-family="Arial" opacity="0.7">
            Image Loading...
          </text>
        </svg>
      `)}`;
    }

    // return the URL as-is since these are already optimized OpenSea URLs
    return url;
  };

  return (
    <div className="nft-card">
      <div className="nft-image-container">
        {isLoading && (
          <div className="nft-image-placeholder">
            <div className="loading-spinner"></div>
          </div>
        )}
        <img
          src={getImageUrl(nft.image_url)}
          alt={nft.name}
          className={`nft-image ${isLoading ? 'loading' : ''}`}
          onLoad={handleImageLoad}
          onError={handleImageError}
          loading="lazy"
        />

        {/* Watermark Overlays */}
        <div className="image-watermarks">
          <div className="watermark-corner watermark-top-left">
            <span className="watermark-logo">🎨 ArtChain</span>
          </div>
          <div className="watermark-corner watermark-top-right">
            <span className="watermark-text">PREVIEW</span>
          </div>
          <div className="watermark-center">
            <div className="watermark-logo-large">
              <span className="logo-icon">🎨</span>
              <span className="logo-text">ArtChain</span>
              <span className="preview-text">MARKETPLACE PREVIEW</span>
            </div>
          </div>
          <div className="watermark-corner watermark-bottom-left">
            <span className="watermark-text">© Original Creator</span>
          </div>
        </div>

        <div className="nft-overlay">
          <button className="view-btn" onClick={() => window.open(nft.permalink, '_blank')}>
            View Original on OpenSea →
          </button>
        </div>
      </div>

      <div className="nft-info">
        <div className="nft-header">
          <h3 className="nft-name" title={nft.name}>
            {nft.name || `${nft.collection} #${nft.identifier}`}
          </h3>
          <div className="nft-collection">
            {nft.collection.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </div>
        </div>

        <div className="nft-price-section">
          <div className="current-price">
            <span className="price-label">Current Price</span>
            <div className="price-values">
              <span className="eth-price">
                {formatPrice(nft.current_price?.value, nft.current_price?.currency)}
              </span>
              <span className="usd-price">
                ≈ ${getUSDPrice(nft.current_price?.value)}
              </span>
            </div>
          </div>
        </div>

        {nft.creator && (
          <div className="nft-creator">
            <span className="creator-label">Creator:</span>
            <span className="creator-name" title={nft.creator.address}>
              {nft.creator.name || truncateAddress(nft.creator.address)}
            </span>
          </div>
        )}

        {showFullMetadata && nft.traits && nft.traits.length > 0 && (
          <div className="nft-traits">
            <h4 className="traits-title">Traits</h4>
            <div className="traits-grid">
              {nft.traits.slice(0, 6).map((trait, index) => (
                <div key={index} className="trait-item">
                  <span className="trait-type">{trait.trait_type}</span>
                  <span className="trait-value">{trait.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="nft-actions">
          <button
            className="buy-now-btn"
            onClick={() => onPurchase && onPurchase(nft)}
            disabled={!nft.current_price?.value || nft.current_price.value === '0'}
          >
            {nft.current_price?.value && nft.current_price.value !== '0' ? 'Buy Now' : 'Not for Sale'}
          </button>
          <button className="add-to-cart-btn">
            Add to Watchlist
          </button>
        </div>
      </div>
    </div>
  );
};

export default NFTCard;