const fs = require('fs');
const path = require('path');

// 1️⃣ NAYA TARIKA: Firebase ko modern modular style mein import kar rahe hain
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// ⚠️ DHYAN DEIN: Apni Firebase JSON key ka sahi naam aur path yahan check kar lena
const serviceAccount = require("E:/upsc-pib-V2/serviceAccountKey.json");

// Naye tarike se Firebase initialize karna (Ab error nahi aayega)
initializeApp({
    credential: cert(serviceAccount)
});

// Database connect karna
const db = getFirestore();

async function saveToFirebase() {
    console.log("🔥 Starting Summary Database Save Process...");

    const inputPath = path.join(__dirname, '..', 'final-summary-data.json');
    
    if (!fs.existsSync(inputPath)) {
        console.log("❌ Error: final-summary-data.json nahi mili. Pehle summarizer run karo.");
        return;
    }

    const articles = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    
    // Sirf valid summaries hi database mein jayengi
    const relevantArticles = articles.filter(art => art.isRelevant === true && art.summary && !art.summary.includes("Error"));
    
    console.log(`📡 Total ${articles.length} articles load kiye, jisme se ${relevantArticles.length} ki valid summary Firebase jayegi.`);

    let savedCount = 0;

    for (const article of relevantArticles) {
        try {
            await db.collection('articles').doc(article.prid).set({
                prid: article.prid,
                title: article.title,
                link: article.link,
                date: article.date || new Date().toISOString().split('T')[0],
                isRelevant: article.isRelevant,
                relevanceScore: article.relevanceScore,
                category: article.category,
                subCategory: article.subCategory,
                reason: article.ai_reason,
                upscAngle: article.upscAngle,
                potentialTrapFact: article.potentialTrapFact,
                summary: article.summary,          // Sirf AI ki summary save hogi
                savedAt: new Date().toISOString()
            }, { merge: true });
            
            savedCount++;
        } catch (err) {
            console.error(`❌ Error saving PRID ${article.prid}:`, err.message);
        }
    }

    console.log(`\n🎉 Success! ${savedCount} summaries successfully Firebase me save ho gayi hain.`);
    process.exit(0);
}

saveToFirebase();