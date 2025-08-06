const express = require('express');
const { getDB, collections } = require('../config/firebase');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const snapshot = await getDB()
      .collection(collections.NOTIFICATIONS)
      .where('userId', '==', req.user.id)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    const notifications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      data: { notifications }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch notifications' }
    });
  }
});

module.exports = router;