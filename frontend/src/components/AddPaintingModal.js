import React, { useState } from 'react';
import { aiService } from '../services/aiServices';
import authService from '../services/authService';
import './AddPaintingModal.css';

const AddPaintingModal = ({
  contract,
  account,
  isKYCVerified,
  onClose,
  onSuccess,
  loading,
  setLoading,
  currentUser
}) => {
  const [formData, setFormData] = useState({
    title: '',
    year: '',
    price: '',
    description: '',
    imageFile: null,
    imageUrl: ''
  });

  const [step, setStep] = useState(1); // 1: Form, 2: AI Verification, 3: Success, 4: Rejected
  const [verificationResult, setVerificationResult] = useState(null);
  const [approvalStatus, setApprovalStatus] = useState(null); // 'approved', 'pending', 'rejected'
  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({...formData, imageFile: file});

      // create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // create a compressed thumbnail to avoid localStorage quota issues
  const createThumbnail = (file, maxWidth = 300) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxWidth / img.width, maxWidth / img.height, 1);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isKYCVerified) {
      setError('KYC verification required to add artworks');
      return;
    }

    if (!formData.imageFile && !formData.imageUrl) {
      setError('Please upload an image or provide an image URL');
      return;
    }

    setLoading(true);
    setError('');

    try {
      setStep(2); // Move to AI verification step

      // perform AI verification if image file is provided
      let aiResult = null;
      if (formData.imageFile) {
        aiResult = await aiService.performFullVerification(formData.imageFile);
      }

      // create compressed thumbnail for localStorage storage
      let storedImageUrl = formData.imageUrl || '';
      if (formData.imageFile) {
        storedImageUrl = await createThumbnail(formData.imageFile);
      }

      // get current user info for ownership tracking
      const authData = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
      const creatorId = authData?.id || authData?._id || null;

      // determine approval status based on AI detection score
      const aiConfidence = aiResult?.synthID?.confidence ?? 0;
      const aiSource = aiResult?.synthID?.source ?? 'skipped';
      let status;
      if (aiSource === 'sightengine') {
        if (aiConfidence <= 40) {
          status = 'approved';
        } else if (aiConfidence <= 60) {
          status = 'pending';
        } else {
          status = 'rejected';
        }
      } else {
        // if API was unavailable or skipped, default to pending
        status = 'pending';
      }

      setVerificationResult(aiResult);
      setApprovalStatus(status);

      // if rejected, don't save the artwork — show rejection step
      if (status === 'rejected') {
        setStep(4);
        return;
      }

      // upload artwork to backend API (saves to MongoDB + Pinata IPFS)
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = authService.getToken();

      const uploadData = new FormData();
      uploadData.append('title', formData.title);
      uploadData.append('artist', currentUser?.fullName || 'Unknown Artist');
      uploadData.append('description', formData.description);
      uploadData.append('period', formData.year || '');
      uploadData.append('price', formData.price || '0');
      uploadData.append('isForSale', status === 'approved' ? 'true' : 'false');
      uploadData.append('currency', 'ETH');
      if (account) {
        uploadData.append('walletAddress', account);
      }
      if (formData.imageFile) {
        uploadData.append('image', formData.imageFile);
      }

      const response = await fetch(`${API_BASE_URL}/api/artworks`, {
        method: 'POST',
        headers: {
          'x-auth-token': token,
        },
        body: uploadData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.msg || 'Failed to upload artwork');
      }

      // update the artwork in MongoDB with AI verification data
      const artworkId = result.artwork._id;
      await fetch(`${API_BASE_URL}/api/artworks/${artworkId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify({
          aiVerified: aiResult ? aiResult.authenticity.isAuthentic : false,
          approved: status === 'approved',
          rejected: false,
          approvalStatus: status,
        }),
      });

      // also save to localStorage for backward compatibility
      const newArtwork = {
        id: artworkId,
        title: formData.title,
        artist: currentUser?.fullName || 'Unknown Artist',
        year: formData.year,
        collection: 'user-created',
        price: formData.price,
        description: formData.description,
        owner: account,
        creatorId: creatorId,
        creatorEmail: authData?.email || null,
        imageUrl: result.ipfsGatewayUrl || storedImageUrl,
        ipfsHash: result.ipfsHash || null,
        timestamp: Date.now(),
        aiVerified: aiResult ? aiResult.authenticity.isAuthentic : false,
        fingerprint: aiResult ? aiResult.fingerprint : null,
        plagiarismCheck: aiResult ? aiResult.plagiarism : null,
        synthIDCheck: aiResult ? aiResult.synthID : null,
        approvalStatus: status,
        averageRating: 0,
        totalRatings: 0,
        isForSale: status === 'approved'
      };

      const existingArtworks = JSON.parse(localStorage.getItem('artchain_artworks') || '[]');
      existingArtworks.push(newArtwork);
      localStorage.setItem('artchain_artworks', JSON.stringify(existingArtworks));

      setStep(3); // Success step

      setTimeout(() => {
        onSuccess && onSuccess();
      }, 2000);

    } catch (error) {
      console.error('Error adding artwork:', error);
      setError(error.message || 'Failed to add artwork. Please try again.');
      setStep(1); // Go back to form so user can retry
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="title">Artwork Title</label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="Enter artwork title"
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="year">Year Created</label>
                <input
                  type="number"
                  id="year"
                  value={formData.year}
                  onChange={(e) => setFormData({...formData, year: e.target.value})}
                  placeholder="YYYY"
                  min="1000"
                  max={new Date().getFullYear()}
                  required
                />
              </div>

            </div>

            <div className="form-group">
              <label htmlFor="price">Price (ETH)</label>
              <input
                type="number"
                id="price"
                step="0.001"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                placeholder="0.000"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Describe the artwork, its significance, and any notable features..."
                rows="4"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="imageFile">Upload Artwork Image</label>
              <div className="image-upload-area">
                <input
                  type="file"
                  id="imageFile"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
                <label htmlFor="imageFile" className="upload-button fade-in-button delay-1">
                  📷 Choose Image File
                </label>
                <span className="upload-text">or</span>
                <input
                  type="url"
                  placeholder="Enter image URL"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                  className="url-input"
                />
              </div>
              {imagePreview && (
                <div className="image-preview">
                  <img src={imagePreview} alt="Preview" />
                </div>
              )}
            </div>

            {error && <div className="error-message">⚠️ {error}</div>}

            <div className="form-actions">
              <button type="button" className="cancel-btn fade-in-button delay-1" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="submit-btn fade-in-button delay-2" disabled={loading}>
                {loading ? 'Processing...' : 'Add Artwork'}
              </button>
            </div>
          </form>
        );

      case 2:
        return (
          <div className="verification-step">
            <div className="verification-header">
              <h3>🔍 AI Verification in Progress</h3>
              <p>Please wait while we verify your artwork...</p>
            </div>
            <div className="verification-progress">
              <div className="spinner"></div>
              <div className="progress-steps">
                <div className="step active">📸 Analyzing image</div>
                <div className="step active">🔍 Checking authenticity</div>
                <div className="step active">🔎 Plagiarism detection</div>
                <div className="step active">🛡️ AI-generated image detection</div>
                <div className="step active">✅ Generating fingerprint</div>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="success-step">
            <div className="success-header">
              <div className="success-icon">{approvalStatus === 'approved' ? '✅' : '⏳'}</div>
              <h3>{approvalStatus === 'approved' ? 'Artwork Approved & Added!' : 'Artwork Submitted for Review'}</h3>
              <p>{approvalStatus === 'approved'
                ? 'Your artwork passed AI verification and has been automatically approved.'
                : 'Your artwork has been added but requires admin approval before it becomes visible.'}</p>
            </div>

            {verificationResult && (
              <div className="verification-results">
                <h4>AI Verification Results:</h4>
                <div className="result-grid">
                  <div className="result-item">
                    <span className="result-label">Status:</span>
                    <span className={`result-value ${approvalStatus === 'approved' ? 'success' : approvalStatus === 'rejected' ? 'error' : 'warning'}`}>
                      {approvalStatus === 'approved' && '✅ Approved'}
                      {approvalStatus === 'rejected' && '❌ Rejected'}
                      {approvalStatus === 'pending' && '⏳ Pending Admin Review'}
                    </span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Plagiarism Check:</span>
                    <span className={`result-value ${!verificationResult.plagiarism.isPlagiarized ? 'success' : 'warning'}`}>
                      {!verificationResult.plagiarism.isPlagiarized ? '✅ Original' : '⚠️ Similar found'}
                    </span>
                  </div>
                  {verificationResult.synthID && (
                    <div className="result-item ai-detection-result">
                      <span className="result-label">AI-Generated Detection (SightEngine):</span>
                      {verificationResult.synthID.source === 'error' ? (
                        <span className="result-value warning">
                          -- API unavailable ({verificationResult.synthID.error})
                        </span>
                      ) : verificationResult.synthID.source === 'skipped' ? (
                        <span className="result-value warning">
                          -- API not configured
                        </span>
                      ) : (
                        <>
                          <div className="ai-score-bar">
                            <div className="ai-score-track">
                              <div
                                className="ai-score-fill"
                                style={{
                                  width: `${verificationResult.synthID.confidence}%`,
                                  background: verificationResult.synthID.confidence <= 20
                                    ? '#00b894'
                                    : verificationResult.synthID.confidence <= 40
                                    ? '#55efc4'
                                    : verificationResult.synthID.confidence <= 60
                                    ? '#fdcb6e'
                                    : verificationResult.synthID.confidence <= 80
                                    ? '#e17055'
                                    : '#d63031'
                                }}
                              />
                            </div>
                            <span className="ai-score-percent">{verificationResult.synthID.confidence}%</span>
                          </div>
                          <span className={`result-value ${
                            verificationResult.synthID.confidence <= 20 ? 'success'
                            : verificationResult.synthID.confidence <= 40 ? 'success'
                            : verificationResult.synthID.confidence <= 60 ? 'warning'
                            : 'danger'
                          }`}>
                            {verificationResult.synthID.confidence <= 20
                              ? 'Very Unlikely AI-Generated'
                              : verificationResult.synthID.confidence <= 40
                              ? 'Unlikely AI-Generated'
                              : verificationResult.synthID.confidence <= 60
                              ? 'Possibly AI-Generated'
                              : verificationResult.synthID.confidence <= 80
                              ? 'Likely AI-Generated'
                              : 'Highly Likely AI-Generated'}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="success-actions">
              <button className="primary-btn fade-in-button delay-1" onClick={() => onSuccess && onSuccess()}>
                View in Gallery
              </button>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="success-step rejected-step">
            <div className="success-header">
              <div className="success-icon">❌</div>
              <h3>Artwork Rejected</h3>
              <p>This artwork was automatically rejected because it was detected as AI-generated.</p>
            </div>

            {verificationResult && verificationResult.synthID && (
              <div className="verification-results rejected-results">
                <h4>AI Detection Results:</h4>
                <div className="result-grid">
                  <div className="result-item ai-detection-result">
                    <span className="result-label">AI-Generated Detection (SightEngine):</span>
                    <div className="ai-score-bar">
                      <div className="ai-score-track">
                        <div
                          className="ai-score-fill"
                          style={{
                            width: `${verificationResult.synthID.confidence}%`,
                            background: verificationResult.synthID.confidence <= 80 ? '#e17055' : '#d63031'
                          }}
                        />
                      </div>
                      <span className="ai-score-percent">{verificationResult.synthID.confidence}%</span>
                    </div>
                    <span className="result-value danger">
                      {verificationResult.synthID.confidence <= 80
                        ? 'Likely AI-Generated'
                        : 'Highly Likely AI-Generated'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="success-actions">
              <button className="cancel-btn fade-in-button delay-1" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="add-painting-overlay" onClick={onClose}>
      <div className="add-painting-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {step === 1 && '🎨 Add New Artwork'}
            {step === 2 && '🔍 AI Verification'}
            {step === 3 && (approvalStatus === 'approved' ? '✅ Approved' : '⏳ Pending Review')}
            {step === 4 && '❌ Rejected'}
          </h2>
          <button className="close-btn fade-in-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {renderStepContent()}
        </div>
      </div>
    </div>
  );
};

export default AddPaintingModal;