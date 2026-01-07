const express = require('express');
const { body, query } = require('express-validator');
const { auth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/roleCheck');
const bookController = require('../controllers/bookController');

const router = express.Router();

// Book validation rules
const bookValidation = [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('author').trim().notEmpty().withMessage('Author is required'),
    body('ISBN').trim().notEmpty().withMessage('ISBN is required'),
    body('publicationDate').isISO8601().withMessage('Valid publication date is required'),
    body('genre').isIn([
        'Fiction', 'Non-Fiction', 'Science', 'Technology',
        'History', 'Biography', 'Fantasy', 'Mystery', 'Romance', 'Self-Help', 'Other'
    ]).withMessage('Valid genre is required'),
    body('numberOfCopies').isInt({ min: 1 }).withMessage('Number of copies must be at least 1')
];

const updateBookValidation = [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('author').optional().trim().notEmpty().withMessage('Author cannot be empty'),
    body('ISBN').optional().trim().notEmpty().withMessage('ISBN cannot be empty'),
    body('publicationDate').optional().isISO8601().withMessage('Valid publication date is required'),
    body('genre').optional().isIn([
        'Fiction', 'Non-Fiction', 'Science', 'Technology',
        'History', 'Biography', 'Fantasy', 'Mystery', 'Romance', 'Self-Help', 'Other'
    ]).withMessage('Valid genre is required'),
    body('numberOfCopies').optional().isInt({ min: 0 }).withMessage('Number of copies must be non-negative')
];

const queryValidation = [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('genre').optional().trim(),
    query('author').optional().trim(),
    query('search').optional().trim()
];

// @route   POST /api/books
// @desc    Add a new book
// @access  Admin only
router.post('/', auth, requireAdmin, bookValidation, bookController.handleValidation, bookController.createBook);

// @route   GET /api/books
// @desc    Get all books with pagination and filtering
// @access  Public
router.get('/', queryValidation, bookController.handleValidation, bookController.getBooks);

// @route   GET /api/books/:id
// @desc    Get a single book
// @access  Public
router.get('/:id', bookController.getBook);

// @route   PUT /api/books/:id
// @desc    Update a book
// @access  Admin only
router.put('/:id', auth, requireAdmin, updateBookValidation, bookController.handleValidation, bookController.updateBook);

// @route   DELETE /api/books/:id
// @desc    Delete a book
// @access  Admin only
router.delete('/:id', auth, requireAdmin, bookController.deleteBook);

module.exports = router;
