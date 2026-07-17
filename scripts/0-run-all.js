// ==================================================
// 🛡️ SMART ENVIRONMENT DETECTOR (GitHub vs Local)
// ==================================================
if (!process.env.GITHUB_ACTIONS && process.env.INSIDE_DASHBOARD !== 'true') {
    console.log("🚀 Local System Detected! Starting Web Dashboard...");
    require('child_process').execSync('node scripts/dashboard.js', { stdio: 'inherit' });
    process.exit(0); 
}

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log("\n==================================================");
console.log("🚀 STARTING UPSC PIB AUTOMATION PIPELINE");
console.log("==================================================\n");

try {
    console.log("▶️ [STEP 1/4] Fetching...");
    execSync('node scripts/1-fetchPIB.js', { stdio: 'inherit' });

    const fetchedPath = path.join(__dirname, '..', 'fetched-articles.json');
    let fetchedData = [];
    if (fs.existsSync(fetchedPath)) {
        fetchedData = JSON.parse(fs.readFileSync(fetchedPath, 'utf8'));
    }

    if (fetchedData.length === 0) {
        console.log("\n🛑 PIPELINE STOPPED: Koi naya article nahi mila.");
        process.exit(0); 
    }

    console.log("\n▶️ [STEP 2/4] AI Filtering...");
    execSync('node scripts/2-filterAI.js', { stdio: 'inherit' });

    console.log("\n▶️ [STEP 3/4] Generating Summaries...");
    execSync('node scripts/2-summarize.js', { stdio: 'inherit' });

    console.log("\n▶️ [STEP 4/4] Saving DB...");
    execSync('node scripts/3-saveDB.js', { stdio: 'inherit' });

    console.log("\n==================================================");
    console.log("✅ PIPELINE COMPLETED SUCCESSFULLY!");
    console.log("==================================================\n");

} catch (error) {
    console.log("\n❌ PIPELINE FAILED!");
    console.log("Koi script beech mein crash ho gayi. Upar error check karo.");
    process.exit(1);
}
