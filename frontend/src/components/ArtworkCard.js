import React, { useRef } from 'react';
import { gsap } from 'gsap';
import './ArtworkCard.css';

const ArtworkCard = ({ artwork, onClick, showActions = true, onListForSale, onRemoveFromSale, hideCollection = false, onSell }) => {
  const sellBtnRef = useRef(null);
  // generate a reliable inline SVG placeholder (never fails - no external service)
  const getPlaceholder = (name) => {
    const colors = ['4834d4', '6c5ce7', 'a29bfe', '74b9ff', '0984e3', '00cec9', '00b894', '55efc4'];
    const colorIndex = Math.abs((name || 'A').charCodeAt(0) % colors.length);
    const label = (name || 'Artwork').substring(0, 20).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="%23${colors[colorIndex]}"/><text x="200" y="185" text-anchor="middle" fill="white" font-size="22" font-family="Arial,sans-serif">${label}</text><text x="200" y="220" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-size="13" font-family="Arial,sans-serif">Image unavailable</text></svg>`;
    return `data:image/svg+xml,${svg}`;
  };

  const formatPrice = (price, currency = 'ETH') => {
    if (!price || price === null || price === undefined) return 'Price unavailable';
    const numPrice = parseFloat(price);
    if (isNaN(numPrice)) return 'Price unavailable';
    if (numPrice === 0) return 'Not for sale';
    return `${numPrice.toFixed(3)} ${currency}`;
  };

  // handle different data structures from APIs vs local data
  const getArtworkData = () => {
    // extract price - handle both API response format and direct price format
    let extractedPrice = null;
    if (artwork.current_price && artwork.current_price.value) {
      extractedPrice = artwork.current_price.value;
    } else if (artwork.price) {
      extractedPrice = artwork.price;
    }

    const title = artwork.name || artwork.title || 'Untitled';

    // get a working image URL - prioritize different sources
    let imageUrl = artwork.image_url || artwork.imageUrl;

    // if no image URL or it's a broken seadn.io URL, use placeholder
    if (!imageUrl || (imageUrl.includes('seadn.io') && imageUrl.includes('gae/'))) {
      imageUrl = getPlaceholder(title);
    }

    return {
      title,
      artist: artwork.creator?.name || artwork.artist || 'Unknown Creator',
      imageUrl: imageUrl,
      price: extractedPrice,
      currency: artwork.current_price?.currency || 'ETH',
      collection: artwork.collection || artwork.period,
      verified: artwork.verified || artwork.verisart_certified || artwork.aiVerified,
      isForSale: artwork.isForSale !== false, // Default to true for marketplace items
      rarity_rank: artwork.rarity_rank,
      volume: artwork.volume,
      owners: artwork.owners
    };
  };

  const artworkData = getArtworkData();

  return (
    <div className="artwork-card" onClick={onClick}>
      <div className="card-image">
        <img
          src={artworkData.imageUrl}
          alt={artworkData.title}
          loading="lazy"
          onError={(e) => {
            // use inline SVG placeholder - never fails since it's a data URI
            if (!e.target.src.startsWith('data:')) {
              e.target.src = getPlaceholder(artworkData.title);
            }
          }}
        />
      </div>
      
      <div className="card-content">
        <h3 className="artwork-title">{artworkData.title}</h3>
        <p className="artwork-artist">by {artworkData.artist}</p>
        {!hideCollection && artworkData.collection && (
          <p className="artwork-collection">
            {artworkData.collection === 'user-created' ? 'USER-CREATED' : artworkData.collection}
          </p>
        )}
        
        {(artworkData.price && parseFloat(artworkData.price) > 0) && (
          <div className="price-display">
            <span className="price-label">Price:</span>
            <span className="price-value">{formatPrice(artworkData.price, artworkData.currency)}</span>
          </div>
        )}

        {onSell && (
          <button
            ref={sellBtnRef}
            className="sell-artwork-btn fade-in-button delay-1"
            onClick={(e) => {
              e.stopPropagation();
              gsap.to(sellBtnRef.current, {
                scale: 0.93,
                duration: 0.1,
                yoyo: true,
                repeat: 1,
                ease: 'power2.inOut',
                onComplete: () => onSell(artwork),
              });
            }}
            onMouseEnter={() => gsap.to(sellBtnRef.current, { scale: 1.04, duration: 0.2, ease: 'power2.out' })}
            onMouseLeave={() => gsap.to(sellBtnRef.current, { scale: 1, duration: 0.2, ease: 'power2.out' })}
          >
            <span className="sell-btn-icon">💰</span>
            Sell
          </button>
        )}
      </div>
      
      {showActions && (
        <div className="card-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className="action-btn primary fade-in-button delay-1"
            onClick={() => {
              if (artwork.permalink) {
                window.open(artwork.permalink, '_blank');
              } else if (artwork.collection === 'verisart-certified' && artwork.certificate_id) {
                window.open(`https://verisart.com/works/${artwork.certificate_id}`, '_blank');
              } else {
                // fallback to OpenSea search if no direct link
                const searchQuery = encodeURIComponent(artworkData.title || artwork.name || '');
                window.open(`https://opensea.io/assets?search[query]=${searchQuery}`, '_blank');
              }
            }}
          >
            🔍 Check NFT
          </button>
          {artwork.verisart_certified && artwork.certificate_id && (
            <button
              className="action-btn secondary fade-in-button delay-2"
              onClick={() => window.open(`https://verisart.com/works/${artwork.certificate_id}`, '_blank')}
            >
              📜 Certificate
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ArtworkCard;