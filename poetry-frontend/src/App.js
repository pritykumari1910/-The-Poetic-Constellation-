import React, { useState, useEffect, useMemo } from 'react';
import './App.css'

const API_BASE_URL = 'http://localhost:5000/api/poetry';
const POEM_TYPES = ['All', 'Poetry', 'Shayari'];

// 🌟 SUPPORTED_LANGUAGES Definition 🌟
const SUPPORTED_LANGUAGES = [
    { name: 'English', dir: 'ltr' },
    { name: 'Hindi', dir: 'ltr' }, 
    // NOTE: RTL languages like Arabic or Urdu would need 'rtl'
];

/**
 * Gets the writing direction (ltr or rtl) for a given language name.
 * @param {string} langName 
 * @returns {string} 'rtl' or 'ltr'
 */
const getDirection = (langName) => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.name === langName);
    return lang ? lang.dir : 'ltr'; 
};

// Component for the Poetry Card
const PoemCard = ({ poem, onDelete, onEditStart }) => {
    const cardClass = poem.language.toLowerCase();
    const textLang = poem.textLanguage || 'English'; 
    
    return (
        <article className={`poem-card ${cardClass}`}>
            <header className="card-header">
                <h3>{poem.title}</h3>
                <div className="card-tags">
                    <span className={`type-tag ${cardClass}`}>
                        {poem.language}
                    </span>
                    <span className={`lang-tag lang-${textLang.toLowerCase()}`}>
                        {textLang}
                    </span>
                </div>
            </header>
            
            <pre 
                className="content" 
                dir={getDirection(textLang)} // ⬅️ Ensures Hindi text is LTR
                data-language={textLang}
            >
                {poem.content}
            </pre>
            
            <footer>
                <p>— By <strong>{poem.author || 'Unknown'}</strong> on {new Date(poem.date).toLocaleDateString()}</p>
                
                <div className="action-buttons">
                    <button 
                        onClick={() => onEditStart(poem)} 
                        className="edit-button"
                    >
                        Edit
                    </button>
                    <button 
                        onClick={() => onDelete(poem._id)} 
                        className="delete-button"
                    >
                        Delete
                    </button>
                </div>
            </footer>
        </article>
    );
};


