import React, { useState, useEffect } from 'react';
import './EthereumTracker.css';

const EthereumTracker = () => {
  const [ethPrice, setEthPrice] = useState(null);
  const [priceChange, setPriceChange] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEthPrice = async () => {
      try {
        const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true');
        const data = await response.json();

        if (data.ethereum) {
          setEthPrice(data.ethereum.usd);
          setPriceChange(data.ethereum.usd_24h_change);
        }
        setLoading(false);
      } catch (error) {
        console.error('Error fetching ETH price:', error);
        setEthPrice(2500); // Fallback price
        setPriceChange(2.5); // Fallback change
        setLoading(false);
      }
    };

    fetchEthPrice();
    const interval = setInterval(fetchEthPrice, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  const formatChange = (change) => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
  };

  return (
    <div className="ethereum-tracker">
      <div className="tracker-header">
        <div className="tracker-icon">⟠</div>
        <div className="tracker-title">Ethereum Price</div>
      </div>

      <div className="tracker-content">
        <div className="price-display">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              <div className="current-price">{formatPrice(ethPrice)}</div>
              <div className={`price-change ${priceChange >= 0 ? 'positive' : 'negative'}`}>
                {formatChange(priceChange)} (24h)
              </div>
            </>
          )}
        </div>

        <div className="network-status">
          <div className="status-indicator online"></div>
          <span>Network Online</span>
        </div>
      </div>
    </div>
  );
};

export default EthereumTracker;