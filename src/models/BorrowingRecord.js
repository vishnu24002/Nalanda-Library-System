const mongoose = require('mongoose');

const borrowingRecordSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User reference is required']
    },
    book: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: [true, 'Book reference is required']
    },
    borrowDate: {
        type: Date,
        default: Date.now
    },
    dueDate: {
        type: Date,
        required: true
    },
    returnDate: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ['borrowed', 'returned'],
        default: 'borrowed'
    }
}, {
    timestamps: true
});

// Set default due date to 14 days from borrow date
borrowingRecordSchema.pre('save', function () {
    if (this.isNew && !this.dueDate) {
        this.dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    }
});

// Indexes for aggregation queries
borrowingRecordSchema.index({ user: 1, status: 1 });
borrowingRecordSchema.index({ book: 1, status: 1 });
borrowingRecordSchema.index({ borrowDate: -1 });

module.exports = mongoose.model('BorrowingRecord', borrowingRecordSchema);
