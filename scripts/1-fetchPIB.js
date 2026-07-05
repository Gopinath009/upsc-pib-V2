const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

// 🧠 MEMORY FILES PATHS
const PRID_FILE = path.join(__dirname, '..', 'processed-prids.json');
const OUTPUT_FILE = path.join(__dirname, '..', 'fetched-articles.json');

// Helper Function
function getProcessedPRIDs() {
    if (fs.existsSync(PRID_FILE)) {
        try {
            return new Set(JSON.parse(fs.readFileSync(PRID_FILE, 'utf-8')));
        } catch (e) { return new Set(); }
    }
    return new Set();
}

async function fetchAllReleases() {
    console.log("🚀 Starting Stealth PIB Scraper with Smart Date Extraction...");

    const existingPrids = getProcessedPRIDs();
    console.log(`🧠 Database Memory: Pehle se ${existingPrids.size} articles processed hain.`);
    
    const browser = await puppeteer.launch({
    headless: true, // Ise true karna zaroori hai
    args: ['--no-sandbox', '--disable-setuid-sandbox'] // Yeh args bhi daal dena
});
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36');
    
    const url = 'https://www.pib.gov.in/Allrel.aspx?reg=48&lang=1';
    console.log(`🌐 Navigating to: ${url}`);
    
    try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise(r => setTimeout(r, 3000)); 

        let allArticles = await page.evaluate(() => {
            const extracted = [];
            const allLinks = document.querySelectorAll('a');
            allLinks.forEach(link => {
                const title = link.innerText.trim();
                const href = link.getAttribute('href') || "";
                if (title.length > 20 && href.includes('PRID=')) {
                    const urlParams = new URLSearchParams(href.split('?')[1]);
                    const prid = urlParams.get('PRID');
                    if (prid) {
                        // date field yahan initialize kar di taaki option hamesha rahe
                        extracted.push({ prid: prid, title: title, link: 'https://www.pib.gov.in/' + href, date: "No Date" });
                    }
                }
            });
            return [...new Map(extracted.map(item => [item.prid, item])).values()];
        });

        console.log(`📊 Website par total ${allArticles.length} articles mile.`);
        
        const newArticles = allArticles.filter(art => !existingPrids.has(art.prid));

        if (newArticles.length === 0) {
            console.log("\n✅ Koi naya article nahi aaya hai. Sab kuch up-to-date hai!");
            fs.writeFileSync(OUTPUT_FILE, JSON.stringify([], null, 2)); 
            return;
        }

        console.log(`✨ Sirf ${newArticles.length} NAYE articles mile hain. Ab content aur Date nikalenge...`);
        
        const newlyProcessedIds = [];

        for (let i = 0; i < newArticles.length; i++) {
            console.log(`\n⏳ Fetching Content & Date [${i + 1}/${newArticles.length}]: ${newArticles[i].title.substring(0, 50)}...`);
            try {
                await page.goto(newArticles[i].link, { waitUntil: 'domcontentloaded', timeout: 30000 });
                
                // 🔥 THE NEW DATE EXTRACTION LOGIC
                const pageData = await page.evaluate(() => {
                    const paragraphs = Array.from(document.querySelectorAll("p"));
                    const content = paragraphs.map(p => p.innerText.trim()).filter(text => text.length > 30).join("\n\n");
                    
                    let dateStr = null;
                    let formattedDate = "No Date Found";
                    
                    const dateDiv = document.querySelector('.ReleaseDateSubHeaddateTime');
                    if (dateDiv) {
                        dateStr = dateDiv.innerText; 
                    } else {
                        const allElements = document.querySelectorAll("div, span");
                        for (let el of allElements) {
                            const text = el.innerText || "";
                            if (text.includes("Posted On:")) {
                                dateStr = text; 
                                break;
                            }
                        }
                    }

                    if (dateStr) {
                        const match = dateStr.match(/(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{4})/i);
                        if (match) {
                            const day = match[1].padStart(2, '0');
                            const monthStr = match[2].toUpperCase().substring(0, 3); 
                            const year = match[3];
                            
                            const monthMap = { 'JAN': '01', 'FEB': '02', 'MAR': '03', 'APR': '04', 'MAY': '05', 'JUN': '06', 'JUL': '07', 'AUG': '08', 'SEP': '09', 'OCT': '10', 'NOV': '11', 'DEC': '12' };
                            const month = monthMap[monthStr] || '01';
                            
                            formattedDate = `${year}-${month}-${day}`;
                        }
                    }
                    return { content, date: formattedDate };
                });

                newArticles[i].content = pageData.content;
                newArticles[i].date = pageData.date; // Date assign ho gayi
                
                newlyProcessedIds.push(newArticles[i].prid);
                await new Promise(r => setTimeout(r, 2000));
            } catch (err) {
                console.log(`⚠️ Error in fetching content for PRID ${newArticles[i].prid}: ${err.message}`);
                newArticles[i].content = "Content extraction failed";
            }
        }

        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(newArticles, null, 2));
        console.log(`\n✅ Data saved successfully!`);

        const updatedMemory = Array.from(existingPrids).concat(newlyProcessedIds);
        fs.writeFileSync(PRID_FILE, JSON.stringify(updatedMemory, null, 2));

    } catch (error) {
        console.error("❌ Error:", error.message);
    } finally {
        await browser.close();
    }
}

fetchAllReleases();