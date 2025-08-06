const express = require('express');
const { getDB, collections, firestoreUtils } = require('../config/firebase');
const { protect, adminRequired } = require('../middleware/authMiddleware');

const router = express.Router();

// @desc    Get requests (user's own or all if admin)
// @route   GET /api/requests
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let query = getDB().collection(collections.REQUESTS);
    
    if (req.user.role !== 'admin') {
      query = query.where('userId', '==', req.user.id);
    }

    const snapshot = await query.get();
    const requests = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      data: { requests }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch requests' }
    });
  }
});

// @desc    Create new request
// @route   POST /api/requests
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const requestData = {
      ...req.body,
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      userRole: req.user.role,
      status: 'pending',
      createdAt: firestoreUtils.serverTimestamp(),
      updatedAt: firestoreUtils.serverTimestamp()
    };

    const docRef = await getDB().collection(collections.REQUESTS).add(requestData);

    // Notify admins
    const io = req.app.get('io');
    io.to('admin_room').emit('notification', {
      title: 'New Resource Request',
      message: `${req.user.name} requested ${requestData.resourceName}`,
      type: 'info'
    });

    res.status(201).json({
      success: true,
      data: { id: docRef.id, ...requestData }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create request' }
    });
  }
});

module.exports = router;