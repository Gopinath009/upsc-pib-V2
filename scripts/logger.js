// scripts/logger.js
const admin = require("firebase-admin");
const serviceAccount = require("../serviceAccountKey.json");

// Firebase initialize karo
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}
const db = admin.firestore();

async function saveLog() {
    // Terminal se commands read karna (Success/Error)
    const status = process.argv[2] || "UNKNOWN";
    const message = process.argv[3] || "No message provided.";

    const logData = {
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }),
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        status: status, // 'SUCCESS' ya 'ERROR'
        message: message
    };

    try {
        await db.collection("system_logs").add(logData);
        console.log(`📊 Log Saved to Firebase: [${status}]`);
    } catch (error) {
        console.log("❌ Failed to save log:", error);
    }
    process.exit(0);
}

saveLog();

const { execSync } = require('child_process');

function logStatus(status, message) {
    try {
        // Yeh line hamare naye logger.js ko call karegi data ke sath
        execSync(`node scripts/logger.js "${status}" "${message}"`, { stdio: 'inherit' });
    } catch (err) {
        console.error("Logger fail ho gaya:", err.message);
    }
}

console.log("\n==================================================");
console.log("🚀 STARTING UPSC PIB AUTOMATION PIPELINE");
console.log("==================================================\n");

try {
    console.log("▶️ [STEP 1/4] Fetching...");
    execSync('node scripts/1-fetchPIB.js', { stdio: 'inherit' });

    console.log("\n▶️ [STEP 2/4] AI Filtering...");
    execSync('node scripts/2-filterAI.js', { stdio: 'inherit' });

    console.log("\n▶️ [STEP 3/4] Generating Summaries...");
    execSync('node scripts/2-summarize.js', { stdio: 'inherit' });

    console.log("\n▶️ [STEP 4/4] Saving DB...");
    execSync('node scripts/3-saveDB.js', { stdio: 'inherit' });

    // Agar saare steps pass ho gaye, toh SUCCESS bhej do!
    logStatus("SUCCESS", "All articles processed & saved correctly.");
    console.log("\n✅ PIPELINE COMPLETED SUCCESSFULLY!");

} catch (error) {
    // Agar kisi bhi step mein error aaya, toh ERROR bhej do!
    logStatus("ERROR", "Pipeline crashed during execution. Check terminal logs.");
    process.exit(1);
}