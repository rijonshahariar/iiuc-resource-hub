const jwt = require('jsonwebtoken');
const { getAuth, getDB, collections } = require('../config/firebase');
const logger = require('../utils/logger');

// Demo users for backend authentication
const demoUsers = [
  { id: '1', email: 'student1@ugrad.iiuc.ac.bd', name: 'Ahmed Rahman', role: 'student', username: 'student1' },
  { id: '2', email: 'faculty1@iiuc.ac.bd', name: 'Nazim Uddin', role: 'faculty', username: 'faculty1' },
  { id: '3', email: 'admin1@iiuc.ac.bd', name: 'Mohammad Ali', role: 'admin', username: 'admin1' }
];

// Protect routes - require authentication
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { message: 'Not authorized, no token' }
      });
    }

    try {
      // Check if this is a demo token (starts with 'demo_')
      if (token.startsWith('demo_')) {
        const demoUserId = token.replace('demo_', '');
        const demoUser = demoUsers.find(user => user.id === demoUserId);
        
        if (!demoUser) {
          return res.status(401).json({
            success: false,
            error: { message: 'Invalid demo token' }
          });
        }

        // Set demo user in request
        req.user = {
          id: demoUser.id,
          email: demoUser.email,
          name: demoUser.name,
          role: demoUser.role,
          username: demoUser.username,
          isDemo: true
        };

        next();
        return;
      }

      // Verify Firebase ID token for real users
      const decodedToken = await getAuth().verifyIdToken(token);
      
      // Get user profile from Firestore
      const userDoc = await getDB().collection(collections.USERS).doc(decodedToken.uid).get();
      
      if (!userDoc.exists) {
        return res.status(401).json({
          success: false,
          error: { message: 'User profile not found' }
        });
      }

      const userData = userDoc.data();
      req.user = {
        id: decodedToken.uid,
        email: decodedToken.email,
        ...userData,
        isDemo: false
      };

      next();
    } catch (error) {
      logger.error('Token verification failed:', error);
      return res.status(401).json({
        success: false,
        error: { message: 'Not authorized, token failed' }
      });
    }
  } catch (error) {
    logger.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      error: { message: 'Server error in authentication' }
    });
  }
};

// Admin role required
const adminRequired = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: { message: 'Admin access required' }
    });
  }
};

// Faculty or Admin role required
const facultyOrAdminRequired = (req, res, next) => {
  if (req.user && (req.user.role === 'faculty' || req.user.role === 'admin')) {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: { message: 'Faculty or Admin access required' }
    });
  }
};

// Check if user owns the resource or is admin
const ownerOrAdminRequired = (resourceUserId) => {
  return (req, res, next) => {
    if (req.user && (req.user.id === resourceUserId || req.user.role === 'admin')) {
      next();
    } else {
      res.status(403).json({
        success: false,
        error: { message: 'Access denied. You can only access your own resources.' }
      });
    }
  };
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  // This would typically integrate with Redis for distributed rate limiting
  // For now, we'll just add a simple delay for demo purposes
  if (req.user.role !== 'admin') {
    setTimeout(() => next(), 1000); // 1 second delay for non-admins
  } else {
    next();
  }
};

module.exports = {
  protect,
  adminRequired,
  facultyOrAdminRequired,
  ownerOrAdminRequired,
  sensitiveOperationLimit
};