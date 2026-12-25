const { ipcRenderer } = require('electron');

const btnLoad = document.getElementById('btn-load');
const btnPlay = document.getElementById('btn-play');
const btnReset = document.getElementById('btn-reset');
const btnExport = document.getElementById('btn-export'); // NEW

const screen = document.getElementById('replay-screen');
const fileLabel = document.getElementById('file-display');

// Metrics Elements
const valHesitation = document.getElementById('val-hesitation');
const valIntegrity = document.getElementById('val-integrity');
const statKeys = document.getElementById('stat-keys');
const statBack = document.getElementById('stat-back');
const statPaste = document.getElementById('stat-paste');

let rhythmChart = null; 
let sessionData = [];
let isPlaying = false;
let playbackSpeed = 2.0;

// 1. FILE LOADING LOGIC
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = '.json';

btnLoad.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            sessionData = JSON.parse(event.target.result);
            fileLabel.innerText = `${file.name}`;
            fileLabel.style.color = "#00ff00";
            
            btnPlay.disabled = false;
            btnReset.disabled = false;
            
            runAnalytics(sessionData);

        } catch (err) {
            alert("Error parsing file");
        }
    };
    reader.readAsText(file);
});

// 2. EXPORT LOGIC (NEW)
if (btnExport) {
    btnExport.addEventListener('click', () => {
        if (!sessionData || sessionData.length === 0) {
            alert("Please load a session file first!");
            return;
        }
        // This opens the System Print Dialog. 
        // Select "Microsoft Print to PDF" or "Save as PDF" from the list.
        window.print();
    });
}

// 3. ANALYTICS
function runAnalytics(data) {
    if (!data || data.length === 0) return;

    let totalEvents = data.length;
    let pasteEvents = 0;
    let totalTime = data[data.length - 1].t;
    
    // Integrity
    data.forEach(d => {
        const type = d.e || d.type;
        if (type === "WARNING" || type === "ALERT") pasteEvents++;
    });

    let integrity = 100 - (pasteEvents * 10);
    if (integrity < 0) integrity = 0;
    
    valIntegrity.innerText = integrity + "/100";
    valIntegrity.style.color = integrity > 80 ? "#28a745" : "#dc3545"; 

    // Hesitation
    let hesitationTime = 0;
    for (let i = 1; i < data.length; i++) {
        let gap = data[i].t - data[i-1].t;
        if (gap > 2000) hesitationTime += gap;
    }
    
    let hesitationScore = Math.round((hesitationTime / totalTime) * 100);
    if(isNaN(hesitationScore)) hesitationScore = 0;
    valHesitation.innerText = hesitationScore + "%";

    drawChart(data, totalTime);
}

function drawChart(data, totalTime) {
    const canvas = document.getElementById('rhythmChart');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let buckets = [];
    let labels = [];
    let chunkSize = 5000; 
    let maxBuckets = Math.ceil(totalTime / chunkSize) || 1;
    
    for(let i=0; i<maxBuckets; i++) {
        buckets[i] = 0;
        labels.push(i * 5 + "s");
    }

    data.forEach(d => {
        let bucketIndex = Math.floor(d.t / chunkSize);
        if (buckets[bucketIndex] !== undefined) buckets[bucketIndex]++;
    });

    if (rhythmChart) rhythmChart.destroy();

    rhythmChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Keystrokes per 5s',
                data: buckets,
                borderColor: '#00bcd4',
                backgroundColor: 'rgba(0, 188, 212, 0.1)',
                fill: true,
                tension: 0.4 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, grid: { color: '#333' } },
                x: { grid: { display: false } }
            },
            plugins: { legend: { display: false } }
        }
    });
}

// 4. REPLAY ENGINE
btnPlay.addEventListener('click', async () => {
    if (isPlaying) return;
    isPlaying = true;
    screen.innerText = ""; 
    let currentText = "";
    
    for (let i = 0; i < sessionData.length; i++) {
        const event = sessionData[i];
        let delay = (event.t - (i > 0 ? sessionData[i-1].t : 0)) / playbackSpeed;
        await new Promise(r => setTimeout(r, delay));

        const type = event.e || event.type; 
        const key = event.k || event.key;

        if (type === "KEY_DOWN") {
            if (key === "Backspace") currentText = currentText.slice(0, -1);
            else if (key === "Enter") currentText += "\n";
            else if (key === "Tab") currentText += "\t";
            else if (key.length === 1) currentText += key;
        } else if (type === "WARNING") {
            screen.style.background = "#550000";
            setTimeout(() => screen.style.background = "", 200);
        }
        screen.innerText = currentText;
        screen.scrollTop = screen.scrollHeight;
    }
    isPlaying = false;
});

btnReset.addEventListener('click', () => {
    screen.innerText = "";
    isPlaying = false;
});