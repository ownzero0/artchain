import React, { useState, useEffect } from 'react';
import KYCVerification from './KYCVerification';
import authService from '../services/authService';
import './AuthSystem.css';

const AuthSystem = ({ onAuthenticated, connectWallet, onClose }) => {
  const [authMode, setAuthMode] = useState('login'); // 'login', 'signup', 'kyc'
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    walletAddress: '',
    agreeToTerms: false,
    rememberMe: false,
    phoneNumber: '',
    country: ''
  });
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [kycRequired, setKycRequired] = useState(false);
  const [showWarnings, setShowWarnings] = useState(false);
  const [userWarnings, setUserWarnings] = useState([]);

  // reset state when component mounts (for fresh login attempts after logout)
  useEffect(() => {
    setError('');
    setLoginAttempts(0);
    setIsLocked(false);
    setShowTwoFactor(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    // load users from localStorage
    const savedUsers = localStorage.getItem('artchain_users');
    let currentUsers = [];

    if (savedUsers) {
      try {
        currentUsers = JSON.parse(savedUsers);

        // clean up any bloated image data from previous sessions
        let needsCleanup = false;
        currentUsers = currentUsers.map(user => {
          if (user.kycDocuments && (user.kycDocuments.idImage || user.kycDocuments.selfieImage)) {
            needsCleanup = true;
            return {
              ...user,
              kycDocuments: {
                ...user.kycDocuments,
                hasIdImage: user.kycDocuments.hasIdImage || !!user.kycDocuments.idImage,
                hasSelfieImage: user.kycDocuments.hasSelfieImage || !!user.kycDocuments.selfieImage,
                idImage: undefined,
                selfieImage: undefined
              }
            };
          }
          return user;
        });

        if (needsCleanup) {
          console.log('Cleaning up bloated KYC image data from localStorage...');
          localStorage.setItem('artchain_users', JSON.stringify(currentUsers));
        }
      } catch (parseError) {
        console.error('Error parsing users from localStorage, resetting...', parseError);
        currentUsers = [];
        localStorage.removeItem('artchain_users');
      }
    }

    // admin accounts are managed via MongoDB backend - no localStorage seeding needed
    setUsers(currentUsers);

    // don't auto-check auth when modal opens - user should explicitly login
    // the auth check is handled in App.js for session persistence
    }, []);

  const saveUsers = (updatedUsers) => {
    setUsers(updatedUsers);
    localStorage.setItem('artchain_users', JSON.stringify(updatedUsers));
  };

  const saveAuth = (userData) => {
    localStorage.setItem('artchain_auth', JSON.stringify(userData));
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  };

  const validateForm = () => {
    if (authMode === 'signup') {
      if (!formData.fullName.trim()) {
        setError('Full name is required');
        return false;
      }
      if (!formData.email.trim()) {
        setError('Email is required');
        return false;
      }
      if (!formData.email.includes('@')) {
        setError('Please enter a valid email address');
        return false;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters');
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return false;
      }
      if (!formData.agreeToTerms) {
        setError('You must agree to the terms and conditions');
        return false;
      }
    } else if (authMode === 'login') {
      if (!formData.email.trim()) {
        setError('Email is required');
        return false;
      }
      if (!formData.password.trim()) {
        setError('Password is required');
        return false;
      }
    }
    return true;
  };

  const handleSignup = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // register user via backend API (wallet is linked after first login)
      const result = await authService.register({
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
      });

      if (!result.success) {
        setError(result.error || 'Registration failed');
        setLoading(false);
        return;
      }

      const newUser = result.user;

      // also save to localStorage for backwards compatibility
      const updatedUsers = [...users, newUser];
      saveUsers(updatedUsers);
      setCurrentUser(newUser);
      saveAuth(newUser);

      // show KYC form for new regular users (not for admins)
      if (!newUser.isAdmin) {
        setKycRequired(true);
        setAuthMode('kyc');
      } else {
        onAuthenticated(newUser);
      }
    } catch (error) {
      console.error('Signup error:', error);
      setError('Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    // check for account lockout
    if (isLocked) {
      setError('Account temporarily locked due to multiple failed attempts. Please try again later.');
      return;
    }

    setLoading(true);
    try {
      // login via backend API
      const result = await authService.login(formData.email, formData.password);

      if (!result.success) {
        setLoginAttempts(prev => {
          const newAttempts = prev + 1;
          if (newAttempts >= 5) {
            setIsLocked(true);
            setError('Too many failed attempts. Account locked for 15 minutes.');
            setTimeout(() => {
              setIsLocked(false);
              setLoginAttempts(0);
            }, 15 * 60 * 1000); // 15 minutes
          } else {
            setError(result.error || `Invalid email or password. ${5 - newAttempts} attempts remaining.`);
          }
          return newAttempts;
        });
        setLoading(false);
        return;
      }

      const user = result.user;

      // check if user is banned
      if (user.status === 'banned') {
        setError(`Account banned: ${user.banReason || 'No reason provided'}. Contact admin at admin@artchain.com for assistance.`);
        setLoading(false);
        return;
      }

      // reset login attempts on successful login
      setLoginAttempts(0);

      // check for 2FA
      if (user.twoFactorEnabled && !showTwoFactor) {
        setCurrentUser(user);
        setShowTwoFactor(true);
        setLoading(false);
        return;
      }

      // handle remember me
      if (formData.rememberMe) {
        localStorage.setItem('artchain_remember_me', JSON.stringify({
          email: formData.email,
          timestamp: Date.now()
        }));
      }

      // save to localStorage for backwards compatibility
      saveAuth(user);
      setCurrentUser(user);

      // check for warnings and show them to the user
      if (user.warnings && user.warnings.length > 0) {
        setUserWarnings(user.warnings);
        setShowWarnings(true);
      }

      // check if KYC is required (only for non-admin users)
      if (!user.kycVerified && !user.isAdmin) {
        setKycRequired(true);
        setAuthMode('kyc');
      } else {
        onAuthenticated(user);
      }

    } catch (error) {
      console.error('Login error:', error);
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTwoFactorVerification = () => {
    if (twoFactorCode === '123456') { // Mock 2FA code
      // update last login for 2FA user
      const updatedUser = {
        ...currentUser,
        lastLogin: new Date().toISOString(),
        loginCount: (currentUser.loginCount || 0) + 1
      };

      const updatedUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
      saveUsers(updatedUsers);
      saveAuth(updatedUser);

      setShowTwoFactor(false);
      if (!updatedUser.kycVerified && !updatedUser.isAdmin) {
        setKycRequired(true);
        setAuthMode('kyc');
      } else {
        onAuthenticated(updatedUser);
      }
    } else {
      setError('Invalid 2FA code. Please try again.');
    }
  };

  const handleForgotPassword = () => {
    if (!formData.email) {
      setError('Please enter your email address');
      return;
    }

    const user = users.find(u => u.email === formData.email);
    if (!user) {
      setError('No account found with this email address');
      return;
    }

    // mock password reset
    alert(`Password reset link sent to ${formData.email}. For demo purposes, your temporary password is: temp123`);
    setShowForgotPassword(false);
    setAuthMode('login');
  };

  const handleKYCComplete = async (kycData) => {
    if (!currentUser) return;

    try {
      // submit KYC data to backend API
      const result = await authService.submitKYC({
        ipfsData: kycData.ipfsData || null,
        verificationResult: kycData.verificationResult,
        documentType: kycData.documentType,
        verified: false, // Never auto-verify - always requires admin approval
      });

      if (!result.success) {
        console.error('Failed to submit KYC to backend:', result.error);
      }

      // always mark as pending admin review regardless of AI result
      const updatedUser = {
        ...currentUser,
        kycVerified: false,
        kycStatus: 'pending_review',
        kycDocuments: {
          hasIdImage: kycData.hasIdImage || !!kycData.ipfsData?.idImageHash,
          hasSelfieImage: kycData.hasSelfieImage || !!kycData.ipfsData?.selfieImageHash,
          ipfsData: kycData.ipfsData || null,
          verificationResult: kycData.verificationResult,
          submittedAt: new Date().toISOString(),
          status: 'pending_review'
        }
      };

      saveAuth(updatedUser);
      setCurrentUser(updatedUser);
      setKycRequired(false);
      onAuthenticated(updatedUser);
    } catch (error) {
      console.error('KYC submission error:', error);
      alert('Failed to submit KYC. Please try again.');
    }
  };

  const handleLogout = () => {
    // clear both token and auth data
    authService.logout();
    setCurrentUser(null);
    setKycRequired(false);
    setError('');
    setLoginAttempts(0);
    setIsLocked(false);
    setShowTwoFactor(false);
    setTwoFactorCode('');
    setLoading(false);
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      fullName: '',
      walletAddress: '',
      agreeToTerms: false,
      rememberMe: false,
      phoneNumber: '',
      country: ''
    });
    setAuthMode('login');
  };

  const skipKYC = () => {
    // allow users to skip KYC but mark them as unverified
    if (currentUser) {
      const updatedUser = { ...currentUser, kycSkipped: true };
      saveAuth(updatedUser);
      setKycRequired(false);
      onAuthenticated(updatedUser);
    }
  };

  // show warnings modal if user has warnings
  if (showWarnings && userWarnings.length > 0) {
    return (
      <div className="auth-modal-overlay">
        <div className="auth-system">
          <div className="auth-container">
            <div className="auth-header">
              <h1 className="auth-title">⚠️ Account Warnings</h1>
              <p className="auth-subtitle">
                Your account has received the following warnings from administrators:
              </p>
            </div>
            <div className="warnings-content">
              {userWarnings.map((warning, index) => (
                <div key={index} className="warning-item-display">
                  <div className="warning-header">
                    <span className="warning-date">📅 {warning.date}</span>
                    <span className="warning-admin">👮 Admin: {warning.adminId}</span>
                  </div>
                  <div className="warning-reason">
                    <strong>Reason:</strong> {warning.reason}
                  </div>
                </div>
              ))}
            </div>
            <div className="warning-actions">
              <button
                className="auth-submit-btn warning-acknowledge"
                onClick={() => {
                  setShowWarnings(false);
                  setUserWarnings([]);
                  // continue with normal flow
                  if (!currentUser.kycVerified && !currentUser.isAdmin) {
                    setKycRequired(true);
                  } else {
                    onAuthenticated(currentUser);
                  }
                }}
              >
                I Understand - Continue
              </button>
            </div>
            <div className="warning-notice">
              <p>⚠️ Please review our community guidelines to avoid future warnings.</p>
              <p>Multiple warnings may result in account suspension.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kycRequired) {
    return (
      <KYCVerification
        onVerificationComplete={handleKYCComplete}
        onClose={skipKYC}
        userId={currentUser?.id}
      />
    );
  }

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-system">
        <div className="auth-container" onClick={(e) => e.stopPropagation()}>
        <div className="auth-header">
          {onClose && (
            <button className="auth-close-btn" onClick={onClose}>
              ✕
            </button>
          )}
          <h1 className="auth-title">
            {authMode === 'login' ? '🎨 Welcome Back' : '🚀 Join ArtChain'}
          </h1>
          <p className="auth-subtitle">
            {authMode === 'login'
              ? 'Sign in to your account to continue'
              : 'Create your account to start trading NFTs'
            }
          </p>
        </div>

        <div className="auth-tabs">
          <button
            className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
            onClick={() => setAuthMode('login')}
          >
            Login
          </button>
          <button
            className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`}
            onClick={() => setAuthMode('signup')}
          >
            Sign Up
          </button>
        </div>

        <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
          {authMode === 'signup' && (
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Enter your password"
              required
            />
          </div>

          {authMode === 'signup' && (
            <>
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm your password"
                  required
                />
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="agreeToTerms"
                    checked={formData.agreeToTerms}
                    onChange={handleInputChange}
                  />
                  <span className="checkmark"></span>
                  I agree to the <a href="#terms" className="terms-link">Terms of Service</a> and <a href="#privacy" className="terms-link">Privacy Policy</a>
                </label>
              </div>
            </>
          )}

          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            onClick={authMode === 'login' ? handleLogin : handleSignup}
            disabled={loading}
          >
            {loading ? (
              <span className="loading">
                <span className="spinner"></span>
                {authMode === 'login' ? 'Signing In...' : 'Creating Account...'}
              </span>
            ) : (
              authMode === 'login' ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p className="auth-switch">
            {authMode === 'login'
              ? "Don't have an account? "
              : "Already have an account? "
            }
            <button
              className="switch-btn"
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
            >
              {authMode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </p>

          <div className="auth-features">
            <div className="feature-item">
              <span className="feature-icon">🔒</span>
              <span>Secure Authentication</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">⚡</span>
              <span>Instant Wallet Connection</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🛡️</span>
              <span>KYC Verification</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
};

export default AuthSystem;