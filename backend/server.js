const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/users', require('./routes/users'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'QuickBite API running 🍔' }));

const PORT = process.env.PORT || 5000;
let memoryServer = null;

// USE_MEMORY_DB=true (or no MONGO_URI at all) starts a throwaway in-memory MongoDB
// and fills it with demo data, so the app runs without installing a database.
const connectDB = async () => {
  const useMemoryDb = process.env.USE_MEMORY_DB === 'true' || !process.env.MONGO_URI;

  if (useMemoryDb) {
    console.log('Using an in-memory MongoDB with demo data...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    await require('./seed')();
  } else {
    await mongoose.connect(process.env.MONGO_URI);
  }
  console.log('✅ MongoDB connected');
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
};

// Start the server only when run directly, so tests can import the app.
if (require.main === module) {
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`)))
    .catch((err) => {
      console.error('MongoDB connection error:', err.message);
      console.error('Tip: set USE_MEMORY_DB=true in backend/.env to run with the built-in demo database.');
      process.exit(1);
    });
}

module.exports = { app, connectDB, disconnectDB };
