// Apni asli Cerebras key yahan zaroor daalna
const CEREBRAS_API_KEY = "csk-meknnrxy4wphpf5d5vdp5rjf2krw8mw8neyh3tjpvhvy6h44";

async function checkModels() {
    console.log("⏳ Cerebras ke server se available models dhoondh rahe hain...");
    
    try {
        const response = await fetch("https://api.cerebras.ai/v1/models", {
            headers: {
                "Authorization": `Bearer ${CEREBRAS_API_KEY}`
            }
        });
        
        const data = await response.json();
        
        if (data.data) {
            console.log("\n✅ Tumhari API key ke liye ye Models available hain:");
            data.data.forEach(m => console.log(`👉 "${m.id}"`));
        } else {
            console.log("❌ Server Error:", data);
        }
    } catch (e) {
        console.log("❌ Network Error:", e.message);
    }
}

checkModels();