// Main Application Component
function App() {
    const [poetryList, setPoetryList] = useState([]);
    
    // Submission Form State
    const [title, setTitle] = useState('');
    const [author, setAuthor] = useState('');
    const [content, setContent] = useState('');
    const [language, setLanguage] = useState(''); 
    const [inputLanguage, setInputLanguage] = useState('English'); // ⬅️ New State for content language
    
    // Filtering State
    const [selectedType, setSelectedType] = useState('All'); 
    
    // Editing State
    const [isEditing, setIsEditing] = useState(null); 
    const [editingForm, setEditingForm] = useState({ 
        title: '', 
        author: '', 
        content: '', 
        language: '', 
        textLanguage: 'English' 
    });

    const [message, setMessage] = useState(null); 

    const customConfirm = (messageText) => {
        const result = window.prompt(`Type 'DELETE' to confirm: ${messageText}`);
        return result && result.toUpperCase() === 'DELETE';
    };

    // 🌟 Simulated Translation Function 🌟
    const simulateTranslation = (text, targetLang) => {
        // In a real application, you would make an API call here 
        // to a service like Google Translate, DeepL, etc.
        if (targetLang === 'Hindi') {
            // This is a dummy translation for demonstration.
            if (text.toLowerCase().includes('hello')) return 'नमस्ते दुनिया';
            if (text.toLowerCase().includes('write your verse')) return 'अपनी कविता यहाँ लिखें';
            
            // Fallback for any other English content
            return `[Translated to Hindi: ${text}]`; 
        }
        // Assuming current content is already in targetLang or targetLang is English
        return text; 
    };

    // --- Data & API Handlers ---

    const fetchPoetry = async () => {
        try {
            const response = await fetch(API_BASE_URL);
            const data = await response.json();
            setPoetryList(data);
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to load poetry. Ensure the Express server is running.' });
        }
    };

    useEffect(() => {
        fetchPoetry();
    }, []);
    
    useEffect(() => {
        if (isEditing) {
            const editSection = document.getElementById('edit-section');
            if (editSection) {
                editSection.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [isEditing]);

    // 🌟 Handler for submission form's input language (includes translation logic) 🌟
    const handleInputLanguageChange = (e) => {
        const newLang = e.target.value;
        const prevLang = inputLanguage; // Capture previous language
        setInputLanguage(newLang);
        
        // If the switch is from English to Hindi, simulate translation
        if (newLang === 'Hindi' && content.trim() !== '' && prevLang === 'English') {
            setMessage({ type: 'info', text: 'Translating content to Hindi...' });
            
            // Simulate delay for API call
            const translatedContent = simulateTranslation(content, 'Hindi'); 
            
            setTimeout(() => {
                setContent(translatedContent);
                setMessage({ type: 'success', text: 'Content translated. Please review and publish.' });
            }, 500); 
        } else {
             // Clear message if switching to English or if content is empty
            setMessage(null);
        }
    };
    
    // ... (rest of the functions remain the same) ...
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (!title || !content || !language) {
            return setMessage({ type: 'error', text: 'Title, content, and type must be filled.' });
        }

        try {
            const response = await fetch(API_BASE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // ⬅️ Sending inputLanguage as textLanguage to the API 
                body: JSON.stringify({ title, author, content, language, textLanguage: inputLanguage }),
            });

            if (response.ok) {
                await fetchPoetry(); 
                setMessage({ type: 'success', text: 'Poetry successfully published!' });
                setTitle(''); setAuthor(''); setContent(''); setLanguage('');
            } else {
                const errorData = await response.json();
                setMessage({ type: 'error', text: errorData.message || 'Failed to post poetry.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network connection failed.' });
        }
    };

    const handleDelete = async (id) => {
        if (!customConfirm('Are you sure you want to permanently delete this verse?')) return;
        
        setMessage(null);

        try {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setPoetryList(poetryList.filter(poem => poem._id !== id)); 
                setMessage({ type: 'success', text: 'Verse removed successfully.' });
            } else {
                const errorData = await response.json();
                setMessage({ type: 'error', text: errorData.message || 'Failed to delete.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network connection failed during deletion.' });
        }
    };

    const handleEditStart = (poem) => {
        setIsEditing(poem._id);
        setEditingForm({
            title: poem.title,
            author: poem.author || '',
            content: poem.content,
            language: poem.language,
            textLanguage: poem.textLanguage || 'English' 
        });
        setMessage(null);
    };
    
    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (!editingForm.title || !editingForm.content || !editingForm.language || !editingForm.textLanguage) {
            return setMessage({ type: 'error', text: 'All required fields must be filled for update.' });
        }

        try {
            const response = await fetch(`${API_BASE_URL}/${isEditing}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingForm),
            });

            if (response.ok) {
                await fetchPoetry(); 
                setMessage({ type: 'success', text: 'Verse updated successfully!' });
                setIsEditing(null); 
            } else {
                const errorData = await response.json();
                setMessage({ type: 'error', text: errorData.message || 'Failed to update verse.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network connection failed during update.' });
        }
    };

    const filteredPoetry = useMemo(() => {
        if (selectedType === 'All') {
            return poetryList;
        }
        return poetryList.filter(poem => poem.language === selectedType);
    }, [poetryList, selectedType]);


    // --- Render Logic ---

    // 🌟 Dynamic Placeholder and Direction 🌟
    const contentPlaceholder = inputLanguage === 'Hindi' 
        ? "**अपनी कविता या शायरी यहाँ हिन्दी में लिखें...**" // Hindi Placeholder
        : `Write your verse in ${inputLanguage}...`;
        
    const contentDir = getDirection(inputLanguage);


    return (
        <div className="App">
            {/* CORRECTED: Added the 'leaf-fall' class for animation container */}
          <div className="leaf-fall">
            {Array.from({ length: 15 }).map((_, i) => (
              <div
                key={i}
                className="leaf"
                style={{
                  '--leaf-left': `${Math.random() * 100}%`,
                  '--fall-duration': `${8 + Math.random() * 7}s`,
                  '--fall-delay': `${Math.random() * 5}s`,
                  '--leaf-size': `${0.8 + Math.random() * 1.2}rem`,
                }}
              >
                {['🍁', '🍂', '🍃'][Math.floor(Math.random() * 3)]}
              </div>
            ))}
        </div>


            <div className="content">
                <h1>🍂 Welcome to My Poetry Website 🦉</h1>
                <p>Feel the rhythm of words dancing with the falling leaves.</p>
            </div>

            <main>
                {/* Conditional Edit Section */}
                {isEditing && (
                    <section id="edit-section" className="edit-mode-section">
                        <h2>📝 Edit Verse ID: {isEditing}</h2>
                        
                        {message && (
                            <p className={`${message.type}-message`}>
                                {message.type === 'success' ? '✨ ' : '🚨 '} {message.text}
                            </p>
                        )}
                        
                        <form onSubmit={handleEditSubmit} className="submission-form edit-form">
                            <div className="input-group">
                                <input type="text" placeholder=" " required
                                    value={editingForm.title} onChange={(e) => setEditingForm({...editingForm, title: e.target.value})} />
                                <label>Title</label>
                            </div>
                            <div className="input-group">
                                <input type="text" placeholder=" "
                                    value={editingForm.author} onChange={(e) => setEditingForm({...editingForm, author: e.target.value})} />
                                <label>Author (Optional)</label>
                            </div>

                            <div className="input-group">
                                <select required
                                    value={editingForm.textLanguage} 
                                    onChange={(e) => setEditingForm({...editingForm, textLanguage: e.target.value})}>
                                    <option value="">Select Language</option>
                                    {SUPPORTED_LANGUAGES.map(lang => (
                                        <option key={lang.name} value={lang.name}>{lang.name}</option>
                                    ))}
                                </select>
                                <label>Text Language</label>
                            </div>

                            <div className="input-group">
                                <select required
                                    value={editingForm.language} onChange={(e) => setEditingForm({...editingForm, language: e.target.value})}>
                                    <option value="">Select Type (Required)</option>
                                    <option value="Poetry">Poetry</option>
                                    <option value="Shayari">Shayari</option>
                                </select>
                                <label>Verse Type</label>
                            </div>
                            
                            <div className="input-group full-width">
                                <textarea placeholder=" " rows="6" required
                                    value={editingForm.content} 
                                    onChange={(e) => setEditingForm({...editingForm, content: e.target.value})}
                                    dir={getDirection(editingForm.textLanguage)} 
                                    data-language={editingForm.textLanguage}
                                ></textarea>
                                <label>Edit content ({editingForm.textLanguage})...</label>
                            </div>
                            
                            
                            <button type="submit" className="save-button">Save Changes</button>
                            <button type="button" onClick={() => setIsEditing(null)} className="cancel-button">Cancel</button>
                        </form>
                    </section>
                )}
                
                {/* Conditional Submission Section (only visible when not editing) */}
                {!isEditing && (
                    <section id="submission-section">
                        <h2>Contribute Your Verse</h2>
                        
                        <div className="language-selector-container">
                            <p>Select Input Language:</p>
                            <div className="input-group">
                                <select 
                                    value={inputLanguage} 
                                    // 🌟 MODIFIED: Use the new handler for translation/direction 🌟
                                    onChange={handleInputLanguageChange}
                                >
                                    <option value="">Select Language</option>
                                    {SUPPORTED_LANGUAGES.map(lang => (
                                        <option key={lang.name} value={lang.name}>{lang.name}</option>
                                    ))}
                                </select>
                                <label>Text Language</label>
                            </div>
                        </div>

                        {message && (
                            <p className={`${message.type}-message`}>
                                {message.type === 'success' ? '✨ ' : '🚨 '} {message.text}
                            </p>
                        )}

                        <form onSubmit={handleSubmit} className="submission-form">
                            
                            <div className="input-group">
                                <input type="text" name="title" placeholder=" " required
                                    value={title} onChange={(e) => setTitle(e.target.value)} />
                                <label>Title</label>
                            </div>
                            <div className="input-group">
                                <input type="text" name="author" placeholder=" "
                                    value={author} onChange={(e) => setAuthor(e.target.value)} />
                                <label>Author (Optional)</label>
                            </div>
                            <div className="input-group full-width">
                                <textarea name="content" placeholder=" " rows="6" required
                                    value={content} 
                                    onChange={(e) => setContent(e.target.value)}
                                    dir={contentDir} // ⬅️ Sets LTR for Hindi input
                                    data-language={inputLanguage}
                                ></textarea>
                                <label>{contentPlaceholder}</label> {/* ⬅️ Dynamic Hindi Placeholder */}
                            </div>
                            <div className="input-group full-width">
                                <select name="language" required
                                    value={language} onChange={(e) => setLanguage(e.target.value)}>
                                    <option value="">Select Type (Required)</option>
                                    <option value="Poetry">Poetry</option>
                                    <option value="Shayari">Shayari</option>
                                </select>
                                <label>Verse Type</label>
                            </div>
                            
                            <button type="submit">Publish Verse in {inputLanguage}</button>
                        </form>
                    </section>
                )}

                <div className="separator-line"></div>

                {/* Display Section */}
                <section id="display-section">
                    <div className="display-header">
                                <h2>Recent Verses</h2>
                                <div className="filter-tabs">
                                    {POEM_TYPES.map(type => (
                                        <button 
                                            key={type} 
                                            className={selectedType === type ? 'active' : ''}
                                            onClick={() => setSelectedType(type)}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                    </div>
                    
                    <div className="poetry-grid">
                        {filteredPoetry.length === 0 ? (
                            <p className="no-results">
                                {poetryList.length === 0 
                                    ? "Be the first to post a verse!" 
                                    : `No ${selectedType.toLowerCase()} found.`}
                            </p>
                        ) : (
                            filteredPoetry.map(poem => (
                                <PoemCard 
                                    key={poem._id} 
                                    poem={poem} 
                                    onDelete={handleDelete}
                                    onEditStart={handleEditStart} 
                                />
                            ))
                        )}
                    </div>
                </section>
            </main>

            <footer>
                <p>&copy; {new Date().getFullYear()} The Poetic Constellation. | Powered by MERN.</p>
            </footer>
        </div>
    );
}

export default App;