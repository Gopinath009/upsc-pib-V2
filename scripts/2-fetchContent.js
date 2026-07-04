const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

async function fetchRelevantContent() {
    console.log("🚀 Debugging Mode ON: Step 2 Fetcher...");

    const inputPath = path.join(__dirname, '..', 'fetched-articles.json');
const allArticles = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const articlesToFetch = allArticles.filter(art => art.isRelevant===true);

console.log(`🎯 Included Articles Found: ${articlesToFetch.length} / ${allArticles.length}`);
    // MANUALLY CHECK: Tumhara filter logic yahan hai
    // Hum log check karenge ki script actually mein kitne articles ko 'relevant' maan rahi hai
    const relevantArticles = allArticles.filter(art => {
        // Yahan tumhara filter condition hoga
        return art.title.length > 0; // Example
    });

    console.log(`🎯 Total articles to process: ${relevantArticles.length}`);

    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    const finalData = [];

    for (let i = 0; i < relevantArticles.length; i++) {
        const article = relevantArticles[i];
        console.log(`\n🔍 Processing [${i + 1}/${relevantArticles.length}]: ${article.prid}`);

        try {
            await page.goto(article.link, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await new Promise(r => setTimeout(r, 2000));

            const pageData = await page.evaluate(() => {
                const contentInput = document.getElementById('ltrDescriptionn');
                return contentInput ? contentInput.value : null;
            });

            if (pageData) {
                finalData.push({ ...article, content: pageData });
                console.log(`✅ SUCCESS: PRID ${article.prid} fetched.`);
            } else {
                console.log(`❌ FAILED: PRID ${article.prid} ka content empty mila.`);
            }
        } catch (err) {
            console.log(`❌ ERROR: PRID ${article.prid} load nahi hua - ${err.message}`);
        }
    }

    fs.writeFileSync(path.join(__dirname, '..', 'final-content.json'), JSON.stringify(finalData, null, 2));
    console.log(`\n🏁 Done! Actual fetched: ${finalData.length}`);
    await browser.close();
}

fetchRelevantContent();