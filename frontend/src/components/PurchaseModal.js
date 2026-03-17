/* global BigInt */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './PurchaseModal.css';

const PurchaseModal = ({ artwork, web3, contract, account, onClose, onPurchaseComplete }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // 1: confirm, 2: processing, 3: success
  const [transactionHash, setTransactionHash] = useState('');
  const [balance, setBalance] = useState('0');

  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    loadBalance();
  }, [account, web3]);

  const loadBalance = async () => {
    if (!account) return;
    try {
      const response = await fetch('http://127.0.0.1:8545', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getBalance',
          params: [account, 'latest'],
          id: 1
        })
      });
      const data = await response.json();
      if (data.result) {
        const wei = BigInt(data.result);
        const whole = wei / BigInt('1000000000000000000');
        const frac4 = (wei % BigInt('1000000000000000000')) / BigInt('100000000000000');
        const fracStr = frac4.toString().padStart(4, '0').replace(/0+$/, '');
        setBalance(fracStr ? `${whole}.${fracStr}` : `${whole}`);
      }
    } catch (err) {
      console.error('Error loading balance:', err);
    }
  };

  const handlePurchase = async () => {
    if (!web3 || !account) {
      setError('Please connect your wallet first');
      return;
    }

    const priceInEth = parseFloat(artwork.price || artwork.current_price?.value || 0);
    if (priceInEth <= 0) {
      setError('Invalid artwork price');
      return;
    }

    const balanceNum = parseFloat(balance);
    if (balanceNum < priceInEth) {
      setError(`Insufficient balance. You have ${balance} ETH but need ${priceInEth} ETH`);
      return;
    }

    setLoading(true);
    setError('');
    setStep(2);

    try {
      // ensure MetaMask is connected and get the active account
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const activeAccount = accounts[0];

      // ensure MetaMask is on the Hardhat Localhost network (chain ID 31337 = 0x7A69)
      const currentChainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (currentChainId !== '0x7a69') {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x7a69' }],
          });
        } catch (switchError) {
          // chain not added yet — add it
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: '0x7a69',
                chainName: 'Hardhat Localhost',
                rpcUrls: ['http://127.0.0.1:8545'],
                nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
              }],
            });
          } else {
            throw new Error('Please switch MetaMask to the Hardhat Localhost network');
          }
        }
      }

      const sellerWallet = artwork.owner || artwork.ownerWalletAddress;

      if (!sellerWallet) {
        throw new Error('Seller wallet address not found');
      }

      if (sellerWallet.toLowerCase() === activeAccount.toLowerCase()) {
        throw new Error('You cannot buy your own artwork');
      }

      // convert price to wei hex, bypassing web3.js entirely
      const priceInWei = Math.round(priceInEth * 1e18);
      const valueHex = '0x' + priceInWei.toString(16);

      // send transaction directly via MetaMask RPC (bypasses web3.js pre-validation)
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: activeAccount,
          to: sellerWallet,
          value: valueHex,
        }]
      });

      setTransactionHash(txHash);

      // record purchase in backend and transfer ownership
      const token = localStorage.getItem('artchain_token');
      if (token && artwork.id) {
        const backendRes = await fetch(`${API_BASE_URL}/api/artworks/${artwork.id}/purchase`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-auth-token': token,
          },
          body: JSON.stringify({
            transactionHash: txHash,
            buyerWallet: activeAccount,
            price: priceInEth,
          }),
        });
        if (!backendRes.ok) {
          const errData = await backendRes.json().catch(() => ({}));
          throw new Error(errData.msg || 'Ownership transfer failed on server');
        }
      } else if (!token) {
        throw new Error('You must be logged in to complete a purchase');
      }

      setStep(3);
      if (onPurchaseComplete) {
        onPurchaseComplete(artwork, txHash);
      }
    } catch (err) {
      console.error('Purchase error:', err);
      setStep(1);
      if (err.code === 4001) {
        setError('Transaction rejected by user');
      } else if (err.message.includes('insufficient funds')) {
        setError('Insufficient funds for this transaction');
      } else {
        setError(err.message || 'Purchase failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const priceInEth = parseFloat(artwork.price || artwork.current_price?.value || 0);
  const sellerWallet = artwork.owner || artwork.ownerWalletAddress || '';
  const sellerShort = sellerWallet ? `${sellerWallet.slice(0, 6)}...${sellerWallet.slice(-4)}` : 'Unknown';

  return (
    <div className="purchase-modal-overlay" onClick={onClose}>
      <div className="purchase-modal" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>&times;</button>

        {step === 1 && (
          <>
            <h2>Confirm Purchase</h2>

            <div className="artwork-preview">
              <img
                src={artwork.imageUrl || artwork.image_url}
                alt={artwork.title || artwork.name}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/200x200/4834d4/ffffff?text=NFT';
                }}
              />
              <div className="artwork-info">
                <h3>{artwork.title || artwork.name}</h3>
                <p className="artist">by {artwork.artist || artwork.creator?.name || 'Unknown'}</p>
              </div>
            </div>

            <div className="purchase-details">
              <div className="detail-row">
                <span className="label">Price:</span>
                <span className="value price">{priceInEth.toFixed(4)} ETH</span>
              </div>
              <div className="detail-row">
                <span className="label">Seller:</span>
                <span className="value">{sellerShort}</span>
              </div>
              <div className="detail-row">
                <span className="label">Your Balance:</span>
                <span className="value">{balance} ETH</span>
              </div>
              <div className="detail-row">
                <span className="label">Gas Fee:</span>
                <span className="value">~0.0005 ETH</span>
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="purchase-actions">
              <button className="cancel-btn" onClick={onClose}>Cancel</button>
              <button
                className="confirm-btn"
                onClick={handlePurchase}
                disabled={loading || parseFloat(balance) < priceInEth}
              >
                {loading ? 'Processing...' : `Buy for ${priceInEth.toFixed(4)} ETH`}
              </button>
            </div>

            <p className="disclaimer">
              By clicking "Buy", you agree to transfer {priceInEth} ETH to the seller.
              This transaction is irreversible.
            </p>
          </>
        )}

        {step === 2 && (
          <div className="processing-state">
            <div className="spinner"></div>
            <h2>Processing Transaction</h2>
            <p>Please confirm the transaction in MetaMask...</p>
            <p className="sub-text">Do not close this window</p>
          </div>
        )}

        {step === 3 && (
          <div className="success-state">
            {/* Animated particles */}
            <div className="success-particles">
              {[...Array(12)].map((_, i) => (
                <div key={i} className={`particle particle-${i}`} />
              ))}
            </div>

            {/* Animated checkmark ring */}
            <div className="success-ring">
              <svg className="success-svg" viewBox="0 0 100 100">
                <circle className="success-circle" cx="50" cy="50" r="45" />
                <polyline className="success-check" points="30,52 45,65 70,38" />
              </svg>
            </div>

            <h2>Purchase Complete!</h2>
            <p className="success-subtitle">
              You are now the proud owner of
            </p>

            {/* Artwork preview card */}
            <div className="success-artwork-card">
              <div className="success-artwork-glow" />
              <img
                src={artwork.imageUrl || artwork.image_url}
                alt={artwork.title || artwork.name}
                className="success-artwork-img"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <div className="success-artwork-info">
                <span className="success-artwork-title">{artwork.title || artwork.name}</span>
                <span className="success-artwork-artist">by {artwork.artist || artwork.creator?.name || 'Unknown'}</span>
              </div>
            </div>

            <div className="success-details">
              <div className="success-detail-row">
                <span className="success-detail-label">Amount Paid</span>
                <span className="success-detail-value success-price">{priceInEth.toFixed(4)} ETH</span>
              </div>

              {transactionHash && (
                <div className="success-detail-row">
                  <span className="success-detail-label">Transaction</span>
                  <a
                    href={`https://etherscan.io/tx/${transactionHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="success-tx-link"
                  >
                    {transactionHash.slice(0, 8)}...{transactionHash.slice(-6)}
                  </a>
                </div>
              )}

              <div className="success-detail-row">
                <span className="success-detail-label">Status</span>
                <span className="success-status-badge">
                  <span className="status-dot" />
                  Confirmed
                </span>
              </div>
            </div>

            <button className="done-btn" onClick={() => { onClose(); navigate('/gallery'); }}>
              <span className="done-btn-text">View in Gallery</span>
              <span className="done-btn-arrow">&rarr;</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PurchaseModal;
