const express = require('express');
const { getAuth, getDB, collections } = require('../config/firebase');
const { protect } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { email, name, role } = req.body;

    // Create user profile in Firestore
    const userProfile = {
      email,
      name,
      role: role || 'student',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await getDB().collection(collections.USERS).doc(req.user.id).set(userProfile);

    res.status(201).json({
      success: true,
      data: { user: userProfile }
    });
  } catch (error) {
    logger.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Registration failed' }
    });
  }
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user }
  });
});

module.exports = router;