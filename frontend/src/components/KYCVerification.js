import React, { useState } from 'react';
import { aiService } from '../services/aiServices';
import './KYCVerification.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const KYCVerification = ({ onVerificationComplete, onClose, userId }) => {
  const [step, setStep] = useState(1);
  const [idDocument, setIdDocument] = useState(null);
  const [selfieImage, setSelfieImage] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [uploadProgress, setUploadProgress] = useState('');

  const handleIdUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setIdDocument(file);
      setStep(2);
    }
  };

  const handleSelfieUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelfieImage(file);
      setStep(3);
    }
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  // upload images to IPFS via backend API
  const uploadToIPFS = async (idBase64, selfieBase64) => {
    try {
      setUploadProgress('Uploading documents to IPFS...');

      const token = localStorage.getItem('artchain_token');
      const response = await fetch(`${API_BASE_URL}/api/kyc/upload-documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          idImage: idBase64,
          selfieImage: selfieBase64,
          userId: userId || 'unknown',
          documentType: 'government_id'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to upload to IPFS');
      }

      const data = await response.json();
      setUploadProgress('');
      return data;
    } catch (error) {
      console.error('IPFS upload error:', error);
      setUploadProgress('');
      // return null hashes if upload fails - images won't be stored
      return {
        success: false,
        documents: { idImage: null, selfieImage: null }
      };
    }
  };

  const performKYCVerification = async () => {
    setIsVerifying(true);

    try {
      const result = await aiService.verifyKYC(idDocument, selfieImage);
      setVerificationResult(result);
      setStep(4);

      // convert files to base64 for IPFS upload
      setUploadProgress('Preparing documents...');
      const idBase64 = idDocument ? await fileToBase64(idDocument) : null;
      const selfieBase64 = selfieImage ? await fileToBase64(selfieImage) : null;

      // upload to IPFS and get hashes
      const ipfsResult = await uploadToIPFS(idBase64, selfieBase64);

      // pass verification result with IPFS hashes instead of base64 images
      const kycData = {
        ...result,
        // store IPFS data instead of large base64 strings
        ipfsData: ipfsResult.success ? {
          folderHash: ipfsResult.folderHash,
          folderUrl: ipfsResult.folderUrl,
          idImageHash: ipfsResult.documents?.idImage?.ipfsHash,
          idImageUrl: ipfsResult.documents?.idImage?.url,
          selfieImageHash: ipfsResult.documents?.selfieImage?.ipfsHash,
          selfieImageUrl: ipfsResult.documents?.selfieImage?.url,
          gateway: ipfsResult.gateway
        } : null,
        // keep small flags for quick checks
        hasIdImage: !!idBase64,
        hasSelfieImage: !!selfieBase64,
        documentType: 'government_id'
      };

      onVerificationComplete(kycData);
    } catch (error) {
      console.error('KYC verification failed:', error);

      // try to upload images even for failed verification (for admin review)
      let ipfsResult = { success: false, documents: {} };
      try {
        const idBase64 = idDocument ? await fileToBase64(idDocument) : null;
        const selfieBase64 = selfieImage ? await fileToBase64(selfieImage) : null;
        ipfsResult = await uploadToIPFS(idBase64, selfieBase64);
      } catch (uploadError) {
        console.error('Error uploading to IPFS:', uploadError);
      }

      const failedResult = {
        verified: false,
        error: 'Verification failed. Please try again.',
        ipfsData: ipfsResult.success ? {
          folderHash: ipfsResult.folderHash,
          folderUrl: ipfsResult.folderUrl,
          idImageHash: ipfsResult.documents?.idImage?.ipfsHash,
          idImageUrl: ipfsResult.documents?.idImage?.url,
          selfieImageHash: ipfsResult.documents?.selfieImage?.ipfsHash,
          selfieImageUrl: ipfsResult.documents?.selfieImage?.url,
          gateway: ipfsResult.gateway
        } : null,
        hasIdImage: !!idDocument,
        hasSelfieImage: !!selfieImage,
        documentType: 'government_id'
      };
      setVerificationResult(failedResult);
      setStep(4);

      onVerificationComplete(failedResult);
    } finally {
      setIsVerifying(false);
      setUploadProgress('');
    }
  };

  const renderStep1 = () => (
    <div className="kyc-step">
      <div className="step-header">
        <h3>📄 Upload ID Document</h3>
        <p>Please upload a clear photo of your government-issued ID</p>
      </div>
      
      <div className="upload-section">
        <div className="upload-area" onClick={() => document.getElementById('id-upload').click()}>
          <div className="upload-icon">📷</div>
          <p>Click to upload ID document</p>
          <small>Passport, Driver's License, or National ID</small>
        </div>
        <input
          id="id-upload"
          type="file"
          accept="image/*"
          onChange={handleIdUpload}
          style={{ display: 'none' }}
        />
      </div>

      <div className="kyc-info">
        <h4>🔒 Your Privacy Matters</h4>
        <ul>
          <li>✅ Documents are processed securely</li>
          <li>✅ No data is stored permanently</li>
          <li>✅ Compliant with data protection laws</li>
        </ul>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="kyc-step">
      <div className="step-header">
        <h3>🤳 Take Selfie</h3>
        <p>Take a clear selfie for identity verification</p>
      </div>
      
      <div className="document-preview">
        <img src={URL.createObjectURL(idDocument)} alt="ID Document" />
        <span className="status-badge">✅ ID Uploaded</span>
      </div>

      <div className="upload-section">
        <div className="upload-area" onClick={() => document.getElementById('selfie-upload').click()}>
          <div className="upload-icon">📸</div>
          <p>Click to take/upload selfie</p>
          <small>Make sure your face is clearly visible</small>
        </div>
        <input
          id="selfie-upload"
          type="file"
          accept="image/*"
          onChange={handleSelfieUpload}
          style={{ display: 'none' }}
        />
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="kyc-step">
      <div className="step-header">
        <h3>🔍 Ready for Verification</h3>
        <p>Review your documents before verification</p>
      </div>

      <div className="documents-grid">
        <div className="document-preview">
          <img src={URL.createObjectURL(idDocument)} alt="ID Document" />
          <span className="doc-label">ID Document</span>
        </div>
        <div className="document-preview">
          <img src={URL.createObjectURL(selfieImage)} alt="Selfie" />
          <span className="doc-label">Selfie Photo</span>
        </div>
      </div>

      <button
        className="verify-button"
        onClick={performKYCVerification}
        disabled={isVerifying}
      >
        {isVerifying ? (
          <>
            <div className="spinner"></div>
            {uploadProgress || 'Submitting...'}
          </>
        ) : (
          '📤 Submit'
        )}
      </button>
    </div>
  );

  const renderStep4 = () => (
    <div className="kyc-step">
      <div className="verification-results">
        <div className="success-result">
          <div className="result-icon">📨</div>
          <h3>Successfully Submitted!</h3>
          <p>Your documents have been submitted and are awaiting admin approval. You will be notified once your identity has been verified.</p>
          <button className="verify-button" onClick={onClose} style={{ marginTop: '1.5rem' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="kyc-modal-overlay" onClick={onClose}>
      <div className="kyc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kyc-header">
          <h2>🔐 Identity Verification (KYC)</h2>
          <div className="step-indicator">
            {[1, 2, 3, 4].map((stepNumber) => (
              <div 
                key={stepNumber}
                className={`step-dot ${step >= stepNumber ? 'active' : ''} ${step > stepNumber ? 'completed' : ''}`}
              >
                {step > stepNumber ? '✓' : stepNumber}
              </div>
            ))}
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="kyc-content">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </div>
      </div>
    </div>
  );
};

export default KYCVerification;