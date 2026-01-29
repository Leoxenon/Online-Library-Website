const express = require('express');
const router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');
const { authenticate, requireAdmin, requireAuth, generateToken } = require('../middleware/auth');

// Categories and locations constants
const CATEGORIES = [
    'Science', 'Technology', 'Engineering', 'Mathematics',
    'Arts', 'Literature', 'History', 'Geography',
    'Philosophy', 'Psychology', 'Sociology', 'Economics',
    'Business', 'Law', 'Medicine', 'Health',
    'Education', 'Politics', 'Religion', 'Environment'
];

const LOCATIONS = [
    'Shelf A1', 'Shelf A2', 'Shelf A3',
    'Shelf B1', 'Shelf B2', 'Shelf B3',
    'Shelf C1', 'Shelf C2', 'Shelf C3'
];

// User roles
const USER_ROLES = ['user', 'admin'];

// ==================== AUTHENTICATION ENDPOINTS ====================

// POST /api/auth/login - User login
router.post('/auth/login', async (req, res, next) => {
    try {
        const db = await connectToDB();

        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Email and password are required'
            });
        }

        // Find user by email
        const user = await db.collection('users').findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                error: 'Account is inactive. Please contact administrator.'
            });
        }

        // Verify password (plain text as per requirement)
        if (password !== user.password) {
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = generateToken(user);

        // Return token and user info (excluding password)
        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            success: true,
            token,
            user: userWithoutPassword
        });
    } catch (error) {
        next(error);
    }
});

// ==================== USER MANAGEMENT ENDPOINTS ====================

// Helper function for user data validation
function validateUserData(data, isUpdate = false) {
    const errors = [];

    if (!isUpdate || data.email !== undefined) {
        if (!data.email || typeof data.email !== 'string' || data.email.trim() === '') {
            errors.push('Email is required and must be a non-empty string');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            errors.push('Email must be a valid email address');
        }
    }

    if (!isUpdate && (data.password === undefined || data.password === '')) {
        errors.push('Password is required');
    }

    if (data.password !== undefined && data.password !== '') {
        if (typeof data.password !== 'string' || data.password.length < 6) {
            errors.push('Password must be at least 6 characters');
        }
    }

    if (data.role !== undefined && !USER_ROLES.includes(data.role)) {
        errors.push(`Role must be one of: ${USER_ROLES.join(', ')}`);
    }

    return errors;
}

// GET /api/users - Retrieve all users with pagination
router.get('/users', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Parse query parameters
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const keyword = req.query.keyword || '';
        const role = req.query.role || '';
        const sortBy = req.query.sortBy || 'createdAt';
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

        // Build search query
        const searchQuery = {};

        // Keyword search across multiple fields
        if (keyword) {
            searchQuery.$or = [
                { email: { $regex: keyword, $options: 'i' } },
                { firstName: { $regex: keyword, $options: 'i' } },
                { lastName: { $regex: keyword, $options: 'i' } }
            ];
        }

        // Role filter
        if (role) {
            searchQuery.role = role;
        }

        // Validate sortBy field
        const validSortFields = ['email', 'firstName', 'lastName', 'role', 'createdAt'];
        const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';

        // Get total count
        const total = await db.collection('users').countDocuments(searchQuery);

        // Get users with pagination (excluding passwords)
        const users = await db.collection('users')
            .find(searchQuery, { projection: { password: 0 } })
            .sort({ [sortField]: sortOrder })
            .skip(skip)
            .limit(limit)
            .toArray();

        // Calculate pagination info
        const totalPages = Math.ceil(total / limit);

        res.status(200).json({
            success: true,
            data: users,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/users/:id - Retrieve a specific user by ID
router.get('/users/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid user ID format'
            });
        }

        const user = await db.collection('users').findOne(
            { _id: new ObjectId(req.params.id) },
            { projection: { password: 0 } }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/users - Create a new user (used in init-db)
router.post('/users', async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate input data
        const errors = validateUserData(req.body);
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Check if email already exists
        const existingUser = await db.collection('users').findOne({
            email: req.body.email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'A user with this email already exists'
            });
        }

        // Create new user document
        const newUser = {
            email: req.body.email.toLowerCase().trim(),
            password: req.body.password, // Plain text as per requirement
            firstName: req.body.firstName || '',
            lastName: req.body.lastName || '',
            role: req.body.role || 'user',
            isActive: req.body.isActive !== undefined ? req.body.isActive : true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await db.collection('users').insertOne(newUser);

        // Remove password from response
        const { password: _, ...userWithoutPassword } = newUser;

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: {
                ...userWithoutPassword,
                _id: result.insertedId
            }
        });
    } catch (error) {
        next(error);
    }
});

