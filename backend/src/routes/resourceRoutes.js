const express = require('express');
const { getDB, collections, firestoreUtils } = require('../config/firebase');
const { protect, adminRequired } = require('../middleware/authMiddleware');

const router = express.Router();

// @desc    Get all resources
// @route   GET /api/resources
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const snapshot = await getDB().collection(collections.RESOURCES).get();
    const resources = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      data: { resources }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch resources' }
    });
  }
});

// @desc    Create new resource
// @route   POST /api/resources
// @access  Private (Admin only)
router.post('/', protect, adminRequired, async (req, res) => {
  try {
    const resourceData = {
      ...req.body,
      available: req.body.quantity,
      createdAt: firestoreUtils.serverTimestamp(),
      updatedAt: firestoreUtils.serverTimestamp()
    };

    const docRef = await getDB().collection(collections.RESOURCES).add(resourceData);

    res.status(201).json({
      success: true,
      data: { id: docRef.id, ...resourceData }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create resource' }
    });
  }
});

module.exports = router;