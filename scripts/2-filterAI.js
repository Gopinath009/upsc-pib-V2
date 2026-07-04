require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { OpenAI } = require('openai'); 

// 🟢 Primary AI: Cerebras
const clientCerebras = new OpenAI({
    apiKey: process.env.CEREBRAS_API_KEY,
    baseURL: 'https://api.cerebras.ai/v1' 
});

// 🟡 Backup AI: LLM7 
const clientLLM7 = new OpenAI({
    apiKey: process.env.LLM7_API_KEY,
    baseURL: 'https://api.llm7.io/v1' 
});

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function filterArticlesForUPSC() {
    console.log("🧠 Starting AI UPSC Evaluator (Deep Content Scan)...");

    const inputPath = path.join(__dirname, '..', 'fetched-articles.json');
    const outputPath = path.join(__dirname, '..', 'filtered-articles.json');

    if (!fs.existsSync(inputPath)) {
        console.log("❌ Error: fetched-articles.json nahi mili.");
        return;
    }

    const articles = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    
    // Agar list khali hai toh filter yahin rok do
    if (articles.length === 0) {
        console.log("✅ Koi naya article nahi hai filter karne ke liye. Stopping.");
        fs.writeFileSync(outputPath, JSON.stringify([], null, 2));
        return;
    }
    
    console.log(`📡 Total ${articles.length} articles found. Sending to AI for Deep Scan...\n`);

    const evaluatedArticles = [];
    let includedCount = 0;

    for (let i = 0; i < articles.length; i++) {
        const article = articles[i];
        console.log(`\n[${i + 1}/${articles.length}] Evaluating: ${article.title.substring(0, 50)}...`);

        // 🔥 NAYA LOGIC: Article ke content ke shuruwati 3000 characters nikal rahe hain (Token bachane ke liye)
        const safeContent = article.content ? article.content.substring(0, 3000) : "Content not available.";

        // Prompt mein Title ke sath Content bhi add kar diya hai
      const prompt = `You are an EXTREMELY STRICT senior UPSC Civil Services Examination faculty member.
You are evaluating a PIB press release to check if it contains highly probable MCQ material for the Prelims exam.

CRITICAL CONTEXT & WARNING:
Because this is PIB, EVERY article will mention Ministries, Government, or Schemes. DO NOT give a high score just because these keywords exist. You must evaluate the DENSITY OF EXAM-WORTHY FACTS.

SCORING RULES (BE RUTHLESS):
- Score 80-100: GUARANTEED PRELIMS MATERIAL. Brand NEW scheme launch, MAJOR constitutional/statutory amendment, NEW international treaty/convention, CRITICAL economic data (e.g., GDP, IIP changes), or NEW defense/space mission.
- Score 70-79: HIGH PROBABILITY. Important committee report, significant changes to existing schemes, or new environmental targets/biodiversity notifications.
- Score 0-69 (REJECT): Routine administrative meetings, generic ministerial speeches, standard building inaugurations, MoUs between minor domestic bodies, event promotions, cultural festivals, condolences, or repetitive praise of old schemes without any new policy substance.

Expectation: You must REJECT (Score < 70) at least 80% of routine PIB articles. Do not be generous.

Title: "${article.title}"
Content: "${safeContent}"
        
Respond ONLY in this exact JSON format — no markdown, no explanation outside JSON:
{
  "isRelevant": true or false,
  "relevanceScore": 0-100,
  "category": "Polity/Economy/Environment/Science & Tech/International Relations/Defence/History/Geography/Current Affairs/Other",
  "subCategory": "one specific sub-topic",
  "reason": "one line — why relevant or why not (e.g., 'Just a routine speech, no new facts')",
  "upscAngle": "one line — which specific UPSC theme this connects to",
  "potentialTrapFact": "the ONE specific fact most likely to be twisted in an MCQ"
}`;
        let aiResponse = null;

        // ==========================================
        // 🟢 PLAN A: CEREBRAS (Primary)
        // ==========================================
        try {
            console.log(`   🟢 Requesting Primary AI (Cerebras)...`);
            const response = await clientCerebras.chat.completions.create({
                model: "gpt-oss-120b", 
                messages: [{ role: "user", content: prompt }],
                temperature: 0.1
            }, { timeout: 15000 });

            const rawText = response.choices[0].message.content;
            const jsonMatch = rawText.match(/\{[\s\S]*\}/);
            
            if (!jsonMatch) throw new Error("Invalid JSON format");
            aiResponse = JSON.parse(jsonMatch[0]);

        } catch (errorPrimary) {
            console.log(`   ⚠️ Cerebras Failed (${errorPrimary.message}). Shifting to Backup AI...`);
            
            // ==========================================
            // 🟡 PLAN B: LLM7 (Fallback)
            // ==========================================
            try {
                console.log(`   🟡 Requesting Backup AI (LLM7)...`);
                const responseBackup = await clientLLM7.chat.completions.create({
                    model: "default", 
                    messages: [{ role: "user", content: prompt }],
                    temperature: 0.1
                }, { timeout: 15000 });

                const rawTextBackup = responseBackup.choices[0].message.content;
                const jsonMatchBackup = rawTextBackup.match(/\{[\s\S]*\}/);
                
                if (!jsonMatchBackup) throw new Error("Invalid JSON format");
                aiResponse = JSON.parse(jsonMatchBackup[0]);

            } catch (errorBackup) {
                console.log(`   ❌ Backup AI also Failed (${errorBackup.message}). Skipping article.`);
            }
        }

        // ==========================================
        // 🔴 SAVING THE RESULT
        // ==========================================
        if (aiResponse) {
            const finalArticleData = {
                ...article,
                isRelevant: aiResponse.isRelevant,        
                relevanceScore: aiResponse.relevanceScore, 
                category: aiResponse.category,             
                subCategory: aiResponse.subCategory,       
                ai_reason: aiResponse.reason,
                upscAngle: aiResponse.upscAngle,           
                potentialTrapFact: aiResponse.potentialTrapFact 
            };

            if (aiResponse.relevanceScore >= 70) { 
                evaluatedArticles.push(finalArticleData);
                console.log(`   ✅ SAVED (Score: ${aiResponse.relevanceScore}) - ${aiResponse.reason}`);
                includedCount++;
            } else {
                console.log(`   ❌ REJECTED & DROPPED (Score: ${aiResponse.relevanceScore}) - ${aiResponse.reason}`);
            }
        }
        
        // AI Server ko overload hone se bachane ke liye gap
        await sleep(3000); 
    }

    fs.writeFileSync(outputPath, JSON.stringify(evaluatedArticles, null, 2));
    
    console.log("\n==================================================");
    console.log(`🎯 Deep Scan Evaluation Complete!`);
    console.log(`📊 Total Articles Checked: ${articles.length}`);
    console.log(`✅ Selected for UPSC Notes: ${includedCount}`);
    console.log(`📁 Saved to: filtered-articles.json`);
    console.log("==================================================");
}

filterArticlesForUPSC();