var express = require('express');
var router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');

// categories and locations
const categories = [
  'Science', 'Technology', 'Engineering', 'Mathematics',
  'Arts', 'Literature', 'History', 'Geography',
  'Philosophy', 'Psychology', 'Sociology', 'Economics',
  'Business', 'Law', 'Medicine', 'Health',
  'Education', 'Politics', 'Religion', 'Environment'
];

const locations = [
  'Shelf A1', 'Shelf A2', 'Shelf A3',
  'Shelf B1', 'Shelf B2', 'Shelf B3',
  'Shelf C1', 'Shelf C2', 'Shelf C3'
];

/* GET home page. */
router.get('/', async (req, res, next) => {
  try {
    const db = await connectToDB();
    
    // for carousel
    const highlightedBooks = await db.collection('books')
      .find({ isHighlighted: true })
      .limit(6)
      .toArray();
    
    // New books
    const latestBooks = await db.collection('books')
      .find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();
    
    // Trending books
    const trendingBooks = await db.collection('books')
      .find({})
      .sort({ updatedAt: -1 })
      .limit(6)
      .toArray();
    
    // Hot books
    const hotBooks = await db.collection('books')
      .aggregate([{ $sample: { size: 6 } }])
      .limit(6)
      .toArray();
    
    res.render('index', {
      title: 'Borrow books!',
      highlightedBooks,
      latestBooks,
      trendingBooks,
      hotBooks
    });
  } catch (error) {
    next(error);
  }
});

/* Show all books with pagination */
router.get('/books', async (req, res, next) => {
  try {
    const db = await connectToDB();
    
    // Get pagination parameters
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.perPage) || 6;
    const skip = (page - 1) * perPage;
    
    // Build search query
    const searchQuery = {};
    
    // Add search term filter
    if (req.query.search) {
      searchQuery.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { author: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    // Add category filter
    if (req.query.category) {
      searchQuery.category = req.query.category;
    }
    
    // Add location filter
    if (req.query.location) {
      searchQuery.location = req.query.location;
    }
    
    // Get total count of books (with filters)
    const total = await db.collection('books').countDocuments(searchQuery);
    
    // Get books for current page
    const books = await db.collection('books')
      .find(searchQuery)
      .skip(skip)
      .limit(perPage)
      .toArray();
    
    // Calculate pagination info
    const totalPages = Math.ceil(total / perPage);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;
    
    // Prepare filters object
    const filters = {
      search: req.query.search || '',
      category: req.query.category || '',
      location: req.query.location || ''
    };

    res.render('books', {
      title: 'All Books',
      books,
      categories,
      locations,
      pagination: {
        page,
        perPage,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage
      },
      filters
    });
  } catch (error) {
    next(error);
  }
});

/* Add new books */
router.get('/book/add', (req, res) => {
  res.render('book_add', {
    title: 'Add New Book',
    categories,
    locations
  });
});

/* Comfirm adding new book */
router.post('/book/add', async (req, res, next) => {
  try {
    const db = await connectToDB();
    const book = {
      ...req.body,
      isHighlighted: req.body.isHighlighted === 'on',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    await db.collection('books').insertOne(book);
    res.redirect('/books');
  } catch (error) {
    next(error);
  }
});

/* Edit a book */
router.get('/book/edit/:id', async (req, res, next) => {
  try {
    const db = await connectToDB();
    const book = await db.collection('books').findOne({ _id: new ObjectId(req.params.id) });
    if (!book) {
      return res.status(404).send('Book not found');
    }
    res.render('book_edit', {
      title: 'Edit Book',
      book,
      categories,
      locations
    });
  } catch (error) {
    next(error);
  }
});

/* Comfirm editing a book */
router.post('/book/edit/:id', async (req, res, next) => {
  try {
    const db = await connectToDB();
    const updatedBook = {
      ...req.body,
      isHighlighted: req.body.isHighlighted === 'on',
      updatedAt: new Date()
    };
    await db.collection('books').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: updatedBook }
    );
    res.redirect('/books');
  } catch (error) {
    next(error);
  }
});

/* Delete a book */
router.post('/book/delete/:id', async (req, res, next) => {
  try {
    const db = await connectToDB();
    await db.collection('books').deleteOne({ _id: new ObjectId(req.params.id) });
    res.redirect('/books');
  } catch (error) {
    next(error);
  }
});

/* Show book detail */
router.get('/book/detail/:id', async (req, res, next) => {
  try {
    const db = await connectToDB();
    const book = await db.collection('books').findOne({ _id: new ObjectId(req.params.id) });
    if (!book) {
      return res.status(404).send('Book not found');
    }
    res.render('book_detail', {
      title: book.title,
      book
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
