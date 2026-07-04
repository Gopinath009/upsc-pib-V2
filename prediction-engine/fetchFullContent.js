const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

// Mahino ki list generate karne ka helper
const months = [
    { from: '01/05/2024', to: '31/05/2024', name: '2024_05' },
    { from: '01/06/2024', to: '30/06/2024', name: '2024_06' },
    // ... isi tarah april 2025 tak add karte jao
];

async function scrapeByMonth() {
    const browser = await puppeteer.launch({ headless: true });
    
    for (const month of months) {
        console.log(`\n📅 Processing Month: ${month.name}`);
        const page = await browser.newPage();
        const url = `https://www.pib.gov.in/AllRelease.aspx?fromdate=${month.from}&todate=${month.to}`;
        
        await page.goto(url, { waitUntil: 'networkidle2' });
        
        // Link extraction logic...
        // Har mahine ka data alag file mein save karo
        const fileName = `pib_${month.name}.json`;
        // ... (Content extraction logic)
        
        console.log(`✅ ${month.name} complete.`);
        await page.close();
    }
    
    await browser.close();
}