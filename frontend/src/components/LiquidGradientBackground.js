import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './LiquidGradientBackground.css';

const LiquidGradientBackground = ({ className = '' }) => {
  const containerRef = useRef(null);
  const gradient1Ref = useRef(null);
  const gradient2Ref = useRef(null);
  const gradient3Ref = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const gradient1 = gradient1Ref.current;
    const gradient2 = gradient2Ref.current;
    const gradient3 = gradient3Ref.current;

    if (!container || !gradient1 || !gradient2 || !gradient3) return;

    // set initial positions
    gsap.set([gradient1, gradient2, gradient3], {
      scale: 1.2,
      transformOrigin: 'center center'
    });

    // create fluid animation timeline
    const tl = gsap.timeline({ repeat: -1 });

    // first gradient - large circular movement
    tl.to(gradient1, {
      duration: 20,
      rotation: 360,
      x: '20vw',
      y: '15vh',
      scale: 1.5,
      ease: 'none'
    }, 0)
    .to(gradient1, {
      duration: 15,
      x: '-10vw',
      y: '-20vh',
      scale: 0.8,
      ease: 'power1.inOut'
    }, 20)
    .to(gradient1, {
      duration: 12,
      x: '0vw',
      y: '0vh',
      scale: 1.2,
      ease: 'power1.inOut'
    }, 35);

    // second gradient - alternative animation without motionPath
    tl.to(gradient2, {
      duration: 25,
      x: '50vw',
      y: '30vh',
      rotation: 360,
      scale: 1.8,
      ease: 'none'
    }, 0)
    .to(gradient2, {
      duration: 18,
      x: '-15vw',
      y: '25vh',
      scale: 0.9,
      ease: 'power2.inOut'
    }, 25)
    .to(gradient2, {
      duration: 10,
      x: '0vw',
      y: '0vh',
      scale: 1.2,
      ease: 'power2.inOut'
    }, 43);

    // third gradient - wave-like movement
    tl.to(gradient3, {
      duration: 18,
      x: '-25vw',
      y: '30vh',
      rotation: 180,
      scale: 1.3,
      ease: 'sine.inOut'
    }, 0)
    .to(gradient3, {
      duration: 20,
      x: '30vw',
      y: '-15vh',
      rotation: 360,
      scale: 1.6,
      ease: 'sine.inOut'
    }, 18)
    .to(gradient3, {
      duration: 15,
      x: '0vw',
      y: '0vh',
      rotation: 540,
      scale: 1.2,
      ease: 'sine.inOut'
    }, 38);

    // add pulsing effect
    gsap.to([gradient1, gradient2, gradient3], {
      duration: 4,
      scale: '+=0.1',
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      stagger: 1.3
    });

    // color shifting animation
    gsap.to(gradient1, {
      duration: 8,
      filter: 'hue-rotate(30deg)',
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });

    gsap.to(gradient2, {
      duration: 10,
      filter: 'hue-rotate(-20deg)',
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });

    gsap.to(gradient3, {
      duration: 12,
      filter: 'hue-rotate(40deg)',
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });

    // cleanup function
    return () => {
      tl.kill();
      gsap.killTweensOf([gradient1, gradient2, gradient3]);
    };
  }, []);

  return (
    <div ref={containerRef} className={`liquid-gradient-bg ${className}`}>
      <div
        ref={gradient1Ref}
        className="gradient-blob gradient-blob-1"
      />
      <div
        ref={gradient2Ref}
        className="gradient-blob gradient-blob-2"
      />
      <div
        ref={gradient3Ref}
        className="gradient-blob gradient-blob-3"
      />

      {/* Additional smaller blobs for more complexity */}
      <div className="gradient-blob gradient-blob-4" />
      <div className="gradient-blob gradient-blob-5" />
      <div className="gradient-blob gradient-blob-6" />
    </div>
  );
};

export default LiquidGradientBackground;