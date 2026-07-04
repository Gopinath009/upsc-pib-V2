const cron = require('node-cron');
const { execSync } = require('child_process');

console.log("🕒 CRON JOB STARTED: Pipeline har 1 ghante mein chalegi...");

// '0 * * * *' ka matlab hai: Har ghante ke 0th minute par (yani 1:00, 2:00, 3:00...)
cron.schedule('0 * * * *', () => {
    console.log("\n--------------------------------------------------");
    console.log(`🚀 AUTO-TRIGGER: Pipeline shuru ho rahi hai (${new Date().toLocaleTimeString()})`);
    
    try {
        // Hamari 0-run-all wali script ko call kar raha hai
        execSync('node scripts/0-run-all.js', { stdio: 'inherit' });
        console.log("✅ AUTO-TRIGGER: Pipeline successfully complete ho gayi.");
    } catch (error) {
        console.log("❌ AUTO-TRIGGER FAILED: Kuch error aaya, check karo.");
    }
});