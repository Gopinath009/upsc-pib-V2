const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const fs = require("fs");

puppeteer.use(StealthPlugin());

const YEAR = process.argv[2] || "2024";
const MONTH = process.argv[3] || "5";

(async () => {
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null
    });

    const page = await browser.newPage();

    await page.goto("https://pib.gov.in/AllRel.aspx?reg=3&lang=1", {
        waitUntil: "networkidle2",
        timeout: 60000
    });

    console.log("PIB Loaded, setting filters...");

    // Correction 1: Elements ko baar-baar select karo taaki stale na ho
    await page.waitForSelector("#ddlYear");
    await page.select("#ddlYear", YEAR);
    await page.select("#ddlMonth", MONTH);

    // Correction 2: Promise.all ke bajaye navigation aur click ko handle karo
    // PIB ka "Submit" button aksar page reload nahi, balki dynamic update karta hai
    await page.click("#btnSubmit");
    
    // Correction 3: Page ke update hone ka wait karo (Wait for result container)
    console.log("Waiting for results to load...");
    await page.waitForSelector('a[href*="PRID="]', { timeout: 30000 });

    const links = await page.$$eval('a[href*="PRID="]', a => [...new Set(a.map(x => x.href))]);

    console.log(`Found ${links.length} articles.`);
    const articles = [];

    for (const url of links) {
        try {
            const p = await browser.newPage();
            // Timeout badha diya taaki content load ho sake
            await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

            const article = await p.evaluate(() => {
                const title = document.querySelector("h2")?.innerText || "";
                const ministry = document.querySelector(".innner-page-main-aboutus")?.innerText || "";
                const paragraphs = [...document.querySelectorAll("p")]
                    .map(x => x.innerText)
                    .filter(x => x.length > 50); // Filter badhaya taaki faltu text na aaye
                
                return { title, ministry, content: paragraphs.join("\n") };
            });

            article.url = url;
            articles.push(article);
            console.log("Extracted: " + article.title.substring(0, 30) + "...");
            await p.close();
        } catch (e) {
            console.log("Error in article, skipping...");
        }
    }

    fs.writeFileSync(`${YEAR}_${MONTH}.json`, JSON.stringify(articles, null, 2));
    console.log("JSON Saved Successfully");

    await browser.close();
})();