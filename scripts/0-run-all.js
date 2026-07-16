const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log("\n==================================================");
console.log("🚀 STARTING UPSC PIB AUTOMATION PIPELINE");
console.log("==================================================\n");

try {
    // STEP 1: Scraping
    console.log("▶️ [STEP 1/3] Fetching Articles from PIB...");
    execSync('node scripts/1-fetchPIB.js', { stdio: 'inherit' });

    // 🛡️ SMART CHECK: Kya sach mein naye articles aaye hain?
    const fetchedPath = path.join(__dirname, '..', 'fetched-articles.json');
    let fetchedData = [];
    if (fs.existsSync(fetchedPath)) {
        fetchedData = JSON.parse(fs.readFileSync(fetchedPath, 'utf8'));
    }

    // Agar data khali hai, toh pipeline yahin rok do
    if (fetchedData.length === 0) {
        console.log("\n🛑 PIPELINE STOPPED: Koi naya article nahi mila.");
        console.log("✅ Tumhara purana dashboard data safe hai!");
        console.log("👉 Check Dashboard: http://localhost:3000");
        console.log("==================================================\n");
        process.exit(0); // Script ko bina kisi error ke safely band kar do
    }

    // STEP 2: Filtering (Sirf tab chalega jab naye articles honge)
    console.log("\n▶️ [STEP 2/3] AI Filtering (UPSC Relevance)...");
    execSync('node scripts/2-filterAI.js', { stdio: 'inherit' });

    // STEP 3: Summarizing
    console.log("\n▶️ [STEP 3/3] Generating AI Summaries...");
    execSync('node scripts/2-summarize.js', { stdio: 'inherit' });

   

console.log("\n▶️ [STEP 4/4] Saving Summaries to Firebase...");
try {
    // Apni DB save wali file ka exact naam yahan likhna (jaise 3-saveDB.js ya 4-saveDB.js)
    execSync('node scripts/3-saveDB.js', { stdio: 'inherit' });
} catch (error) {
    console.error("❌ Firebase save process failed!");
    process.exit(1);
}


 console.log("\n==================================================");
    console.log("✅ PIPELINE SUCCESSFULLY COMPLETED!");
    console.log("👉 Apna Dashboard check karo: http://localhost:3000");
    console.log("==================================================\n");

    // STEP 4: Saving to Database
    console.log("\n▶️ [STEP 4/4] Saving Summaries to Firebase...");
    try {
        execSync('node scripts/3-saveDB.js', { stdio: 'inherit' });
    } catch (error) {
        console.error("❌ Firebase save process failed!");
        process.exit(1);
    }

} catch (error) {
    console.log("\n❌ PIPELINE FAILED!");
    console.log("Koi script beech mein crash ho gayi. Upar error check karo.");
}