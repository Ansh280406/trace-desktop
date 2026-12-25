const { ipcRenderer } = require('electron');
const { db, doc, setDoc } = require('./db.js');

/* ================= CODEMIRROR ================= */
const editorContainer = document.getElementById('editor-container');
const editor = CodeMirror(editorContainer, {
    lineNumbers: true,
    mode: "text/x-csrc",
    theme: "dracula",
    autoCloseBrackets: true,
    matchBrackets: true,
    indentUnit: 4,
    value: "// Loading T.R.A.C.E. IDE...\n"
});

/* ================= UI ELEMENTS ================= */
const termOutput = document.getElementById('term-output');
const btnRun = document.getElementById('btn-run');
const btnSubmitTrigger = document.getElementById('btn-submit-trigger');
const langSelect = document.getElementById('lang-select');
const customInputBox = document.getElementById('custom-input');
const useCustomInput = document.getElementById('use-custom-input');
const tabFilename = document.getElementById('tab-filename');

const instructionsPanel = document.getElementById('instructions-panel');
const problemPanel = document.getElementById('problem-panel');
const chkAgree = document.getElementById('chk-agree');
const btnStartTest = document.getElementById('btn-start-test');
const modeLabel = document.getElementById('mode-label');
const testCasesContainer = document.getElementById('test-cases');

const modalOverlay = document.getElementById('modal-overlay');
const btnConfirmYes = document.getElementById('btn-confirm-yes');
const btnConfirmNo = document.getElementById('btn-confirm-no');

/* ================= SESSION ================= */
const studentReg = localStorage.getItem('studentReg') || "UNKNOWN";
let timerInterval = null;
let currentMode = 'practice';
let pendingMode = '';
let sessionLogs = [];

/* ================= NAV ================= */
const navPractice = document.getElementById('nav-practice');
const navTest = document.getElementById('nav-test');
const navInterview = document.getElementById('nav-interview');

/* ================= AI STATE ================= */
let currentAIInterview = null;
let interviewEvaluated = false;

/* ================= MODE HANDLING ================= */
function setMode(mode) {
    currentMode = mode;
    navPractice.classList.remove('active');
    navTest.classList.remove('active');
    navInterview.classList.remove('active');
    problemPanel.style.display = 'none';
    instructionsPanel.style.display = 'none';
    clearInterval(timerInterval);

    if (mode === 'practice') {
        navPractice.classList.add('active');
        modeLabel.innerText = "Practice Lab";
        editor.setOption("readOnly", false);
        interviewEvaluated = false;

        if (langSelect.value === 'c') {
            editor.setValue("#include <stdio.h>\n\nint main() {\n    printf(\"Hello T.R.A.C.E\");\n    return 0;\n}");
            tabFilename.innerText = "practice.c";
        } else {
            editor.setValue("public class Main {\n    public static void main(String[] args) {\n    }\n}");
            tabFilename.innerText = "Main.java";
        }

    } else {
        if (mode === 'test') navTest.classList.add('active');
        if (mode === 'interview') navInterview.classList.add('active');

        pendingMode = mode;
        instructionsPanel.style.display = 'block';
        editor.setValue("// 🔒 LOCKED SESSION\n// Read instructions to unlock.");
        editor.setOption("readOnly", "nocursor");
        chkAgree.checked = false;
        btnStartTest.classList.remove('ready');
    }
}

navPractice.addEventListener('click', () => setMode('practice'));
navTest.addEventListener('click', () => setMode('test'));
navInterview.addEventListener('click', () => setMode('interview'));

/* ================= START ================= */
chkAgree.addEventListener('change', () => {
    chkAgree.checked ? btnStartTest.classList.add('ready') : btnStartTest.classList.remove('ready');
});

btnStartTest.addEventListener('click', async () => {
    instructionsPanel.style.display = 'none';
    problemPanel.style.display = 'block';
    editor.setOption("readOnly", false);
    sessionLogs.push({ t: Date.now(), e: "EXAM_STARTED", mode: pendingMode });

    if (pendingMode === 'test') {
        modeLabel.innerText = "Live Assessment";
        loadTestQuestion();
    }

    if (pendingMode === 'interview') {
        modeLabel.innerText = "Mock Interview";
        await loadInterviewQuestion();
        startTimer(45 * 60);
    }
});

