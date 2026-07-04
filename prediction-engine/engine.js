const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

const monthConfig = {
    name: '2024_05',
    from: '01/05/2024',
    to: '31/05/2024'
};

async function scrapeMonth() {
    // Debugging ke liye headless: false rakha hai taaki tum browser dekh sako
    const browser = await puppeteer.launch({ headless: false }); 
    const page = await browser.newPage();
    const filePath = path.join(__dirname, `../training-data/pib_${monthConfig.name}.json`);
    
    let articles = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : [];

    console.log(`🚀 Starting scrap for: ${monthConfig.name}`);
    const url = `https://www.pib.gov.in/AllRelease.aspx?reg=3&lang=2&fromdate=${monthConfig.from}&todate=${monthConfig.to}`;
    
    // Yahan page load ho raha hai
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

    // 👇👇👇 YAHAN SE NAYA CODE PASTE KARNA HAI 👇👇👇
    
    await new Promise(r => setTimeout(r, 3000)); // 3 seconds wait karega

    const links = await page.evaluate(() => {
        // Page par jitne bhi 'a' (links) hain, sabko dekho
        const allLinks = Array.from(document.querySelectorAll('a'));
        
        // Sirf unke text aur href check karne ke liye
        return allLinks.map(a => ({
            text: a.innerText.trim(),
            href: a.href
        })).filter(link => link.text.includes('India on the Move') || link.href.includes('PRID='));
    });

    console.log("🔍 All Found Links:", links);
    
    // 👆👆👆 YAHAN TAK 👆👆👆

    console.log(`Found ${links.length} articles. Extracting...`);
}
    // ... (iske niche ka for loop aur baaki code waisa hi rahega) ...