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
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    const filePath = path.join(__dirname, `../training-data/pib_${monthConfig.name}.json`);
    
    // Agar file pehle se hai, toh wahi se resume karo
    let articles = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : [];

    console.log(`🚀 Starting scrap for: ${monthConfig.name}`);
    const url = `https://www.pib.gov.in/AllRelease.aspx?reg=3&lang=2&fromdate=${monthConfig.from}&todate=${monthConfig.to}`;
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

    // Sirf valid PRID links uthao
const links = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a[href*="PressReleseDetail.aspx?PRID="]'))
        .map(a => a.href)
        // Unique links only
        .filter((value, index, self) => self.indexOf(value) === index);
});

    console.log(`Found ${links.length} articles. Extracting...`);

    for (const link of links) {
        // Duplicate check
        if (articles.find(a => a.link === link)) continue;

        try {
            await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 30000 });
            // Link ko clean karo
            const cleanLink = link.split('&')[0]; // Sirf PRID wala part lo
            await page.goto(cleanLink + "&lang=2", { waitUntil: 'networkidle2', timeout: 45000 });
           const data = await page.evaluate(() => {
    // 1. Article ka main container dhoondo
    // PIB ke naye layout mein content 'div#div-pressrelease-content' ya similar hota hai
    const articleBody = document.querySelector('#div-pressrelease-content') || 
                        document.querySelector('.pressrelease-body') || 
                        document.body;

    // 2. Title ke liye specific selector
    const title = document.querySelector('h1, h2')?.innerText.trim() || "Title Not Found";

    // 3. Pura text content nikalne ka tareeka
    const content = articleBody ? articleBody.innerText.trim() : "No Content";

    return { title, content };
});
            
            articles.push({ link, ...data });
            
            // HAR ARTICLE KE BAAD SAVE (Isse file hamesha update rahegi)
            fs.writeFileSync(filePath, JSON.stringify(articles, null, 2));
            console.log(`✅ Saved: ${data.title ? data.title.substring(0, 30) : '...'}`);
            
            await new Promise(r => setTimeout(r, 2000)); 
        } catch (e) { console.log("Skipping link..."); }
    }
    
    console.log(`🎉 Finished! File saved at: ${filePath}`);
    await browser.close();
}

scrapeMonth();