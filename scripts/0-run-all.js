const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();


// ==================================================
// 🚀 PIPELINE EXECUTION
// ==================================================
async function runPipeline() {
    console.log("\n==================================================");
    console.log("🚀 STARTING UPSC PIB AUTOMATION PIPELINE");
    console.log("==================================================\n");

    // ------------------------------------
    // STEP 1: Scraping
    // ------------------------------------
    try {
        console.log("▶️ [STEP 1/4] Fetching Articles from PIB...");
        execSync('node scripts/1-fetchPIB.js', { stdio: 'inherit' });
    } catch (error) {
        await sendAlert("🚨 *PIPELINE CRASHED* \n\n*Step 1 Failed:* Scraper (1-fetchPIB.js) error. Check PIB website or scraper code.");
        process.exit(1);
    }

    // 🛡️ SMART CHECK: Naye articles hain ya nahi?
    const fetchedPath = path.join(__dirname, '..', 'fetched-articles.json');
    let fetchedData = [];
    if (fs.existsSync(fetchedPath)) {
        fetchedData = JSON.parse(fs.readFileSync(fetchedPath, 'utf8'));
    }
    if (fetchedData.length === 0) {
        console.log("\n🛑 PIPELINE STOPPED: Koi naya article nahi mila.");
        process.exit(0); // Safely ruk jayega
    }

    // ------------------------------------
    // STEP 2: Filtering
    // ------------------------------------
    try {
        console.log("\n▶️ [STEP 2/4] AI Filtering (UPSC Relevance)...");
        execSync('node scripts/2-filterAI.js', { stdio: 'inherit' });
    } catch (error) {
        await sendAlert("🚨 *PIPELINE CRASHED* \n\n*Step 2 Failed:* AI Filter (2-filterAI.js) error. Check Cerebras/LLM7 API limits.");
        process.exit(1);
    }

    // ------------------------------------
    // STEP 3: Summarizing
    // ------------------------------------
    try {
        console.log("\n▶️ [STEP 3/4] Generating AI Summaries...");
        execSync('node scripts/2-summarize.js', { stdio: 'inherit' });
    } catch (error) {
        await sendAlert("🚨 *PIPELINE CRASHED* \n\n*Step 3 Failed:* AI Summarizer (2-summarize.js) error.");
        process.exit(1);
    }

    // ------------------------------------
    // STEP 4: Database Save
    // ------------------------------------
    try {
        console.log("\n▶️ [STEP 4/4] Saving Summaries to Firebase...");
        execSync('node scripts/3-saveDB.js', { stdio: 'inherit' });
        
        // Agar yahan tak pahunch gaya, matlab gaadi successfully destination par aa gayi!
        await sendAlert("✅ *PIPELINE SUCCESS* \n\nNew UPSC Data successfully processed and saved to Firebase! 🚀");
    } catch (error) {
        await sendAlert("🚨 *PIPELINE CRASHED* \n\n*Step 4 Failed:* Firebase save error. Check serviceAccountKey.json or database connection.");
        process.exit(1);
    }

    console.log("\n==================================================");
    console.log("✅ PIPELINE SUCCESSFULLY COMPLETED!");
    console.log("==================================================\n");
}

// Start the pipeline
runPipeline();