const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); 

const app = express();
const PORT = 5000; 
const MONGO_URI = 'mongodb://localhost:27017/poetryDB'; 

// --- 1. Middleware Setup ---
app.use(cors()); 
app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));

// --- 2. Database Connection ---
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully!'))
  .catch(err => console.error('MongoDB connection error:', err));

// --- 3. Mongoose Schema and Model (UPDATED) ---
const PoetrySchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, default: 'Anonymous' },
  content: { type: String, required: true },
  // This is the poem TYPE (Poetry/Shayari)
  language: { type: String, enum: ['Poetry', 'Shayari'], required: true },
  // This is the actual text language (English/Hindi)
  textLanguage: { type: String, enum: ['English', 'Hindi'], default: 'English' },
  date: { type: Date, default: Date.now }
});

const Poem = mongoose.model('Poem', PoetrySchema);

// --- 4. API Routes ---

// GET /api/poetry - Get all poetry/Shayari
app.get('/api/poetry', async (req, res) => {
  try {
    const allPoetry = await Poem.find().sort({ date: -1 });
    res.json(allPoetry); 
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch poetry.' });
  }
});

// POST /api/poetry - Add new poetry (UPDATED)
app.post('/api/poetry', async (req, res) => {
  // Destructure the new field
  const { title, author, content, language, textLanguage } = req.body;
  
  if (!title || !content || !language || !textLanguage) {
      return res.status(400).json({ message: 'Missing required fields: title, content, type, or text language.' });
  }

  const newPoem = new Poem({
    title,
    author: author || 'Anonymous',
    content,
    language,
    textLanguage // Store the text language
  });

  try {
    const savedPoem = await newPoem.save();
    res.status(201).json(savedPoem); 
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save the poetry due to a server error.' });
  }
});

// PUT /api/poetry/:id - Update an existing poem (UPDATED)
app.put('/api/poetry/:id', async (req, res) => {
    const poemId = req.params.id;
    // Destructure the new field
    const { title, author, content, language, textLanguage } = req.body;

    if (!title || !content || !language || !textLanguage) {
        return res.status(400).json({ message: 'Missing required update fields.' });
    }

    try {
        const updatedPoem = await Poem.findByIdAndUpdate(
            poemId,
            // Include textLanguage in the update object
            { title, author, content, language, textLanguage },
            { new: true, runValidators: true } 
        );

        if (updatedPoem) {
            res.json(updatedPoem);
        } else {
            res.status(404).json({ message: 'Poetry not found for update.' });
        }
    } catch (err) {
        console.error("Error updating poem:", err);
        res.status(500).json({ message: 'Invalid ID or database error during update.' });
    }
});

// DELETE /api/poetry/:id - Handle deletion of a poem
app.delete('/api/poetry/:id', async (req, res) => {
    const poemId = req.params.id;

    try {
        const result = await Poem.findByIdAndDelete(poemId);
        
        if (result) {
            res.json({ message: 'Poetry successfully deleted!', id: poemId });
        } else {
            res.status(404).json({ message: 'Poetry not found.' });
        }
    } catch (err) {
        console.error("Error deleting poem:", err);
        res.status(500).json({ message: 'Invalid ID format or database error.' });
    }
});

// --- 5. Start Server ---
app.listen(PORT, () => {
  console.log(`API Server running on http://localhost:${PORT}`);
});