const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// 'public' folder ko static files ke liye set kar rahe hain
app.use(express.static(path.join(__dirname, '..', 'public')));

// Browser jab data mangega, toh hum apni JSON file bhejenge
app.get('/api/notes', (req, res) => {
    // Check karo ki tumhari final file ka naam kya hai (final-summary-data.json ya final-upsc-notes.json)
    const jsonPath = path.join(__dirname, '..', 'final-summary-data.json'); 
    
    if (fs.existsSync(jsonPath)) {
        const data = fs.readFileSync(jsonPath, 'utf8');
        res.setHeader('Content-Type', 'application/json');
        res.send(data);
    } else {
        res.status(404).json({ error: "No data found. Please run the summarizer first." });
    }
});

app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`🌐 Dashboard is LIVE!`);
    console.log(`👉 Open your browser and go to: http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});