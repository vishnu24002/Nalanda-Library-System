const { validationResult } = require('express-validator');
const Book = require('../models/Book');


const handleValidation = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }
    next();
};

// @desc    Add a new book
// @access  Admin only
const createBook = async (req, res) => {
    try {
        const { title, author, ISBN, publicationDate, genre, numberOfCopies } = req.body;

        // Check if book with ISBN exists
        const existingBook = await Book.findOne({ ISBN });
        if (existingBook) {
            return res.status(400).json({
                success: false,
                message: 'Book with this ISBN already exists'
            });
        }

        const book = await Book.create({
            title,
            author,
            ISBN,
            publicationDate,
            genre,
            numberOfCopies
        });

        res.status(201).json({
            success: true,
            message: 'Book added successfully',
            data: { book }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Get all books with pagination and filtering
// @access  Public
const getBooks = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;


        const filter = {};

        if (req.query.genre) {
            filter.genre = req.query.genre;
        }

        if (req.query.author) {
            filter.author = { $regex: req.query.author, $options: 'i' };
        }

        if (req.query.search) {
            filter.$or = [
                { title: { $regex: req.query.search, $options: 'i' } },
                { author: { $regex: req.query.search, $options: 'i' } }
            ];
        }

        const books = await Book.find(filter)
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Book.countDocuments(filter);

        res.json({
            success: true,
            data: {
                books,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalBooks: total,
                    hasNext: page < Math.ceil(total / limit),
                    hasPrev: page > 1
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Get a single book
// @access  Public
const getBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }

        res.json({
            success: true,
            data: { book }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Update a book
// @access  Admin only
const updateBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }


        const updateFields = ['title', 'author', 'ISBN', 'publicationDate', 'genre', 'numberOfCopies'];
        updateFields.forEach(field => {
            if (req.body[field] !== undefined) {
                book[field] = req.body[field];
            }
        });


        if (req.body.numberOfCopies !== undefined) {
            const borrowedCount = book.numberOfCopies - book.availableCopies;
            book.availableCopies = Math.max(0, req.body.numberOfCopies - borrowedCount);
        }

        await book.save();

        res.json({
            success: true,
            message: 'Book updated successfully',
            data: { book }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Delete a book
// @access  Admin only
const deleteBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }

        await book.deleteOne();

        res.json({
            success: true,
            message: 'Book deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

module.exports = {
    handleValidation,
    createBook,
    getBooks,
    getBook,
    updateBook,
    deleteBook
};
