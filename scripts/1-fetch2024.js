const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

async function fetchPIB2024() {
    const browser = await puppeteer.launch({ headless: false });
    const page = await browser.newPage();

    // PIB ka URL structure: 
    // reg=48 (General), lang=1 (English), fromdate=..., todate=...
    const baseUrl = "https://pib.gov.in/AllRelease.aspx?reg=48&lang=1";
    
    // Sirf May 2024 ke liye test karte hain
    const url = `${baseUrl}&fromdate=01/05/2024&todate=31/05/2024`;

    console.log(`🚀 Loading: ${url}`);
    
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });

    // Wait for the list to appear
    try {
        await page.waitForSelector('.content-area', { timeout: 10000 });
        console.log("✅ Page loaded successfully!");

        // Links extract karo
        const articles = await page.evaluate(() => {
            const list = document.querySelectorAll('.content-area ul li a');
            return Array.from(list).map(a => ({
                title: a.innerText.trim(),
                link: a.href
            }));
        });

        console.log(`📊 Found ${articles.length} articles for May 2024.`);
        
        // Data save karo
        fs.writeFileSync(
            path.join(__dirname, '..', 'pib-2024-may.json'), 
            JSON.stringify(articles, null, 2)
        );
        console.log("💾 Data saved to pib-2024-may.json");

    } catch (err) {
        console.log("❌ Could not find articles. The page layout might have changed.");
    }

    await browser.close();
}

fetchPIB2024();