// PUT /api/users/:id - Update user information
router.put('/users/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid user ID format'
            });
        }

        // Check if user exists
        const existingUser = await db.collection('users').findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Validate input data
        const errors = validateUserData(req.body, true);
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Check if email is being changed and if it already exists
        if (req.body.email && req.body.email.toLowerCase().trim() !== existingUser.email) {
            const duplicateUser = await db.collection('users').findOne({
                email: req.body.email.toLowerCase().trim(),
                _id: { $ne: new ObjectId(req.params.id) }
            });

            if (duplicateUser) {
                return res.status(400).json({
                    success: false,
                    error: 'A user with this email already exists'
                });
            }
        }

        // Build update object
        const updateData = {
            updatedAt: new Date()
        };

        // Only update fields that are provided
        if (req.body.email !== undefined) updateData.email = req.body.email.toLowerCase().trim();
        if (req.body.password !== undefined && req.body.password !== '') updateData.password = req.body.password;
        if (req.body.firstName !== undefined) updateData.firstName = req.body.firstName;
        if (req.body.lastName !== undefined) updateData.lastName = req.body.lastName;
        if (req.body.role !== undefined) updateData.role = req.body.role;
        if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive;

        // Update the user
        await db.collection('users').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: updateData }
        );

        // Get updated user (without password)
        const updatedUser = await db.collection('users').findOne(
            { _id: new ObjectId(req.params.id) },
            { projection: { password: 0 } }
        );

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: updatedUser
        });
    } catch (error) {
        next(error);
    }
});

// DELETE /api/users/:id - Delete a user
router.delete('/users/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid user ID format'
            });
        }

        // Check if user exists
        const existingUser = await db.collection('users').findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Prevent deleting own account
        if (existingUser._id.toString() === req.user.id) {
            return res.status(400).json({
                success: false,
                error: 'Cannot delete your own account'
            });
        }

        // Delete the user
        await db.collection('users').deleteOne({
            _id: new ObjectId(req.params.id)
        });

        // Also delete all borrowing records for this user
        await db.collection('borrowings').deleteMany({
            userId: new ObjectId(req.params.id)
        });

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            data: {
                id: req.params.id
            }
        });
    } catch (error) {
        next(error);
    }
});

// ==================== BOOKS ENDPOINTS ====================

