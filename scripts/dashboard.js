// scripts/dashboard.js
const http = require('http');
const { spawn, exec } = require('child_process');
const readline = require('readline');

const PORT = 8080;

// Dashboard State (Jo browser ko bheji jayegi)
let state = {
    systemStatus: "Running 🔄",
    systemColor: "text-blue-400",
    steps: [
        { id: 1, name: "🌐 Scraper (PIB Data)", status: "Pending ⏳", color: "text-yellow-500" },
        { id: 2, name: "🧠 AI Filter (UPSC Relevance)", status: "Pending ⏳", color: "text-yellow-500" },
        { id: 3, name: "📝 AI Summarizer & Formatter", status: "Pending ⏳", color: "text-yellow-500" },
        { id: 4, name: "🔥 Firebase Database Storage", status: "Pending ⏳", color: "text-yellow-500" }
    ],
    logs: []
};

let clients = [];

// Sabhi connected browsers ko live data bhejne ka function
function broadcast() {
    clients.forEach(client => client.write(`data: ${JSON.stringify(state)}\n\n`));
}

function addLog(text, isError = false) {
    const time = new Date().toLocaleTimeString();
    const color = isError ? "text-red-400" : "text-green-400";
    state.logs.push(`<span class="text-slate-500">[${time}]</span> <span class="${color}">${text}</span>`);
    if (state.logs.length > 50) state.logs.shift(); // Sirf last 50 logs rakhega
    broadcast();
}

// ==========================================
// 🌍 WEB SERVER & BEAUTIFUL HTML UI
// ==========================================
const HTML_PAGE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>UPSC Pipeline Monitor</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#0f172a] text-white font-sans min-h-screen p-8 selection:bg-blue-500 selection:text-white">
    <div class="max-w-5xl mx-auto">
        <header class="flex justify-between items-center mb-8 border-b border-slate-700 pb-6">
            <div class="flex items-center gap-4">
                <div class="bg-gradient-to-br from-blue-500 to-emerald-500 px-3 py-2 rounded-lg font-black tracking-widest text-lg shadow-lg shadow-blue-500/20">BS</div>
                <h1 class="text-3xl font-bold tracking-tight">Pipeline Live Monitor</h1>
            </div>
            <div id="system-status" class="px-6 py-2 rounded-full font-bold bg-slate-800 border border-slate-700 text-lg">
                Connecting...
            </div>
        </header>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <!-- Left Side: Status Cards -->
            <div class="flex flex-col gap-4" id="steps-container">
                <!-- Javascript will inject steps here -->
            </div>

            <!-- Right Side: Live Terminal -->
            <div class="bg-black/50 border border-slate-700 rounded-xl p-4 flex flex-col h-[500px] shadow-xl">
                <div class="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    Live Terminal Output
                </div>
                <div id="terminal" class="font-mono text-sm overflow-y-auto flex-grow space-y-1 scroll-smooth">
                    <!-- Javascript will inject logs here -->
                </div>
            </div>
        </div>
    </div>

    <script>
        const stepsContainer = document.getElementById('steps-container');
        const terminal = document.getElementById('terminal');
        const systemStatus = document.getElementById('system-status');

        // Server-Sent Events (Live Connection)
        const evtSource = new EventSource('/stream');
        
        evtSource.onmessage = function(event) {
            const data = JSON.parse(event.data);
            
            // Update System Status
            systemStatus.innerHTML = data.systemStatus;
            systemStatus.className = \`px-6 py-2 rounded-full font-bold bg-slate-800 border border-slate-700 text-lg \${data.systemColor}\`;

            // Update Steps
            stepsContainer.innerHTML = data.steps.map(step => \`
                <div class="bg-slate-800/50 border border-slate-700 p-5 rounded-xl flex justify-between items-center transition-all">
                    <h3 class="font-bold text-lg text-slate-200">\${step.name}</h3>
                    <span class="font-bold \${step.color} bg-slate-900 px-4 py-1.5 rounded-md border border-slate-700 shadow-inner">
                        \${step.status}
                    </span>
                </div>
            \`).join('');

            // Update Logs
            const isScrolledToBottom = terminal.scrollHeight - terminal.clientHeight <= terminal.scrollTop + 10;
            terminal.innerHTML = data.logs.join('<br>');
            if (isScrolledToBottom) terminal.scrollTop = terminal.scrollHeight;
        };
    </script>
</body>
</html>
`;

const server = http.createServer((req, res) => {
    if (req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(HTML_PAGE);
    } else if (req.url === '/stream') {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
        });
        clients.push(res);
        res.write(`data: ${JSON.stringify(state)}\n\n`); // Pehli baar judte hi current state bhejo

        req.on('close', () => {
            clients = clients.filter(client => client !== res);
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

server.listen(PORT, () => {
    console.log(`\n✅ Web Monitor Started! Opening browser...`);
    // Automatically open browser on Windows
    exec(`start http://localhost:${PORT}`);
    
    // ==========================================
    // 🚀 START THE ACTUAL PIPELINE
    // ==========================================
const pipeline = spawn('node', ['scripts/0-run-all.js'], {
        env: { ...process.env, INSIDE_DASHBOARD: 'true' } // 👈 Yeh secret signal add kiya
    });
    
    readline.createInterface({ input: pipeline.stdout }).on('line', (line) => {
        const text = line.trim();
        if (!text) return;
        addLog(text);

        // Update Dashboard Logic
        if (text.includes("[STEP 1")) { 
            state.steps[0].status = "Running 🔄"; state.steps[0].color = "text-blue-400"; 
        }
        else if (text.includes("[STEP 2")) { 
            state.steps[0].status = "Done ✅"; state.steps[0].color = "text-green-500";
            state.steps[1].status = "Running 🔄"; state.steps[1].color = "text-blue-400"; 
        }
        else if (text.includes("[STEP 3")) { 
            state.steps[1].status = "Done ✅"; state.steps[1].color = "text-green-500";
            state.steps[2].status = "Running 🔄"; state.steps[2].color = "text-blue-400"; 
        }
        else if (text.includes("[STEP 4")) { 
            state.steps[2].status = "Done ✅"; state.steps[2].color = "text-green-500";
            state.steps[3].status = "Running 🔄"; state.steps[3].color = "text-blue-400"; 
        }
        else if (text.includes("STOPPED") || text.includes("Koi naya article nahi mila")) {
            state.systemStatus = "Skipped (No Data) ⏭️"; state.systemColor = "text-yellow-500";
            state.steps.forEach(s => { 
                if(s.status.includes("Pending") || s.status.includes("Running")) {
                    s.status = "Skipped ⏭️"; s.color = "text-slate-500"; 
                }
            });
        }
        else if (text.includes("COMPLETED SUCCESSFULLY")) {
            state.steps[3].status = "Done ✅"; state.steps[3].color = "text-green-500";
            state.systemStatus = "Mission Success ✅"; state.systemColor = "text-green-400";
        }
        broadcast();
    });

    pipeline.stderr.on('data', (data) => {
        addLog(data.toString().trim(), true);
        state.systemStatus = "CRASHED ❌"; state.systemColor = "text-red-500";
        broadcast();
    });
    
});