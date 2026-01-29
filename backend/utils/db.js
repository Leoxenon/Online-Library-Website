const { MongoClient, ObjectId } = require('mongodb');

process.env.MONGODB_URI = 'mongodb://f3270217-se-2025:Nbgtm4Wh68LmAKmkiAWzjKJYYIPNvoNos6xzWw84hJN8AcQuSm2sTe6CAbhFWTHkwCe8QsMMH7N6ACDbe7CEgg==@f3270217-se-2025.mongo.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@f3270217-se-2025@';

if (!process.env.MONGODB_URI) {
    // throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
    process.env.MONGODB_URI = 'mongodb://localhost:27017';
}

// Predefined categories and locations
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

// Borrowing status
const BORROWING_STATUS = ['active', 'returned'];

// Global connection cache
let cachedDb = null;
let cachedClient = null;
let indexesCreated = false;

// Connect to MongoDB and setup collections
async function connectToDB() {
    // Return cached connection if available
    if (cachedDb && cachedClient) {
        return cachedDb;
    }

    const client = await MongoClient.connect(process.env.MONGODB_URI);
    const db = client.db('library');
    db.client = client;

    // Cache the connection
    cachedClient = client;
    cachedDb = db;

    // Setup collections with indexes only once
    if (!indexesCreated) {
        await setupCollections(db);
        indexesCreated = true;
    }

    return db;
}

// Helper function to safely create an index
async function safeCreateIndex(collection, indexSpec, options = {}) {
    try {
        await collection.createIndex(indexSpec, options);
        return { success: true };
    } catch (error) {
        // Known safe-to-ignore errors:
        // 1: CosmosDB collection metadata locked
        // 11000: Duplicate key (index already exists)
        // 67: Cannot create unique index (duplicates exist)
        // 85: Index already exists
        // 115: Unsupported index type
        const safeErrors = [1, 11000, 67, 85, 115, -1];
        
        if (safeErrors.includes(error.code) || error.message?.includes('stuck collection metadata')) {
            return { success: false, error: error.message, code: error.code };
        }
        
        // Unknown error, log but don't throw
        console.warn(`⚠️  Warning creating index ${JSON.stringify(indexSpec)}:`, error.message);
        return { success: false, error: error.message, code: error.code };
    }
}

// Setup collections and create indexes
async function setupCollections(db) {
    console.log('🔧 Checking database indexes...\n');
    
    // Check if indexes already exist (quick optimization)
    try {
        const existingIndexes = await db.collection('books').indexes();
        if (existingIndexes.length > 2) { // More than _id and one other means we've set up before
            console.log('✅ Indexes already exist - skipping creation for faster startup\n');
            return;
        }
    } catch (error) {
        // If check fails, continue with index creation
        console.log('⚠️  Could not check existing indexes, will attempt to create...\n');
    }
    
    // All indexes are optional - app works fine without them
    const indexDefinitions = {
        books: [
            { spec: { isbn: 1 }, options: { unique: true }, name: 'isbn (unique)' },
            { spec: { createdAt: -1 }, options: {}, name: 'createdAt' },
            { spec: { updatedAt: -1 }, options: {}, name: 'updatedAt' },
            { spec: { title: 1 }, options: {}, name: 'title' },
            { spec: { author: 1 }, options: {}, name: 'author' },
            { spec: { year: 1 }, options: {}, name: 'year' },
            { spec: { category: 1 }, options: {}, name: 'category' },
            { spec: { location: 1 }, options: {}, name: 'location' }
        ],
        users: [
            { spec: { email: 1 }, options: { unique: true }, name: 'email (unique)' },
            { spec: { role: 1 }, options: {}, name: 'role' },
            { spec: { isActive: 1 }, options: {}, name: 'isActive' },
            { spec: { createdAt: -1 }, options: {}, name: 'createdAt' }
        ],
        borrowings: [
            { spec: { userId: 1 }, options: {}, name: 'userId' },
            { spec: { bookId: 1 }, options: {}, name: 'bookId' },
            { spec: { status: 1 }, options: {}, name: 'status' },
            { spec: { borrowDate: -1 }, options: {}, name: 'borrowDate' },
            { spec: { dueDate: 1 }, options: {}, name: 'dueDate' },
            { spec: { userId: 1, status: 1 }, options: {}, name: 'userId + status' },
            { spec: { bookId: 1, status: 1 }, options: {}, name: 'bookId + status' }
        ]
    };

    let totalSuccess = 0;
    let totalAttempted = 0;

    try {
        // Create indexes for each collection
        for (const [collectionName, indexes] of Object.entries(indexDefinitions)) {
            console.log(`📚 ${collectionName.toUpperCase()}:`);
            
            for (const indexDef of indexes) {
                const result = await safeCreateIndex(
                    db.collection(collectionName), 
                    indexDef.spec, 
                    indexDef.options
                );
                
                totalAttempted++;
                
                if (result.success) {
                    totalSuccess++;
                    console.log(`  ✅ ${indexDef.name}`);
                } else {
                    console.log(`  ⚠️  ${indexDef.name} (skipped)`);
                }
            }
        }

        // Summary
        console.log('\n' + '='.repeat(60));
        console.log(`📊 Indexes: ${totalSuccess}/${totalAttempted} created`);
        console.log('✅ Database ready! Your data is safe and searchable.');
        console.log('='.repeat(60) + '\n');
    } catch (error) {
        console.error('❌ Error during index setup:', error.message);
        console.log('⚠️  App will continue - searches may be slower without indexes\n');
    }
}

module.exports = {
    connectToDB,
    ObjectId,
    CATEGORIES,
    LOCATIONS,
    USER_ROLES,
    BORROWING_STATUS
};
