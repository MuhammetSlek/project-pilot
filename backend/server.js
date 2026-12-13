require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const projectsRoutes = require('./routes/projects');
const aiRoutes = require('./routes/ai');
const authRoutes = require('./routes/auth');
const { isMockMode } = require('./services/aiService');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const port = process.env.PORT || 4000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add it to backend/.env (see .env.example).');
  process.exit(1);
}

// Middleware to parse JSON requests
app.use(express.json());

// Reads the HttpOnly auth cookie set on login and register.
app.use(cookieParser());

// Middleware to log requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/ai', aiRoutes);

// 404 + error handling
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB, then start the server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      console.log(`AI mode: ${isMockMode() ? 'mock (no provider calls)' : 'groq'}`);
    });
  })
  .catch((error) => {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  });
