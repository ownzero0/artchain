/* global BigInt */
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Web3 from 'web3';
import { gsap } from 'gsap';

import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Gallery from './components/Gallery';
import Marketplace from './components/Marketplace';
import ArtistProfile from './components/ArtistProfile';
import LandingPage from './components/LandingPage';
import LiquidGradientBackground from './components/LiquidGradientBackground';
import EthereumTracker from './components/EthereumTracker';
import AuthSystem from './components/AuthSystem';
import AdminPanel from './components/AdminPanel';
import { contractAddress, contractABI } from './contracts/contractConfig';
import './App.css';

// convert a hex wei value to ETH string with 4 decimal places.
// uses BigInt to avoid float64 precision loss on balances > 9007 ETH.
const weiHexToEth = (hexWei) => {
  const wei = BigInt(hexWei);
  const whole = wei / BigInt('1000000000000000000');
  // fractional part in units of 0.0001 ETH (14 zeros), capped to 4 decimals
  const frac4 = (wei % BigInt('1000000000000000000')) / BigInt('100000000000000');
  const fracStr = frac4.toString().padStart(4, '0');
  const trimmed = fracStr.replace(/0+$/, '');
  return trimmed ? `${whole}.${trimmed}` : `${whole}`;
};

const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [balance, setBalance] = useState('0');
  const [isKYCVerified, setIsKYCVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [artworks, setArtworks] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalKey, setAuthModalKey] = useState(0);

  // save current path whenever user navigates (so refresh restores it)
  useEffect(() => {
    if (isAuthenticated && location.pathname && location.pathname !== '/') {
      localStorage.setItem('artchain_last_path', location.pathname);
    }
  }, [location.pathname, isAuthenticated]);

  // re-fetch balance whenever web3 and account are both available
  useEffect(() => {
    if (web3 && account) {
      updateAccountInfo(account);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [web3, account]);

  // poll balance every 15 seconds so seller sees incoming ETH without page refresh
  useEffect(() => {
    if (!account) return;
    const interval = setInterval(async () => {
      try {
        const response = await fetch('http://127.0.0.1:8545', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_getBalance', params: [account, 'latest'], id: 1 }),
          signal: AbortSignal.timeout(3000),
        });
        const data = await response.json();
        if (data.result) {
          const balanceEth = parseInt(data.result, 16) / 1e18;
          setBalance(parseFloat(balanceEth.toFixed(4)).toString());
        }
      } catch (_) { /* Hardhat offline – ignore */ }
    }, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  useEffect(() => {
    initWeb3();
    checkExistingConnection();
    checkAuthStatus();
    // load artworks from localStorage on startup
    loadArtworks();

    // set session timestamp when app loads
    const sessionId = Date.now().toString();
    sessionStorage.setItem('artchain_session_id', sessionId);
    localStorage.setItem('artchain_last_session', sessionId);

    // save current path on unload so we can restore it after refresh
    const handleBeforeUnload = () => {
      const path = window.location.pathname;
      if (path && path !== '/') {
        localStorage.setItem('artchain_last_path', path);
      }
    };

    const handleUnload = () => {};

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        // when tab becomes hidden, set a timestamp
        localStorage.setItem('artchain_last_activity', Date.now().toString());
      } else if (document.visibilityState === 'visible') {
        // when tab becomes visible again, check if too much time has passed
        const lastActivity = localStorage.getItem('artchain_last_activity');
        const sessionId = sessionStorage.getItem('artchain_session_id');
        const lastSessionId = localStorage.getItem('artchain_last_session');

        // if no session ID or session IDs don't match, logout
        if (!sessionId || sessionId !== lastSessionId) {
          handleLogout();
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('unload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // listen for MetaMask account changes to enforce wallet exclusivity (non-admin only)
    const handleAccountsChanged = (accounts) => {
      const currentAuth = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
      // skip wallet enforcement for admin users
      if (currentAuth.isAdmin) return;
      if (currentAuth.walletAddress && accounts.length > 0 &&
          currentAuth.walletAddress.toLowerCase() !== accounts[0].toLowerCase()) {
        // clear all auth data directly (don't rely on React state from closure)
        localStorage.removeItem('artchain_auth');
        localStorage.removeItem('artchain_session');
        localStorage.removeItem('artchain_last_session');
        sessionStorage.clear();
        alert(`Wallet changed. Your account is linked to wallet ${currentAuth.walletAddress.slice(0, 6)}...${currentAuth.walletAddress.slice(-4)}. Logging out for security.`);
        // force full page reload to reset all React state
        window.location.href = '/';
      } else if (accounts.length > 0) {
        setAccount(accounts[0]);
      } else {
        // metaMask disconnected
        setAccount('');
      }
    };

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
    }

    // cleanup event listeners on component unmount
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('unload', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  const checkAuthStatus = () => {
    const savedAuth = localStorage.getItem('artchain_auth');
    const sessionId = sessionStorage.getItem('artchain_session_id');
    const lastSessionId = localStorage.getItem('artchain_last_session');

    // check if we have valid auth and session data
    if (savedAuth && sessionId && sessionId === lastSessionId) {
      const authData = JSON.parse(savedAuth);
      setCurrentUser(authData);
      setIsAuthenticated(true);
      setIsKYCVerified(authData.kycVerified || false);
      // restore last visited page after refresh
      const lastPath = localStorage.getItem('artchain_last_path');
      if (lastPath && lastPath !== '/') {
        navigate(lastPath, { replace: true });
      }
    } else {
      // clear invalid session
      localStorage.removeItem('artchain_auth');
      localStorage.removeItem('artchain_session');
      sessionStorage.clear();
      setCurrentUser(null);
      setIsAuthenticated(false);
      setIsKYCVerified(false);
    }
  };

  const handleAuthentication = async (userData) => {
    // skip MetaMask wallet check for admin users - they don't need wallet connectivity
    if (!userData.isAdmin && userData.walletAddress && typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0 &&
            accounts[0].toLowerCase() !== userData.walletAddress.toLowerCase()) {
          const expectedShort = `${userData.walletAddress.slice(0, 6)}...${userData.walletAddress.slice(-4)}`;
          const activeShort = `${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`;
          alert(`Wallet mismatch! Your account is linked to wallet ${expectedShort}, but MetaMask has wallet ${activeShort} active.\n\nPlease switch to the correct wallet in MetaMask and try again.`);
          // clear any saved auth data since login is being rejected
          localStorage.removeItem('artchain_auth');
          localStorage.removeItem('artchain_session');
          return; // Block authentication
        }
      } catch (err) {
        // if we can't check MetaMask, allow login to proceed
        console.warn('Could not verify MetaMask wallet:', err);
      }
    }

    setCurrentUser(userData);
    setIsAuthenticated(true);
    setIsKYCVerified(userData.kycVerified || false);
    setShowAuthModal(false);

    // create new session when user logs in
    const sessionId = Date.now().toString();
    sessionStorage.setItem('artchain_session_id', sessionId);
    localStorage.setItem('artchain_last_session', sessionId);

    // if user has a wallet address, verify Hardhat is running then set account (skip for admin)
    if (userData.walletAddress && !userData.isAdmin) {
      try {
        const rpcUrl = 'http://127.0.0.1:8545';
        const healthCheck = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', method: 'net_version', params: [], id: 1 }),
          signal: AbortSignal.timeout(2000),
        });
        const healthData = await healthCheck.json();
        if (healthData.result) {
          setAccount(userData.walletAddress);
          updateAccountInfo(userData.walletAddress);
        } else {
          console.warn('Hardhat node not responding properly - wallet not connected');
        }
      } catch (hardhatErr) {
        console.warn('Hardhat node not running - wallet not connected. Start it with "npx hardhat node".');
      }
    }

    // reload artworks for the new user (will filter by their account)
    setTimeout(() => loadArtworks(), 100);
  };

  const handleLogout = () => {
    // guard against repeated calls (e.g. from visibility change handler)
    if (!isAuthenticated && !currentUser) return;

    // kill ALL GSAP animations globally to prevent orphaned tweens from accumulating
    gsap.globalTimeline.clear();

    localStorage.removeItem('artchain_auth');
    localStorage.removeItem('artchain_session');
    localStorage.removeItem('artchain_last_session');
    localStorage.removeItem('artchain_last_path');
    sessionStorage.clear();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setIsKYCVerified(false);
    setAccount('');
    setBalance('0');
    setLoading(false);
    // clear artworks on logout (user's artworks will reload on next login)
    setArtworks([]);
    // show auth modal after logout so user can log back in
    setShowAuthModal(true);
    // increment key to force AuthSystem remount with fresh state
    setAuthModalKey(prev => prev + 1);
  };

  const initWeb3 = async () => {
    if (typeof window.ethereum !== 'undefined') {
      const web3Instance = new Web3(window.ethereum);
      setWeb3(web3Instance);
      
      const contractInstance = new web3Instance.eth.Contract(
        contractABI,
        contractAddress
      );
      setContract(contractInstance);
    }
  };

  const checkExistingConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({
          method: 'eth_accounts'
        });

        if (accounts.length > 0) {
          // verify Hardhat is running before setting connected state
          try {
            const rpcUrl = 'http://127.0.0.1:8545';
            const healthCheck = await fetch(rpcUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ jsonrpc: '2.0', method: 'net_version', params: [], id: 1 }),
              signal: AbortSignal.timeout(2000),
            });
            const healthData = await healthCheck.json();
            if (!healthData.result) {
              console.warn('Hardhat node returned invalid response - skipping auto-connect');
              return;
            }
          } catch (hardhatErr) {
            console.warn('Hardhat node not running - skipping auto-connect');
            return;
          }

          setAccount(accounts[0]);
          console.log('Found existing connection:', accounts[0]);
          await updateAccountInfo(accounts[0]);
        }
      } catch (error) {
        console.log('No existing connection found');
      }
    }
  };

  const connectWallet = async () => {
    console.log('[connectWallet] Starting connection attempt...');
    try {
      if (typeof window.ethereum === 'undefined') {
        console.log('[connectWallet] MetaMask not found');
        throw new Error('MetaMask is not installed! Please install MetaMask browser extension.');
      }

      // 1. Verify Hardhat node is running before proceeding
      console.log('[connectWallet] Checking Hardhat node connectivity...');
      try {
        const rpcUrl = 'http://127.0.0.1:8545';
        const healthCheck = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', method: 'net_version', params: [], id: 1 }),
          signal: AbortSignal.timeout(3000),
        });
        const healthData = await healthCheck.json();
        if (!healthData.result) {
          throw new Error('Invalid response from Hardhat node');
        }
        console.log('[connectWallet] Hardhat node is running, network:', healthData.result);
      } catch (hardhatError) {
        console.error('[connectWallet] Hardhat node not reachable:', hardhatError);
        return {
          success: false,
          error: 'Hardhat local blockchain is not running. Please start it with "npx hardhat node" and try again.'
        };
      }

      // 2. Request accounts from MetaMask
      console.log('[connectWallet] Requesting accounts from MetaMask...');
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      console.log('[connectWallet] Received accounts:', accounts);

      // validate we actually got an account
      if (!accounts || accounts.length === 0 || !accounts[0]) {
        console.log('[connectWallet] No valid accounts received');
        throw new Error('No accounts found. Please unlock MetaMask and try again.');
      }

      // check if MetaMask is actually unlocked — eth_requestAccounts can return cached
      // accounts even when MetaMask is locked with a password on a previously-authorized site
      if (window.ethereum._metamask?.isUnlocked) {
        const isUnlocked = await window.ethereum._metamask.isUnlocked();
        if (!isUnlocked) {
          console.log('[connectWallet] MetaMask is locked');
          return {
            success: false,
            error: 'Please log in to MetaMask and approve the connection request.'
          };
        }
      }

      // 3. Verify MetaMask is on the Hardhat network (chain 31337 / 0x7a69)
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== '0x7a69') {
        console.log('[connectWallet] MetaMask on wrong network:', chainId, '- switching to Hardhat');
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x7a69' }],
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                  chainId: '0x7a69',
                  chainName: 'Hardhat Localhost',
                  rpcUrls: ['http://127.0.0.1:8545'],
                  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                }],
              });
            } catch (addError) {
              return { success: false, error: 'Failed to add Hardhat network to MetaMask. Please add it manually.' };
            }
          } else {
            return { success: false, error: 'Please switch MetaMask to the Hardhat Localhost network and try again.' };
          }
        }
      }

      // 4. Enforce wallet-account exclusivity only when user is actively logged in
      const currentAuth = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
      const activeToken = localStorage.getItem('artchain_token');
      const activeSession = sessionStorage.getItem('artchain_session_id');
      const savedSession = localStorage.getItem('artchain_last_session');
      const isActiveSession = activeToken && activeSession && activeSession === savedSession;
      if (isActiveSession && !currentAuth.isAdmin && currentAuth.walletAddress &&
          currentAuth.walletAddress.toLowerCase() !== accounts[0].toLowerCase()) {
        const storedShort = `${currentAuth.walletAddress.slice(0, 6)}...${currentAuth.walletAddress.slice(-4)}`;
        console.log('[connectWallet] Wallet mismatch - expected:', currentAuth.walletAddress, 'got:', accounts[0]);
        return {
          success: false,
          error: `This account is linked to wallet ${storedShort}. Please switch to that wallet in MetaMask.`
        };
      }

      // 5. Verify the wallet has a balance on Hardhat
      try {
        const rpcUrl = 'http://127.0.0.1:8545';
        const balanceResp = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_getBalance', params: [accounts[0], 'latest'], id: 1 }),
        });
        const balanceData = await balanceResp.json();
        const balanceWei = parseInt(balanceData.result, 16);
        if (balanceWei === 0) {
          console.warn('[connectWallet] Wallet has 0 balance on Hardhat');
        }
      } catch (balErr) {
        console.warn('[connectWallet] Could not verify balance:', balErr);
      }

      setAccount(accounts[0]);
      await updateAccountInfo(accounts[0]);

      // save wallet address to backend so artworks are linked to the correct wallet
      try {
        const token = localStorage.getItem('artchain_token');
        const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
        if (token) {
          await fetch(`${API_BASE_URL}/api/users/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify({ walletAddress: accounts[0] }),
          });
          // update local auth cache
          const authData = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
          authData.walletAddress = accounts[0];
          localStorage.setItem('artchain_auth', JSON.stringify(authData));
        }
      } catch (saveErr) {
        console.warn('[connectWallet] Could not save wallet to backend:', saveErr);
      }

      console.log('[connectWallet] Returning success with account:', accounts[0]);
      return { success: true, account: accounts[0] };

    } catch (error) {
      console.error('[connectWallet] Error occurred:', error);

      let errorMessage = 'Failed to connect wallet';

      if (error.code === 4001) {
        errorMessage = 'Please log in to MetaMask and approve the connection request.';
      } else if (error.code === -32002) {
        errorMessage = 'Connection request already pending. Please check MetaMask.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      console.log('[connectWallet] Returning failure:', errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const updateAccountInfo = async (accountAddress) => {
    if (!accountAddress) return;

    // query Hardhat node directly via JSON-RPC (bypasses MetaMask completely)
    try {
      const rpcUrl = 'http://127.0.0.1:8545';
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getBalance',
          params: [accountAddress, 'latest'],
          id: 1
        }),
        signal: AbortSignal.timeout(3000),
      });
      const data = await response.json();
      if (data.result) {
        setBalance(weiHexToEth(data.result));
      } else {
        setBalance('0');
      }
    } catch (balanceError) {
      console.warn('Could not fetch balance (Hardhat may be offline):', balanceError);
      setBalance('0');
    }

    // use state web3 instance, or create a temporary one if state isn't ready yet
    const web3Instance = web3 || (window.ethereum ? new Web3(window.ethereum) : null);
    if (!web3Instance) return;

    // check KYC status
    const contractInstance = contract || new web3Instance.eth.Contract(contractABI, contractAddress);
    if (contractInstance) {
      try {
        const kycStatus = await contractInstance.methods.isUserKYCVerified(accountAddress).call();
        setIsKYCVerified(kycStatus);
        console.log('KYC Status:', kycStatus);
      } catch (contractError) {
        console.warn('Could not check KYC status:', contractError);
      }
    }

    // load artworks
    await loadArtworks();
  };

  const loadArtworks = async () => {
    try {
      setLoading(true);
      let allArtworks = [];

      // get current user info for filtering
      const authData = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
      const currentUserAccount = account || authData?.walletAddress;
      const currentUserId = authData?.id || authData?._id;
      const token = localStorage.getItem('artchain_token') || authData?.token;
      const userIsAdmin = authData?.isAdmin === true || currentUser?.isAdmin === true;

      // iPFS gateway for reconstructing image URLs from ipfsHash
      const IPFS_GATEWAY = 'https://brown-casual-smelt-478.mypinata.cloud/ipfs/';

      // load from backend API (MongoDB + IPFS)
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      try {
        const response = await fetch(`${API_BASE_URL}/api/artworks`, {
          headers: token ? { 'x-auth-token': token } : {},
        });
        if (response.ok) {
          const backendArtworks = await response.json();

          // admin sees ALL artworks; regular users see only their own non-rejected artworks
          const filteredBackendArtworks = userIsAdmin
            ? backendArtworks
            : backendArtworks.filter(artwork => {
                if (artwork.rejected === true) return false;
                const walletAddr = artwork.ownerWalletAddress || artwork.owner?.walletAddress || '';
                const ownerMatch = walletAddr && currentUserAccount &&
                  walletAddr.toLowerCase() === currentUserAccount.toLowerCase();
                const ownerIdMatch = artwork.owner && currentUserId &&
                  (artwork.owner._id || artwork.owner).toString() === currentUserId.toString();
                return ownerMatch || ownerIdMatch;
              });

          const mappedArtworks = filteredBackendArtworks.map(artwork => {
            // use stored imageUrl if it looks like a complete path (has nested path or file extension)
            // otherwise reconstruct from ipfsHash
            let imageUrl = artwork.imageUrl;
            if (artwork.ipfsHash && artwork.imageUrl) {
              // check if imageUrl is just the hash or already has a complete path
              const hasNestedPath = artwork.imageUrl.includes(artwork.ipfsHash + '/');
              const hasFileExtension = /\.(jpg|jpeg|png|gif|webp|bmp)($|\?)/i.test(artwork.imageUrl);
              if (!hasNestedPath && !hasFileExtension) {
                // simple hash URL - use gateway + hash (but this might be a directory)
                imageUrl = `${IPFS_GATEWAY}${artwork.ipfsHash}`;
              }
            } else if (artwork.ipfsHash && !artwork.imageUrl) {
              imageUrl = `${IPFS_GATEWAY}${artwork.ipfsHash}`;
            }

            return {
              id: artwork._id,
              title: artwork.title,
              artist: artwork.artist,
              year: artwork.period || '',
              collection: artwork.collection || 'user-created',
              price: artwork.price || '0',
              description: artwork.description,
              owner: artwork.ownerWalletAddress || artwork.owner?.walletAddress || '',
              creatorId: artwork.owner?._id || artwork.owner,
              creatorEmail: artwork.owner?.email || null,
              ownerName: artwork.owner?.fullName || null,
              imageUrl: imageUrl,
              ipfsHash: artwork.ipfsHash,
              timestamp: new Date(artwork.timestamp || artwork.createdAt).getTime(),
              aiVerified: artwork.aiVerified || false,
              approvalStatus: artwork.approved ? 'approved' : (artwork.rejected ? 'rejected' : 'pending'),
              averageRating: artwork.averageRating || 0,
              totalRatings: artwork.totalRatings || 0,
              isForSale: artwork.isForSale || false,
              creatorWalletAddress: artwork.creatorWalletAddress || '',
              fromBackend: true,
            };
          });
          allArtworks = [...mappedArtworks];
        }
      } catch (apiError) {
        console.warn('Could not load artworks from backend API:', apiError);
      }

      // also load from localStorage for any artworks not yet synced (non-admin only)
      if (!userIsAdmin) {
        const localArtworks = JSON.parse(localStorage.getItem('artchain_artworks') || '[]');
        const cleanedArtworks = localArtworks.filter(artwork => {
          if (artwork.creatorId) return true;
          if (artwork.owner && currentUserAccount &&
              artwork.owner.toLowerCase() === currentUserAccount.toLowerCase()) return true;
          return false;
        });

        if (cleanedArtworks.length !== localArtworks.length) {
          localStorage.setItem('artchain_artworks', JSON.stringify(cleanedArtworks));
        }

        const userLocalArtworks = cleanedArtworks.filter(artwork => {
          const ownerMatch = artwork.owner && currentUserAccount &&
            artwork.owner.toLowerCase() === currentUserAccount.toLowerCase();
          const creatorMatch = artwork.creatorId && currentUserId &&
            artwork.creatorId === currentUserId;
          const creatorIdMatch = artwork.creatorId && currentUserId &&
            artwork.creatorId.toString() === currentUserId.toString();
          return ownerMatch || creatorMatch || creatorIdMatch;
        });

        // merge local artworks that aren't already loaded from backend
        for (const localArt of userLocalArtworks) {
          const exists = allArtworks.find(a =>
            a.id === localArt.id ||
            (a.title === localArt.title && a.artist === localArt.artist)
          );
          if (!exists) {
            allArtworks.push(localArt);
          }
        }

        // load from contract if available
        if (contract && currentUserAccount) {
          try {
            const count = await contract.methods.artworkCount().call();

            for (let i = 1; i <= count; i++) {
              try {
                const artwork = await contract.methods.getArtwork(i).call();
                if (artwork.owner && artwork.owner.toLowerCase() === currentUserAccount.toLowerCase()) {
                  const exists = allArtworks.find(a => a.id === artwork.id ||
                    (a.title === artwork.title && a.artist === artwork.artist));
                  if (!exists) {
                    allArtworks.push(artwork);
                  }
                }
              } catch (error) {
                console.error(`Error loading artwork ${i}:`, error);
              }
            }
          } catch (contractError) {
            console.warn('Could not load artworks from contract:', contractError);
          }
        }
      }

      setArtworks(allArtworks);
    } catch (error) {
      console.error('Error loading artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  // dashboard navigation functions
  const handleShowGallery = () => {
    navigate('/gallery');
  };

  const handleAddPainting = () => {
    navigate('/marketplace'); // or wherever you want to direct users to add paintings
  };

  const appState = {
    web3,
    contract,
    account,
    balance,
    isKYCVerified,
    loading,
    artworks,
    paintingsCount: artworks.length,
    connectWallet,
    loadArtworks,
    updateAccountInfo,
    setIsKYCVerified,
    setLoading,
    currentUser,
    isAuthenticated,
    handleLogout,
    onShowGallery: handleShowGallery,
    onAddPainting: handleAddPainting
  };

  // show landing page with login option if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="app">
        <LiquidGradientBackground />
        <div style={showAuthModal ? { pointerEvents: 'none' } : undefined}>
          <LandingPage
            connectWallet={connectWallet}
            loading={loading}
            account={account}
            onShowAuth={() => setShowAuthModal(true)}
          />
        </div>
        {showAuthModal && (
          <AuthSystem
            key={authModalKey}
            onAuthenticated={handleAuthentication}
            connectWallet={connectWallet}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="app">
      {(account || currentUser?.isAdmin) && <LiquidGradientBackground />}
      {(account || currentUser?.isAdmin) ? (
        <>
          <Header {...appState} />
          {!currentUser?.isAdmin && <EthereumTracker />}
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard {...appState} />} />
            <Route path="/gallery" element={<Gallery {...appState} />} />
            <Route path="/marketplace" element={<Marketplace {...appState} />} />
            <Route path="/artist/:address" element={<ArtistProfile {...appState} />} />
            <Route path="/admin" element={<AdminPanel {...appState} />} />
          </Routes>
        </>
      ) : (
        <LandingPage connectWallet={connectWallet} loading={loading} account={account} />
      )}
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;