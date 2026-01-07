const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Book title is required'],
        trim: true
    },
    author: {
        type: String,
        required: [true, 'Author name is required'],
        trim: true
    },
    ISBN: {
        type: String,
        required: [true, 'ISBN is required'],
        unique: true,
        trim: true
    },
    publicationDate: {
        type: Date,
        required: [true, 'Publication date is required']
    },
    genre: {
        type: String,
        required: [true, 'Genre is required'],
        trim: true,
        enum: [
            'Fiction',
            'Non-Fiction',
            'Science',
            'Technology',
            'History',
            'Biography',
            'Fantasy',
            'Mystery',
            'Romance',
            'Self-Help',
            'Other'
        ]
    },
    numberOfCopies: {
        type: Number,
        required: [true, 'Number of copies is required'],
        min: [0, 'Number of copies cannot be negative']
    },
    availableCopies: {
        type: Number,
        min: [0, 'Available copies cannot be negative']
    }
}, {
    timestamps: true
});

// Set availableCopies equal to numberOfCopies on creation
bookSchema.pre('save', function () {
    if (this.isNew) {
        this.availableCopies = this.numberOfCopies;
    }
});

// Indexes for efficient querying
bookSchema.index({ genre: 1 });
bookSchema.index({ author: 1 });
bookSchema.index({ title: 'text', author: 'text' });

module.exports = mongoose.model('Book', bookSchema);
