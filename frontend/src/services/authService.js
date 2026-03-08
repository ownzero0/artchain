const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Authentication service for interacting with the backend API
 */
const authService = {
  /**
   * Register a new user
   */
  async register(userData) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: userData.fullName,
          email: userData.email,
          password: userData.password,
          walletAddress: userData.walletAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || 'Registration failed');
      }

      // store token in localStorage
      if (data.token) {
        localStorage.setItem('artchain_token', data.token);
      }

      return { success: true, user: data.user, token: data.token };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Login user
   */
  async login(email, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || 'Login failed');
      }

      // store token in localStorage
      if (data.token) {
        localStorage.setItem('artchain_token', data.token);
      }

      return { success: true, user: data.user, token: data.token };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get current user profile
   */
  async getProfile() {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) {
        return { success: false, error: 'Not authenticated' };
      }

      const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || 'Failed to get profile');
      }

      return { success: true, user: data };
    } catch (error) {
      console.error('Get profile error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Update user profile
   */
  async updateProfile(updates) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) {
        return { success: false, error: 'Not authenticated' };
      }

      const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || 'Failed to update profile');
      }

      return { success: true, user: data.user };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Submit KYC verification data
   */
  async submitKYC(kycData) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) {
        return { success: false, error: 'Not authenticated' };
      }

      const response = await fetch(`${API_BASE_URL}/api/users/kyc/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify(kycData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || 'Failed to submit KYC');
      }

      return { success: true, ...data };
    } catch (error) {
      console.error('Submit KYC error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Logout user
   */
  logout() {
    localStorage.removeItem('artchain_token');
    localStorage.removeItem('artchain_auth');
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!localStorage.getItem('artchain_token');
  },

  /**
   * Get stored token
   */
  getToken() {
    return localStorage.getItem('artchain_token');
  },

  // ==================== Admin API Methods ====================

  /**
   * Get all users (admin only)
   */
  async getAllUsers() {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users`, {
        headers: { 'x-auth-token': token },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to fetch users');
      return { success: true, users: data };
    } catch (error) {
      console.error('Get all users error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get user statistics (admin only)
   */
  async getUserStats() {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users/stats`, {
        headers: { 'x-auth-token': token },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to fetch stats');
      return { success: true, stats: data };
    } catch (error) {
      console.error('Get user stats error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Approve or reject user KYC (admin only)
   */
  async verifyKYC(userId, approved, rejectionReason) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users/${userId}/verify-kyc`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify({ approved, rejectionReason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to verify KYC');
      return { success: true, ...data };
    } catch (error) {
      console.error('Verify KYC error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Warn a user (admin only)
   */
  async warnUser(userId, reason) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users/${userId}/warn`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to warn user');
      return { success: true, ...data };
    } catch (error) {
      console.error('Warn user error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Ban a user (admin only)
   */
  async banUser(userId, reason) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users/${userId}/ban`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to ban user');
      return { success: true, ...data };
    } catch (error) {
      console.error('Ban user error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Unban a user (admin only)
   */
  async unbanUser(userId) {
    try {
      const token = localStorage.getItem('artchain_token');
      if (!token) return { success: false, error: 'Not authenticated' };

      const response = await fetch(`${API_BASE_URL}/api/users/${userId}/unban`, {
        method: 'PUT',
        headers: { 'x-auth-token': token },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || 'Failed to unban user');
      return { success: true, ...data };
    } catch (error) {
      console.error('Unban user error:', error);
      return { success: false, error: error.message };
    }
  },
};

export default authService;