// Helper function for input validation
function validateBookData(data, isUpdate = false) {
    const errors = [];

    if (!isUpdate || data.title !== undefined) {
        if (!data.title || typeof data.title !== 'string' || data.title.trim() === '') {
            errors.push('Title is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.description !== undefined) {
        if (!data.description || typeof data.description !== 'string' || data.description.trim() === '') {
            errors.push('Description is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.coverImage !== undefined) {
        if (!data.coverImage || typeof data.coverImage !== 'string' || data.coverImage.trim() === '') {
            errors.push('Cover image is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.author !== undefined) {
        if (!data.author || typeof data.author !== 'string' || data.author.trim() === '') {
            errors.push('Author is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.isbn !== undefined) {
        if (!data.isbn || typeof data.isbn !== 'string' || data.isbn.trim() === '') {
            errors.push('ISBN is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.publisher !== undefined) {
        if (!data.publisher || typeof data.publisher !== 'string' || data.publisher.trim() === '') {
            errors.push('Publisher is required and must be a non-empty string');
        }
    }

    if (!isUpdate || data.year !== undefined) {
        const year = parseInt(data.year);
        if (isNaN(year) || year < 1000 || year > new Date().getFullYear() + 1) {
            errors.push('Year must be a valid number between 1000 and current year + 1');
        }
    }

    if (!isUpdate || data.category !== undefined) {
        if (!data.category || !CATEGORIES.includes(data.category)) {
            errors.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
        }
    }

    if (!isUpdate || data.location !== undefined) {
        if (!data.location || !LOCATIONS.includes(data.location)) {
            errors.push(`Location must be one of: ${LOCATIONS.join(', ')}`);
        }
    }

    return errors;
}

// GET /api/books - Retrieve/search books with pagination
// Public endpoint - no authentication required
router.get('/books', async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Parse query parameters
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 6));
        const skip = (page - 1) * limit;

        const keyword = req.query.keyword || '';
        const category = req.query.category || '';
        const location = req.query.location || '';
        const sortBy = req.query.sortBy || 'createdAt';
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
        const isHighlighted = req.query.isHighlighted === 'true';

        // Build search query
        const searchQuery = {};

        // Keyword search across multiple fields
        if (keyword) {
            searchQuery.$or = [
                { title: { $regex: keyword, $options: 'i' } },
                { author: { $regex: keyword, $options: 'i' } },
                { isbn: { $regex: keyword, $options: 'i' } },
                { description: { $regex: keyword, $options: 'i' } }
            ];
        }

        // Category filter
        if (category) {
            searchQuery.category = category;
        }

        // Location filter
        if (location) {
            searchQuery.location = location;
        }

        // Highlighted filter
        if (isHighlighted) {
            searchQuery.isHighlighted = true;
        }

        // Validate sortBy field
        const validSortFields = ['title', 'author', 'year', 'createdAt', 'updatedAt'];
        const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';

        // Get total count
        const total = await db.collection('books').countDocuments(searchQuery);

        // Get books with pagination and sorting
        const books = await db.collection('books')
            .find(searchQuery)
            .sort({ [sortField]: sortOrder })
            .skip(skip)
            .limit(limit)
            .toArray();

        // Calculate pagination info
        const totalPages = Math.ceil(total / limit);

        res.status(200).json({
            success: true,
            data: books,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/:id - Retrieve a specific book by ID
// Public endpoint - no authentication required
router.get('/books/:id', async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const book = await db.collection('books').findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!book) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Increment view count
        await db.collection('books').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $inc: { viewCount: 1 } }
        );

        res.status(200).json({
            success: true,
            data: book
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/books - Create a new book
router.post('/books', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate input data
        const errors = validateBookData(req.body);
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Check if ISBN already exists
        const existingBook = await db.collection('books').findOne({
            isbn: req.body.isbn
        });

        if (existingBook) {
            return res.status(400).json({
                success: false,
                error: 'A book with this ISBN already exists'
            });
        }

        // Create new book document
        const newBook = {
            title: req.body.title.trim(),
            description: req.body.description.trim(),
            coverImage: req.body.coverImage.trim(),
            author: req.body.author.trim(),
            isbn: req.body.isbn.trim(),
            publisher: req.body.publisher.trim(),
            year: parseInt(req.body.year),
            category: req.body.category,
            location: req.body.location,
            isHighlighted: req.body.isHighlighted === true || req.body.isHighlighted === 'true',
            viewCount: 0,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await db.collection('books').insertOne(newBook);

        res.status(201).json({
            success: true,
            message: 'Book created successfully',
            data: {
                ...newBook,
                _id: result.insertedId
            }
        });
    } catch (error) {
        next(error);
    }
});

// PUT /api/books/:id - Update an existing book
router.put('/books/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        // Check if book exists
        const existingBook = await db.collection('books').findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!existingBook) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Validate input data
        const errors = validateBookData(req.body, true);
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Check if ISBN is being changed and if it already exists
        if (req.body.isbn && req.body.isbn !== existingBook.isbn) {
            const duplicateBook = await db.collection('books').findOne({
                isbn: req.body.isbn,
                _id: { $ne: new ObjectId(req.params.id) }
            });

            if (duplicateBook) {
                return res.status(400).json({
                    success: false,
                    error: 'A book with this ISBN already exists'
                });
            }
        }

        // Build update object
        const updateData = {
            updatedAt: new Date()
        };

        // Only update fields that are provided
        if (req.body.title !== undefined) updateData.title = req.body.title.trim();
        if (req.body.description !== undefined) updateData.description = req.body.description.trim();
        if (req.body.coverImage !== undefined) updateData.coverImage = req.body.coverImage.trim();
        if (req.body.author !== undefined) updateData.author = req.body.author.trim();
        if (req.body.isbn !== undefined) updateData.isbn = req.body.isbn.trim();
        if (req.body.publisher !== undefined) updateData.publisher = req.body.publisher.trim();
        if (req.body.year !== undefined) updateData.year = parseInt(req.body.year);
        if (req.body.category !== undefined) updateData.category = req.body.category;
        if (req.body.location !== undefined) updateData.location = req.body.location;
        if (req.body.isHighlighted !== undefined) {
            updateData.isHighlighted = req.body.isHighlighted === true || req.body.isHighlighted === 'true';
        }

        // Update the book
        await db.collection('books').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: updateData }
        );

        // Get updated book
        const updatedBook = await db.collection('books').findOne({
            _id: new ObjectId(req.params.id)
        });

        res.status(200).json({
            success: true,
            message: 'Book updated successfully',
            data: updatedBook
        });
    } catch (error) {
        next(error);
    }
});

// DELETE /api/books/:id - Delete a book
router.delete('/books/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        // Check if book exists
        const existingBook = await db.collection('books').findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!existingBook) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Delete the book
        await db.collection('books').deleteOne({
            _id: new ObjectId(req.params.id)
        });

        res.status(200).json({
            success: true,
            message: 'Book deleted successfully',
            data: {
                id: req.params.id
            }
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/books/:id/view - Increment view count
router.post('/books/:id/view', async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate ObjectId
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        // Check if book exists and increment viewCount
        const result = await db.collection('books').updateOne(
            { _id: new ObjectId(req.params.id) },
            { 
                $inc: { viewCount: 1 },
                $currentDate: { lastViewed: true }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Get the updated book data
        const updatedBook = await db.collection('books').findOne({
            _id: new ObjectId(req.params.id)
        });

        res.status(200).json({
            success: true,
            message: 'View count updated successfully',
            data: {
                viewCount: updatedBook.viewCount || 1
            }
        });
    } catch (error) {
        next(error);
    }
});

// ==================== BORROWING ENDPOINTS ====================

// POST /api/books/:id/borrow - Borrow a book
router.post('/books/:id/borrow', authenticate, requireAuth, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate book ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const bookId = new ObjectId(req.params.id);
        const userId = new ObjectId(req.user.id);

        // Check if book exists
        const book = await db.collection('books').findOne({ _id: bookId });
        if (!book) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Check if the book is currently borrowed by ANY user
        const activeBorrow = await db.collection('borrowings').findOne({
            bookId: bookId,
            status: 'active'
        });

        if (activeBorrow) {
            // Check if it's borrowed by the current user
            if (activeBorrow.userId.equals(userId)) {
                return res.status(400).json({
                    success: false,
                    error: 'You have already borrowed this book'
                });
            } else {
                // Book is borrowed by another user
                return res.status(400).json({
                    success: false,
                    error: 'This book is currently unavailable (borrowed by another user)'
                });
            }
        }

        // Calculate due date (14 days from now by default)
        const borrowDate = new Date();
        let dueDate;
        
        if (req.body.returnDate) {
            dueDate = new Date(req.body.returnDate);
            if (isNaN(dueDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid return date format'
                });
            }
        } else {
            dueDate = new Date(borrowDate.getTime() + 14 * 24 * 60 * 60 * 1000);
        }

        // Create borrowing record
        const borrowingRecord = {
            userId: userId,
            bookId: bookId,
            borrowDate: borrowDate,
            returnDate: null,
            dueDate: dueDate,
            comments: req.body.comments || '',
            status: 'active',
            createdAt: borrowDate,
            updatedAt: borrowDate
        };

        const result = await db.collection('borrowings').insertOne(borrowingRecord);

        // Return the borrowing record with book details
        const recordWithBook = await db.collection('borrowings').aggregate([
            { $match: { _id: result.insertedId } },
            { $lookup: {
                from: 'books',
                localField: 'bookId',
                foreignField: '_id',
                as: 'book'
            }},
            { $unwind: '$book' }
        ]).toArray();

        res.status(201).json({
            success: true,
            message: 'Book borrowed successfully',
            data: recordWithBook[0]
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/books/:id/return - Return a borrowed book
router.post('/books/:id/return', authenticate, requireAuth, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate book ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const bookId = new ObjectId(req.params.id);
        const userId = new ObjectId(req.user.id);

        // Find active borrowing record for this user and book
        const borrowingRecord = await db.collection('borrowings').findOne({
            userId: userId,
            bookId: bookId,
            status: 'active'
        });

        if (!borrowingRecord) {
            return res.status(400).json({
                success: false,
                error: 'You have not borrowed this book or it has already been returned'
            });
        }

        // Update borrowing record
        const returnDate = new Date();
        const updateData = {
            returnDate: returnDate,
            status: 'returned',
            updatedAt: returnDate
        };

        if (req.body.comments) {
            updateData.comments = req.body.comments;
        }

        await db.collection('borrowings').updateOne(
            { _id: borrowingRecord._id },
            { $set: updateData }
        );

        // Get updated record with book details
        const updatedRecord = await db.collection('borrowings').aggregate([
            { $match: { _id: borrowingRecord._id } },
            { $lookup: {
                from: 'books',
                localField: 'bookId',
                foreignField: '_id',
                as: 'book'
            }},
            { $unwind: '$book' }
        ]).toArray();

        res.status(200).json({
            success: true,
            message: 'Book returned successfully',
            data: updatedRecord[0]
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/:id/borrow-history - Get borrowing history for a book
router.get('/books/:id/borrow-history', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate book ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const bookId = new ObjectId(req.params.id);

        // Check if book exists
        const book = await db.collection('books').findOne({ _id: bookId });
        if (!book) {
            return res.status(404).json({
                success: false,
                error: 'Book not found'
            });
        }

        // Parse pagination parameters
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        // Get total count
        const total = await db.collection('borrowings').countDocuments({
            bookId: bookId
        });

        // Get borrowing history with user details
        const borrowings = await db.collection('borrowings').aggregate([
            { $match: { bookId: bookId } },
            { $lookup: {
                from: 'users',
                localField: 'userId',
                foreignField: '_id',
                as: 'user'
            }},
            { $unwind: '$user' },
            { $project: {
                'user.password': 0
            }},
            { $sort: { borrowDate: -1 } },
            { $skip: skip },
            { $limit: limit }
        ]).toArray();

        // Calculate pagination info
        const totalPages = Math.ceil(total / limit);

        res.status(200).json({
            success: true,
            data: borrowings,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/:id/availability - Check if a book is available for borrowing (Public for authenticated users)
router.get('/books/:id/availability', authenticate, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate book ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const bookId = new ObjectId(req.params.id);

        // Check if there's an active borrowing record
        const activeBorrowing = await db.collection('borrowings').findOne({
            bookId: bookId,
            status: 'active'
        });

        res.status(200).json({
            success: true,
            data: {
                isAvailable: !activeBorrowing,
                isBorrowed: !!activeBorrowing
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/:id/current-borrower - Get current borrower info (Admin only)
router.get('/books/:id/current-borrower', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate book ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const bookId = new ObjectId(req.params.id);

        // Find active borrowing record for this book
        const borrowing = await db.collection('borrowings').aggregate([
            { $match: { bookId: bookId, status: 'active' } },
            { $lookup: {
                from: 'users',
                localField: 'userId',
                foreignField: '_id',
                as: 'user'
            }},
            { $unwind: '$user' },
            { $project: {
                'user.password': 0
            }}
        ]).toArray();

        res.status(200).json({
            success: true,
            data: borrowing[0] || null
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/users/:id/borrowings - Get user's borrowing records
router.get('/users/:id/borrowings', authenticate, async (req, res, next) => {
    try {
        const db = await connectToDB();

        // Validate user ID
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid user ID format'
            });
        }

        const userId = new ObjectId(req.params.id);

        // Only allow users to see their own borrowings, unless they're admin
        if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
            return res.status(403).json({
                success: false,
                error: 'Access forbidden. You can only view your own borrowing records.'
            });
        }

        // Parse query parameters
        const status = req.query.status; // 'active' or 'returned'
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        // Build query
        const query = { userId: userId };
        if (status && ['active', 'returned'].includes(status)) {
            query.status = status;
        }

        // Get total count
        const total = await db.collection('borrowings').countDocuments(query);

        // Get borrowings with book details
        const borrowings = await db.collection('borrowings').aggregate([
            { $match: query },
            { $lookup: {
                from: 'books',
                localField: 'bookId',
                foreignField: '_id',
                as: 'book'
            }},
            { $unwind: '$book' },
            { $sort: { borrowDate: -1 } },
            { $skip: skip },
            { $limit: limit }
        ]).toArray();

        // Calculate pagination info
        const totalPages = Math.ceil(total / limit);

        res.status(200).json({
            success: true,
            data: borrowings,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/trending - Get trending books (recently borrowed)
// Public endpoint - no authentication required
router.get('/trending', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const limit = Math.min(parseInt(req.query.limit) || 6, 20);

        const trendingBooks = await db.collection('borrowings').aggregate([
            { $match: { status: 'active' } },
            { $sort: { borrowDate: -1 } },
            { $group: {
                _id: '$bookId',
                lastBorrowDate: { $first: '$borrowDate' }
            }},
            { $sort: { lastBorrowDate: -1 } },
            { $limit: limit },
            { $lookup: {
                from: 'books',
                localField: '_id',
                foreignField: '_id',
                as: 'book'
            }},
            { $unwind: '$book' },
            { $replaceRoot: { newRoot: '$book' } }
        ]).toArray();

        res.status(200).json({
            success: true,
            data: trendingBooks
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/books/hot - Get hot books (most borrowed)
// Public endpoint - no authentication required
router.get('/hot', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const limit = Math.min(parseInt(req.query.limit) || 6, 20);

        const hotBooks = await db.collection('borrowings').aggregate([
            { $group: {
                _id: '$bookId',
                borrowCount: { $sum: 1 }
            }},
            { $sort: { borrowCount: -1 } },
            { $limit: limit },
            { $lookup: {
                from: 'books',
                localField: '_id',
                foreignField: '_id',
                as: 'book'
            }},
            { $unwind: '$book' },
            { $replaceRoot: { newRoot: '$book' } }
        ]).toArray();

        res.status(200).json({
            success: true,
            data: hotBooks
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
