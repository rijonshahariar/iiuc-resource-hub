const express = require('express');
const { getDB, collections } = require('../config/firebase');
const { protect, adminRequired } = require('../middleware/authMiddleware');

const router = express.Router();

// @desc    Get analytics overview
// @route   GET /api/analytics/overview
// @access  Private (Admin only)
router.get('/overview', protect, adminRequired, async (req, res) => {
  try {
    // Get request statistics
    const requestsSnapshot = await getDB().collection(collections.REQUESTS).get();
    const requests = requestsSnapshot.docs.map(doc => doc.data());

    const analytics = {
      totalRequests: requests.length,
      approvedRequests: requests.filter(r => r.status === 'approved').length,
      deniedRequests: requests.filter(r => r.status === 'denied').length,
      overdueItems: requests.filter(r => r.status === 'overdue').length
    };

    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch analytics' }
    });
  }
});

module.exports = router;