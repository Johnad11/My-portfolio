const express = require('express');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies
app.use(express.json());

// Serve static files from the 'public' directory
app.use(express.static('public'));

// API Endpoint to proxy requests to Gemini API
app.post('/api/generate-breakdown', async (req, res) => {
    const { projectIdea } = req.body;
    if (!projectIdea || !projectIdea.trim()) {
        return res.status(400).json({ error: 'Project idea is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const systemPrompt = `You are an expert Project Manager. Your task is to take a project idea and break it down into a structured, high-level plan.
    Provide:
    1.  **Project Title**: A clear, concise title.
    2.  **Project Phases**: Break the project into logical phases (e.g., Discovery, Planning, Execution, Launch).
    3.  **Key Tasks**: List 2-4 critical tasks under each phase.
    4.  **Potential Risks**: Identify 2-3 potential risks with brief mitigation suggestions.
    
    Format the entire output in clean markdown. Use headings for each section.`;

    const payload = {
        systemInstruction: {
            parts: [{ text: systemPrompt }]
        },
        contents: [{
            parts: [{ text: `Project Idea: "${projectIdea}"` }]
        }],
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(`Gemini API responded with status ${response.status}: ${errorDetails}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (text) {
            res.json({ text });
        } else {
            res.status(500).json({ error: 'No content received from Gemini API.' });
        }
    } catch (error) {
        console.error('Error calling Gemini API:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
