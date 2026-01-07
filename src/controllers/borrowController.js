const Book = require('../models/Book');
const BorrowingRecord = require('../models/BorrowingRecord');

// @desc    Borrow a book
// @access  Member
const borrowBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.bookId);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }


        if (book.availableCopies <= 0) {
            return res.status(400).json({
                success: false,
                message: 'No copies available for borrowing'
            });
        }

        // Check if user already has this book borrowed
        const existingBorrow = await BorrowingRecord.findOne({
            user: req.user._id,
            book: book._id,
            status: 'borrowed'
        });

        if (existingBorrow) {
            return res.status(400).json({
                success: false,
                message: 'You already have this book borrowed'
            });
        }


        const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const borrowRecord = await BorrowingRecord.create({
            user: req.user._id,
            book: book._id,
            dueDate
        });


        book.availableCopies -= 1;
        await book.save();


        await borrowRecord.populate('book', 'title author ISBN');

        res.status(201).json({
            success: true,
            message: 'Book borrowed successfully',
            data: {
                borrowRecord: {
                    id: borrowRecord._id,
                    book: borrowRecord.book,
                    borrowDate: borrowRecord.borrowDate,
                    dueDate: borrowRecord.dueDate,
                    status: borrowRecord.status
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

// @desc    Return a borrowed book
// @access  Member
const returnBook = async (req, res) => {
    try {
        const borrowRecord = await BorrowingRecord.findOne({
            user: req.user._id,
            book: req.params.bookId,
            status: 'borrowed'
        }).populate('book', 'title author ISBN');

        if (!borrowRecord) {
            return res.status(404).json({
                success: false,
                message: 'No active borrowing record found for this book'
            });
        }

        // Update borrowing record
        borrowRecord.status = 'returned';
        borrowRecord.returnDate = new Date();
        await borrowRecord.save();


        const book = await Book.findById(req.params.bookId);
        book.availableCopies += 1;
        await book.save();

        res.json({
            success: true,
            message: 'Book returned successfully',
            data: {
                borrowRecord: {
                    id: borrowRecord._id,
                    book: borrowRecord.book,
                    borrowDate: borrowRecord.borrowDate,
                    returnDate: borrowRecord.returnDate,
                    status: borrowRecord.status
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

// @desc    Get borrowing history for current user
// @access  Member
const getHistory = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = { user: req.user._id };

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const records = await BorrowingRecord.find(filter)
            .populate('book', 'title author ISBN genre')
            .skip(skip)
            .limit(limit)
            .sort({ borrowDate: -1 });

        const total = await BorrowingRecord.countDocuments(filter);

        res.json({
            success: true,
            data: {
                records,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalRecords: total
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

// ==================== REPORTS (Admin Only) ====================

// @desc    Get most borrowed books
// @access  Admin
const getMostBorrowed = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        const mostBorrowed = await BorrowingRecord.aggregate([
            {
                $group: {
                    _id: '$book',
                    borrowCount: { $sum: 1 }
                }
            },
            { $sort: { borrowCount: -1 } },
            { $limit: limit },
            {
                $lookup: {
                    from: 'books',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'bookDetails'
                }
            },
            { $unwind: '$bookDetails' },
            {
                $project: {
                    _id: 0,
                    bookId: '$_id',
                    title: '$bookDetails.title',
                    author: '$bookDetails.author',
                    ISBN: '$bookDetails.ISBN',
                    genre: '$bookDetails.genre',
                    borrowCount: 1
                }
            }
        ]);

        res.json({
            success: true,
            data: { mostBorrowed }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Get most active members
// @access  Admin
const getActiveMembers = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        const activeMembers = await BorrowingRecord.aggregate([
            {
                $group: {
                    _id: '$user',
                    totalBorrows: { $sum: 1 },
                    currentlyBorrowed: {
                        $sum: { $cond: [{ $eq: ['$status', 'borrowed'] }, 1, 0] }
                    }
                }
            },
            { $sort: { totalBorrows: -1 } },
            { $limit: limit },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'userDetails'
                }
            },
            { $unwind: '$userDetails' },
            {
                $project: {
                    _id: 0,
                    userId: '$_id',
                    name: '$userDetails.name',
                    email: '$userDetails.email',
                    totalBorrows: 1,
                    currentlyBorrowed: 1
                }
            }
        ]);

        res.json({
            success: true,
            data: { activeMembers }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// @desc    Get book availability summary
// @access  Admin
const getAvailability = async (req, res) => {
    try {
        const availability = await Book.aggregate([
            {
                $group: {
                    _id: null,
                    totalBooks: { $sum: 1 },
                    totalCopies: { $sum: '$numberOfCopies' },
                    availableCopies: { $sum: '$availableCopies' },
                    borrowedCopies: {
                        $sum: { $subtract: ['$numberOfCopies', '$availableCopies'] }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalBooks: 1,
                    totalCopies: 1,
                    availableCopies: 1,
                    borrowedCopies: 1,
                    utilizationRate: {
                        $multiply: [
                            { $divide: ['$borrowedCopies', '$totalCopies'] },
                            100
                        ]
                    }
                }
            }
        ]);

        // Genre breakdown
        const genreBreakdown = await Book.aggregate([
            {
                $group: {
                    _id: '$genre',
                    count: { $sum: 1 },
                    totalCopies: { $sum: '$numberOfCopies' },
                    availableCopies: { $sum: '$availableCopies' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            data: {
                summary: availability[0] || {
                    totalBooks: 0,
                    totalCopies: 0,
                    availableCopies: 0,
                    borrowedCopies: 0,
                    utilizationRate: 0
                },
                genreBreakdown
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

module.exports = {
    borrowBook,
    returnBook,
    getHistory,
    getMostBorrowed,
    getActiveMembers,
    getAvailability
};