/* ================= STATIC TEST ================= */
function loadTestQuestion() {
    document.getElementById('problem-title').innerText = "1. Two Sum";
    document.getElementById('problem-desc').innerHTML = `<p>Sum N integers.</p>`;
    testCasesContainer.innerHTML =
        `<div style="background:#333;padding:5px;">INPUT<br>3<br>10 20 30</div>
         <div style="background:#333;padding:5px;margin-top:5px;">EXPECTED<br>60</div>`;

    editor.setValue(`#include <stdio.h>
int main(){
    int n,sum=0,x;
    scanf("%d",&n);
    for(int i=0;i<n;i++){scanf("%d",&x);sum+=x;}
    printf("%d",sum);
}`);
}

/* ================= AI INTERVIEW ================= */
async function loadInterviewQuestion() {
    termOutput.innerText = "> Generating AI interview problem...\n";
    testCasesContainer.innerHTML = "";

    currentAIInterview = await ipcRenderer.invoke("ai-generate-interview-problem");

    document.getElementById('problem-title').innerText = currentAIInterview.title;
    document.getElementById('problem-desc').innerHTML =
        `<p>${currentAIInterview.description}</p>
         <h3 id="timer-display" style="color:#ff4444">45:00</h3>`;

    currentAIInterview.sampleTests.forEach(tc => {
        testCasesContainer.innerHTML +=
            `<div style="background:#333;padding:5px;margin-bottom:5px;">
                INPUT<br>${tc.input}<br>OUTPUT<br>${tc.output}
            </div>`;
    });

    editor.setValue(currentAIInterview.starterCode);
    editor.setOption("readOnly", false);
    tabFilename.innerText = "Main.java";
}

/* ================= TIMER ================= */
function startTimer(duration) {
    let timer = duration;
    const display = document.getElementById('timer-display');

    timerInterval = setInterval(() => {
        let m = Math.floor(timer / 60);
        let s = timer % 60;
        if (display) display.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        if (--timer < 0) {
            clearInterval(timerInterval);
            submitInterviewEvaluation();
        }
    }, 1000);
}

/* ================= RUN ================= */
btnRun.addEventListener('click', () => {
    const input = useCustomInput.checked ? customInputBox.value.trim() : "";
    termOutput.innerText = "> Compiling & Running...\n";
    ipcRenderer.send('run-code', { language: langSelect.value, code: editor.getValue(), input });
    sessionLogs.push({ t: Date.now(), e: "CODE_RUN" });
});

ipcRenderer.on('code-result', (_, result) => {
    termOutput.innerText = result.error ? `[ERROR]\n${result.error}` : `[OUTPUT]\n${result.output}`;
});

/* ================= SUBMIT ================= */
btnSubmitTrigger.addEventListener('click', () => modalOverlay.style.display = 'flex');
btnConfirmNo.addEventListener('click', () => modalOverlay.style.display = 'none');

btnConfirmYes.addEventListener('click', async () => {
    modalOverlay.style.display = 'none';

    if (currentMode === 'interview' && !interviewEvaluated) {
        await submitInterviewEvaluation();
        return;
    }

    uploadSessionToCloud();
});

/* ================= AI EVALUATION ================= */
async function submitInterviewEvaluation() {
    termOutput.innerText = "> Evaluating solution against AI testcases...\n";

    const results = await ipcRenderer.invoke("ai-evaluate-interview", editor.getValue());
    interviewEvaluated = true;

    let passCount = 0;
    termOutput.innerText = "";

    results.forEach(r => {
        if (r.pass) passCount++;
        termOutput.innerText += `${r.pass ? "✔" : "✘"} Expected: ${r.expected} | Got: ${r.actual}\n`;
    });

    termOutput.innerText += `\nScore: ${passCount}/${results.length}`;
    editor.setOption("readOnly", "nocursor");
}

/* ================= FIREBASE ================= */
async function uploadSessionToCloud() {
    btnSubmitTrigger.disabled = true;
    btnSubmitTrigger.innerText = "UPLOADING...";

    const sessionID = `${studentReg}_${Date.now()}`;
    await setDoc(doc(db, "submissions", sessionID), {
        studentID: studentReg,
        timestamp: new Date().toISOString(),
        mode: currentMode,
        finalCode: editor.getValue(),
        logs: JSON.stringify(sessionLogs)
    });

    alert("✅ Submitted successfully");
    btnSubmitTrigger.innerText = "SUBMITTED";
}

/* ================= EXTRAS ================= */
useCustomInput.addEventListener('change', e => {
    customInputBox.style.display = e.target.checked ? 'block' : 'none';
});

editor.on("change", (_, c) => {
    if (c.origin !== "setValue") sessionLogs.push({ t: Date.now(), e: "TYPE" });
});

/* ================= INIT ================= */
setMode('practice');
