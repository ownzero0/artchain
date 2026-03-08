import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const ArtistProfile = () => {
  const profileRef = useRef(null);

  useEffect(() => {
    // artistProfile page fade-in animation
    if (profileRef.current) {
      gsap.fromTo(profileRef.current,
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
      );
    }
  }, []);

  return (
    <div ref={profileRef} className="artist-profile">
      <h1>Artist Profile</h1>
      <p>Manage your artist profile and artworks</p>
    </div>
  );
};

export default ArtistProfile;