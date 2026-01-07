const { AuthenticationError, ForbiddenError, UserInputError } = require('apollo-server-express');
const User = require('../models/User');
const Book = require('../models/Book');
const BorrowingRecord = require('../models/BorrowingRecord');
const { generateToken } = require('../utils/jwt');

// Helper to check authentication
const requireAuth = (context) => {
    if (!context.user) {
        throw new AuthenticationError('You must be logged in');
    }
    return context.user;
};

// Helper to check admin role
const requireAdmin = (context) => {
    const user = requireAuth(context);
    if (user.role !== 'Admin') {
        throw new ForbiddenError('Admin access required');
    }
    return user;
};

// Helper to check member role
const requireMember = (context) => {
    const user = requireAuth(context);
    if (user.role !== 'Admin' && user.role !== 'Member') {
        throw new ForbiddenError('Member access required');
    }
    return user;
};

const resolvers = {
    Query: {
        // Get current user
        me: async (_, __, context) => {
            return context.user;
        },

        // Get books with pagination and filtering
        books: async (_, { page = 1, limit = 10, filter = {} }) => {
            const skip = (page - 1) * limit;
            const query = {};

            if (filter.genre) {
                query.genre = filter.genre;
            }
            if (filter.author) {
                query.author = { $regex: filter.author, $options: 'i' };
            }
            if (filter.search) {
                query.$or = [
                    { title: { $regex: filter.search, $options: 'i' } },
                    { author: { $regex: filter.search, $options: 'i' } }
                ];
            }

            const books = await Book.find(query)
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1 });

            const totalCount = await Book.countDocuments(query);
            const totalPages = Math.ceil(totalCount / limit);

            return {
                books,
                pagination: {
                    currentPage: page,
                    totalPages,
                    totalCount,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            };
        },

        // Get single book
        book: async (_, { id }) => {
            const book = await Book.findById(id);
            if (!book) {
                throw new UserInputError('Book not found');
            }
            return book;
        },

        // Get borrow history
        borrowHistory: async (_, { page = 1, limit = 10, status }, context) => {
            requireMember(context);

            const skip = (page - 1) * limit;
            const query = { user: context.user._id };

            if (status) {
                query.status = status;
            }

            const records = await BorrowingRecord.find(query)
                .populate('user')
                .populate('book')
                .skip(skip)
                .limit(limit)
                .sort({ borrowDate: -1 });

            const totalCount = await BorrowingRecord.countDocuments(query);
            const totalPages = Math.ceil(totalCount / limit);

            return {
                records,
                pagination: {
                    currentPage: page,
                    totalPages,
                    totalCount,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            };
        },

        // Reports - Most borrowed books
        mostBorrowedBooks: async (_, { limit = 10 }, context) => {
            requireAdmin(context);

            return await BorrowingRecord.aggregate([
                { $group: { _id: '$book', borrowCount: { $sum: 1 } } },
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
        },

        // Reports - Active members
        activeMembers: async (_, { limit = 10 }, context) => {
            requireAdmin(context);

            return await BorrowingRecord.aggregate([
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
        },

        // Reports - Book availability
        bookAvailability: async (_, __, context) => {
            requireAdmin(context);

            const summaryResult = await Book.aggregate([
                {
                    $group: {
                        _id: null,
                        totalBooks: { $sum: 1 },
                        totalCopies: { $sum: '$numberOfCopies' },
                        availableCopies: { $sum: '$availableCopies' },
                        borrowedCopies: { $sum: { $subtract: ['$numberOfCopies', '$availableCopies'] } }
                    }
                }
            ]);

            const summary = summaryResult[0] || {
                totalBooks: 0,
                totalCopies: 0,
                availableCopies: 0,
                borrowedCopies: 0
            };

            summary.utilizationRate = summary.totalCopies > 0
                ? (summary.borrowedCopies / summary.totalCopies) * 100
                : 0;

            const genreBreakdown = await Book.aggregate([
                {
                    $group: {
                        _id: '$genre',
                        count: { $sum: 1 },
                        totalCopies: { $sum: '$numberOfCopies' },
                        availableCopies: { $sum: '$availableCopies' }
                    }
                },
                { $sort: { count: -1 } },
                {
                    $project: {
                        _id: 0,
                        genre: '$_id',
                        count: 1,
                        totalCopies: 1,
                        availableCopies: 1
                    }
                }
            ]);

            return { summary, genreBreakdown };
        }
    },

    Mutation: {
        // Register user
        register: async (_, { input }) => {
            const { name, email, password, role } = input;

            const existingUser = await User.findOne({ email });
            if (existingUser) {
                throw new UserInputError('User with this email already exists');
            }

            const user = await User.create({
                name,
                email,
                password,
                role: role || 'Member'
            });

            const token = generateToken({ userId: user._id, role: user.role });

            return { token, user };
        },

        // Login user
        login: async (_, { input }) => {
            const { email, password } = input;

            const user = await User.findOne({ email }).select('+password');
            if (!user) {
                throw new AuthenticationError('Invalid email or password');
            }

            const isMatch = await user.comparePassword(password);
            if (!isMatch) {
                throw new AuthenticationError('Invalid email or password');
            }

            const token = generateToken({ userId: user._id, role: user.role });

            return { token, user };
        },

        // Add book (Admin only)
        addBook: async (_, { input }, context) => {
            requireAdmin(context);

            const existingBook = await Book.findOne({ ISBN: input.ISBN });
            if (existingBook) {
                throw new UserInputError('Book with this ISBN already exists');
            }

            return await Book.create(input);
        },

        // Update book (Admin only)
        updateBook: async (_, { id, input }, context) => {
            requireAdmin(context);

            const book = await Book.findById(id);
            if (!book) {
                throw new UserInputError('Book not found');
            }

            Object.keys(input).forEach(key => {
                if (input[key] !== undefined && input[key] !== null) {
                    book[key] = input[key];
                }
            });

            if (input.numberOfCopies !== undefined) {
                const borrowedCount = book.numberOfCopies - book.availableCopies;
                book.availableCopies = Math.max(0, input.numberOfCopies - borrowedCount);
            }

            await book.save();
            return book;
        },

        // Delete book (Admin only)
        deleteBook: async (_, { id }, context) => {
            requireAdmin(context);

            const book = await Book.findById(id);
            if (!book) {
                throw new UserInputError('Book not found');
            }

            await book.deleteOne();
            return true;
        },

        // Borrow book
        borrowBook: async (_, { bookId }, context) => {
            requireMember(context);

            const book = await Book.findById(bookId);
            if (!book) {
                throw new UserInputError('Book not found');
            }

            if (book.availableCopies <= 0) {
                throw new UserInputError('No copies available for borrowing');
            }

            const existingBorrow = await BorrowingRecord.findOne({
                user: context.user._id,
                book: bookId,
                status: 'borrowed'
            });

            if (existingBorrow) {
                throw new UserInputError('You already have this book borrowed');
            }

            const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
            const borrowRecord = await BorrowingRecord.create({
                user: context.user._id,
                book: bookId,
                dueDate
            });

            book.availableCopies -= 1;
            await book.save();

            await borrowRecord.populate('user');
            await borrowRecord.populate('book');

            return borrowRecord;
        },

        // Return book
        returnBook: async (_, { bookId }, context) => {
            requireMember(context);

            const borrowRecord = await BorrowingRecord.findOne({
                user: context.user._id,
                book: bookId,
                status: 'borrowed'
            });

            if (!borrowRecord) {
                throw new UserInputError('No active borrowing record found for this book');
            }

            borrowRecord.status = 'returned';
            borrowRecord.returnDate = new Date();
            await borrowRecord.save();

            const book = await Book.findById(bookId);
            book.availableCopies += 1;
            await book.save();

            await borrowRecord.populate('user');
            await borrowRecord.populate('book');

            return borrowRecord;
        }
    }
};

module.exports = resolvers;
