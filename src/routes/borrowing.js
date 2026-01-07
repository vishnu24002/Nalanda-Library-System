const express = require('express');
const { auth } = require('../middleware/auth');
const { requireMember, requireAdmin } = require('../middleware/roleCheck');
const borrowController = require('../controllers/borrowController');

const router = express.Router();

// @route   POST /api/borrow/borrow/:bookId
// @desc    Borrow a book
// @access  Member
router.post('/borrow/:bookId', auth, requireMember, borrowController.borrowBook);

// @route   POST /api/borrow/return/:bookId
// @desc    Return a borrowed book
// @access  Member
router.post('/return/:bookId', auth, requireMember, borrowController.returnBook);

// @route   GET /api/borrow/history
// @desc    Get borrowing history for current user
// @access  Member
router.get('/history', auth, requireMember, borrowController.getHistory);

// ==================== REPORTS (Admin Only) ====================

// @route   GET /api/borrow/reports/most-borrowed
// @desc    Get most borrowed books
// @access  Admin
router.get('/reports/most-borrowed', auth, requireAdmin, borrowController.getMostBorrowed);

// @route   GET /api/borrow/reports/active-members
// @desc    Get most active members
// @access  Admin
router.get('/reports/active-members', auth, requireAdmin, borrowController.getActiveMembers);

// @route   GET /api/borrow/reports/availability
// @desc    Get book availability summary
// @access  Admin
router.get('/reports/availability', auth, requireAdmin, borrowController.getAvailability);

module.exports = router;
