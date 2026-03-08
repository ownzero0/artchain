import React, { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import './LandingPage.css';
// import paintings for landing page
import painting1 from '../paintings/IMG_0934.JPG';
import painting2 from '../paintings/IMG_0935.JPG';
import painting3 from '../paintings/IMG_0936.JPG';
import painting4 from '../paintings/IMG_0937.JPG';
import painting5 from '../paintings/IMG_0938.JPG';
import painting6 from '../paintings/IMG_0939.JPG';
import painting7 from '../paintings/IMG_0940.JPG';
import painting8 from '../paintings/IMG_0941.JPG';
import painting9 from '../paintings/IMG_0942.JPG';
import painting10 from '../paintings/IMG_0943.JPG';
import painting11 from '../paintings/IMG_1051.JPG';
import painting12 from '../paintings/mazensmelancholy-30-09-2025-0003.jpg';
import painting13 from '../paintings/IMG_1088.PNG';
import painting14 from '../paintings/IMG_1116.PNG';

gsap.registerPlugin(Draggable);

const LandingPage = ({ connectWallet, loading, account, onShowAuth }) => {
  const [walletConnected, setWalletConnected] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const landingRef = useRef(null);
  const isMountedRef = useRef(true);
  const checkmarkTlRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (checkmarkTlRef.current) {
        checkmarkTlRef.current.kill();
        checkmarkTlRef.current = null;
      }
    };
  }, []);

  // sync walletConnected with the account prop (handles auto-connect on reload)
  useEffect(() => {
    if (account) setWalletConnected(true);
  }, [account]);

  useEffect(() => {
    // track all GSAP tweens/timelines for cleanup
    const tweens = [];

    // landing page fade-in animation
    if (landingRef.current) {
      tweens.push(gsap.fromTo(landingRef.current,
        {
          opacity: 0,
          y: 30,
          scale: 0.95
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.2,
          ease: "power2.out"
        }
      ));
    }

    // landing page animations
    const tl = gsap.timeline({ delay: 0.3 });
    tweens.push(tl);

    tl.fromTo('.painting-float',
      {
        scale: 0,
        opacity: 0,
        rotation: -15
      },
      {
        scale: 1,
        opacity: 1,
        rotation: 0,
        duration: 1.2,
        stagger: 0.2,
        ease: "back.out(1.7)"
      }
    )
    .fromTo('.hero-text span',
      {
        y: 100,
        opacity: 0,
        rotationX: -90
      },
      {
        y: 0,
        opacity: 1,
        rotationX: 0,
        duration: 1,
        stagger: 0.05,
        ease: "power3.out"
      },
      "-=0.8"
    )
    .fromTo('.hero-subtitle span',
      {
        y: 50,
        opacity: 0
      },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.02,
        ease: "power2.out"
      },
      "-=0.5"
    )
    .fromTo('.tagline',
      {
        y: 30,
        opacity: 0
      },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: "power2.out"
      },
      "-=0.3"
    )
    .fromTo('.cta-button',
      {
        scale: 0,
        opacity: 0,
        y: 30
      },
      {
        scale: 1,
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: "back.out(1.5)"
      },
      "-=0.1"
    );

    // float configs: x (left/right), y (up/down), rotation, duration for each painting
    const floatConfigs = [
      { x:  15, y: -20, rotation:   5, duration: 6.0 },
      { x: -12, y:  15, rotation:  -3, duration: 8.0 },
      { x:  18, y: -15, rotation:   4, duration: 7.0 },
      { x: -10, y:  18, rotation:  -6, duration: 9.0 },
      { x:  14, y: -12, rotation:   8, duration: 5.0 },
      { x: -16, y:  25, rotation:  -4, duration: 10.0 },
      { x:  12, y:  -8, rotation:  12, duration: 6.5 },
      { x:  -8, y:  22, rotation: -10, duration: 8.5 },
      { x:  16, y: -18, rotation:   7, duration: 7.5 },
      { x: -11, y:  14, rotation:  -5, duration: 9.5 },
      { x:  13, y: -22, rotation:   9, duration: 6.0 },
      { x: -14, y:  16, rotation:  -8, duration: 8.0 },
      { x:  17, y: -20, rotation:   6, duration: 7.0 },
      { x:  -9, y:  12, rotation: -11, duration: 9.0 },
    ];

    // create one tween per painting element so we can pause/resume on drag
    const paintingEls = document.querySelectorAll('.painting-float');
    const floatTweens = [];
    paintingEls.forEach((el, i) => {
      const cfg = floatConfigs[i] || floatConfigs[0];
      const t = gsap.to(el, {
        x: cfg.x, y: cfg.y, rotation: cfg.rotation,
        duration: cfg.duration,
        repeat: -1, yoyo: true, ease: "sine.inOut"
      });
      floatTweens.push(t);
      tweens.push(t);
    });

    // make all paintings draggable — pause float while dragging, resume on release
    const draggables = Draggable.create('.painting-float', {
      type: 'x,y',
      zIndexBoost: false,
      onPress() {
        const idx = Array.from(paintingEls).indexOf(this.target);
        if (floatTweens[idx]) floatTweens[idx].pause();
        gsap.to(this.target, { scale: 1.06, duration: 0.15, zIndex: 50 });
      },
      onRelease() {
        const idx = Array.from(paintingEls).indexOf(this.target);
        if (floatTweens[idx]) floatTweens[idx].resume();
        gsap.to(this.target, { scale: 1, duration: 0.2, zIndex: 1 });
      },
    });

    // cleanup: kill tweens and draggable instances on unmount
    return () => {
      tweens.forEach(t => t.kill());
      draggables.forEach(d => d.kill());
    };
  }, []);

  // custom wallet connection handler with checkmark animation
  const handleConnectWallet = async () => {
    try {
      console.log('Starting wallet connection...');
      const result = await connectWallet();
      console.log('Connection result:', result);

      // check if connection was successful
      if (result && result.success === true) {
        console.log('Connection successful');

        // guard: only animate if still mounted
        if (!isMountedRef.current) return;

        // metaMask connected — play tick animation
        setWalletConnected(true);

        const tl = gsap.timeline();
        checkmarkTlRef.current = tl;

        tl.to('.wallet-button-content', {
          opacity: 0,
          scale: 0.8,
          duration: 0.3,
          ease: "power2.out"
        })
        .set('.checkmark-container', { display: 'flex' })
        .fromTo('.checkmark-circle', {
          scale: 0,
          rotation: -90
        }, {
          scale: 1,
          rotation: 0,
          duration: 0.5,
          ease: "back.out(1.7)"
        })
        .fromTo('.checkmark-path', {
          strokeDasharray: "0 100",
        }, {
          strokeDasharray: "100 100",
          duration: 0.6,
          ease: "power2.out"
        }, "-=0.2")
        .to('.checkmark-circle', {
          scale: 1.1,
          duration: 0.2,
          yoyo: true,
          repeat: 1,
          ease: "power2.inOut"
        })
        .to('.checkmark-container', {
          delay: 1.5,
          scale: 0,
          opacity: 0,
          duration: 0.3,
        })
        .set('.checkmark-container', { display: 'none' })
        .to('.wallet-button-content', {
          opacity: 1,
          scale: 1,
          duration: 0.3,
          onComplete: () => {
            if (!isMountedRef.current) return;
            // if not logged into ArtChain, prompt login after tick
            const authData = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
            if (!authData.id && !authData._id && onShowAuth) onShowAuth();
          }
        });
      } else {
        // connection failed - show error dialog
        console.log('Connection failed, showing error dialog');
        setWalletConnected(false);
        const errorMsg = result?.error || 'Failed to connect wallet. Please try again.';
        console.log('Error message:', errorMsg);
        setErrorMessage(errorMsg);
        setShowErrorModal(true);
      }

    } catch (error) {
      console.error('Wallet connection exception:', error);
      setWalletConnected(false);
      const errorMsg = error.message || 'An unexpected error occurred. Please try again.';
      console.log('Exception message:', errorMsg);
      setErrorMessage(errorMsg);
      setShowErrorModal(true);
    }
  };

  const closeErrorModal = () => {
    setShowErrorModal(false);
    setErrorMessage('');
  };

  // split text for animation
  const splitText = (text) => {
    return text.split('').map((char, index) => (
      <span key={index} style={{ display: 'inline-block' }}>
        {char === ' ' ? '\u00A0' : char}
      </span>
    ));
  };

  return (
    <div ref={landingRef} className="landing-page">
      <div className="hero-container">
        <div className="hero-content">
          {/* Floating Paintings */}
          <div className="paintings-container">
            <div className="painting-float painting-1">
              <img src={painting1} alt="Artwork 1" />
            </div>
            <div className="painting-float painting-2">
              <img src={painting2} alt="Artwork 2" />
            </div>
            <div className="painting-float painting-3">
              <img src={painting3} alt="Artwork 3" />
            </div>
            <div className="painting-float painting-4">
              <img src={painting4} alt="Artwork 4" />
            </div>
            <div className="painting-float painting-5">
              <img src={painting5} alt="Artwork 5" />
            </div>
            <div className="painting-float painting-6">
              <img src={painting6} alt="Artwork 6" />
            </div>
            <div className="painting-float painting-7">
              <img src={painting7} alt="Artwork 7" />
            </div>
            <div className="painting-float painting-8">
              <img src={painting8} alt="Artwork 8" />
            </div>
            <div className="painting-float painting-9">
              <img src={painting9} alt="Artwork 9" />
            </div>
            <div className="painting-float painting-10">
              <img src={painting10} alt="Artwork 10" />
            </div>
            <div className="painting-float painting-11">
              <img src={painting11} alt="Artwork 11" />
            </div>
            <div className="painting-float painting-12">
              <img src={painting12} alt="Artwork 12" />
            </div>
            <div className="painting-float painting-13">
              <img src={painting13} alt="Artwork 13" />
            </div>
            <div className="painting-float painting-14">
              <img src={painting14} alt="Artwork 14" />
            </div>
          </div>

          {/* Main Text */}
          <h1 className="hero-text">
            {splitText('ArtChain')}
          </h1>
          
          <h2 className="hero-subtitle">
            {splitText('ArtChain')}
          </h2>
          
          {/* Tagline */}
          <div className="tagline-container">
            <p className="tagline">
              Protecting and Authenticating Artworks with Blockchain Technology
            </p>
          </div>
          
          {/* CTA Buttons */}
          <div className="cta-buttons">
            <button className="cta-button primary fade-in-button delay-1" onClick={handleConnectWallet} disabled={loading}>
              <div className="wallet-button-content">
                <span>{loading ? 'Connecting...' : 'Connect Wallet'}</span>
                <svg className="arrow-icon" width="20" height="20" viewBox="0 0 20 20">
                  <path d="M5 10 L15 10 M11 6 L15 10 L11 14" stroke="currentColor" strokeWidth="2" fill="none"/>
                </svg>
              </div>
              <div className="checkmark-container" style={{ display: 'none' }}>
                <svg className="checkmark-circle" width="40" height="40" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="18" fill="none" stroke="#4ade80" strokeWidth="3"/>
                  <path className="checkmark-path" d="M12 20 L18 26 L28 14" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </button>

          </div>
        </div>

        {/* Side decoration */}
        <div className="side-decoration">
          <span>Art on the blockchain</span>
        </div>
      </div>

      {/* Error Modal */}
      {showErrorModal && (
        <div className="error-modal-overlay" onClick={closeErrorModal}>
          <div className="error-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="error-modal-header">
              <div className="error-icon-container">
                <svg className="error-icon" width="60" height="60" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="28" fill="none" stroke="#ef4444" strokeWidth="3"/>
                  <path d="M20 20 L40 40 M40 20 L20 40" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"/>
                </svg>
              </div>
              <h2 className="error-modal-title">Connection Failed</h2>
            </div>
            <div className="error-modal-body">
              <p className="error-modal-message">{errorMessage}</p>
              <div className="error-modal-suggestions">
                <h3>Troubleshooting Tips:</h3>
                <ul>
                  <li>Make sure MetaMask is installed and unlocked</li>
                  <li>Check that you approved the connection request</li>
                  <li>Try refreshing the page and connecting again</li>
                  <li>Ensure you're on the correct network</li>
                </ul>
              </div>
            </div>
            <div className="error-modal-footer">
              <button className="error-modal-close-btn" onClick={closeErrorModal}>
                Close
              </button>
              <button className="error-modal-retry-btn" onClick={handleConnectWallet}>
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;