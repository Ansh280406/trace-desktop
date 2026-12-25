const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
require('dotenv').config();

// Load pre-built questions
let questions = [];
try {
    const questionsData = fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8');
    questions = JSON.parse(questionsData);
    console.log(`Loaded ${questions.length} questions`);
} catch (error) {
    console.error('Failed to load questions.json:', error);
    questions = [];
}

let mainWindow;

// ---------------- WINDOW ----------------
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        frame: false,
        titleBarStyle: 'hidden',
        backgroundColor: '#1e1e1e',
        icon: path.join(__dirname, 'icon.png'),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webSecurity: false
        }
    });

    mainWindow.loadFile('login.html');
    mainWindow.setMenuBarVisibility(false);

    ipcMain.on('minimize-window', () => mainWindow.minimize());
    ipcMain.on('maximize-window', () => {
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        else mainWindow.maximize();
    });
    ipcMain.on('close-window', () => mainWindow.close());
}

app.whenReady().then(createWindow);

// ---------------- EXISTING SESSION SAVE ----------------
ipcMain.on('save-session', (event, data) => {
    const fileName = `trace_session_${Date.now()}.json`;
    const filePath = path.join(app.getPath('desktop'), fileName);
    fs.writeFile(filePath, JSON.stringify(data, null, 2), (err) => {
        event.reply('save-status', { success: !err, path: filePath });
    });
});

// ---------------- COMPILER (EXISTING) ----------------
ipcMain.handle('run-code', async (event, { language, code, filename, input }) => {
    const tempDir = app.getPath('temp');
    const fileName = filename || (language === 'java' ? 'Main.java' : language === 'c' ? 'main.c' : language === 'cpp' ? 'main.cpp' : 'script.py');
    const filePath = path.join(tempDir, fileName);
    const inputPath = path.join(tempDir, 'input.txt');

    fs.writeFileSync(filePath, code);
    fs.writeFileSync(inputPath, input || "");

    let command = "";
    if (language === 'java') {
        const className = path.parse(fileName).name;
        command = `javac "${filePath}" && java -cp "${tempDir}" ${className} < "${inputPath}"`;
    } else if (language === 'c') {
        const exePath = path.join(tempDir, path.parse(fileName).name + '.exe');
        command = `gcc "${filePath}" -o "${exePath}" && "${exePath}" < "${inputPath}"`;
    } else if (language === 'cpp') {
        const exePath = path.join(tempDir, path.parse(fileName).name + '.exe');
        command = `g++ "${filePath}" -o "${exePath}" && "${exePath}" < "${inputPath}"`;
    } else if (language === 'python') {
        command = `python "${filePath}" < "${inputPath}"`;
    } else {
        return { stdout: '', stderr: 'Unsupported language', code: 1 };
    }

    return new Promise((resolve) => {
        exec(command, (error, stdout, stderr) => {
            resolve({
                stdout: stdout || '',
                stderr: stderr || (error ? error.message : ''),
                code: error ? 1 : 0
            });
        });
    });
});

// =====================================================
// ============ AI INTERVIEW EXTENSION =================
// =====================================================

let currentInterviewProblem = null;

// --------- LOAD RANDOM PRE-BUILT QUESTION ---------
ipcMain.handle("generate-interview-problem", async () => {
    if (questions.length === 0) throw new Error("No questions available");
    const randomIndex = Math.floor(Math.random() * questions.length);
    currentInterviewProblem = questions[randomIndex];
    return currentInterviewProblem;
});

// --------- GET ALL QUESTIONS (FOR IMPORT) ---------
ipcMain.handle("get-all-questions", async () => {
    return questions;
});

// --------- CODE EVALUATION SYSTEM ---------
// --------- CODE EVALUATION SYSTEM ---------
ipcMain.handle("evaluate-interview", async (event, userCode) => {
    if (!currentInterviewProblem) return { tests: [] };

    // 1. Basic Validation: Reject Empty Code
    if (!userCode || userCode.replace(/\s+/g, '').length < 10) {
        return {
            tests: (currentInterviewProblem.sampleTests || []).map(tc => ({
                input: tc.input,
                expected: tc.output,
                actual: "No code provided",
                pass: false
            }))
        };
    }

    const tempDir = app.getPath('temp');
    const inputPath = path.join(tempDir, 'input.txt');
    const allTests = [...(currentInterviewProblem.sampleTests || []), ...(currentInterviewProblem.hiddenTests || [])];
    const results = [];

    // 2. Prepare File Paths
    // We assume Java for now as per the starter code, or auto-detect if we had a language selector.
    // The previous implementation inferred it. Let's assume Java since starterCode is Java.
    // Ideally we should pass language from frontend. For now, default to Java.
    const language = 'java';
    const fileName = 'Main.java';
    const filePath = path.join(tempDir, fileName);

    // 3. Combine Driver Code + User Code WITH IMPORT HOISTING
    const driverCode = currentInterviewProblem.driverCode || "";

    // Extract imports to avoid syntax errors (imports must be at top)
    const driverImports = driverCode.match(/^import\s+.*;/gm) || [];
    const driverBody = driverCode.replace(/^import\s+.*;/gm, "").trim();

    const userImports = userCode.match(/^import\s+.*;/gm) || [];
    const userBody = userCode.replace(/^import\s+.*;/gm, "").trim();

    // Combine unique imports
    const allImports = [...new Set([...driverImports, ...userImports])].join("\n");

    // Construct final file content: Imports -> User Class -> Driver Class
    const fullSource = allImports + "\n\n" + userBody + "\n\n" + driverBody;

    fs.writeFileSync(filePath, fullSource);

    // 4. Compile ONCE
    // Compile logic similar to run-code
    try {
        if (language === 'java') {
            await new Promise((resolve, reject) => {
                exec(`javac "${filePath}"`, (error, stdout, stderr) => {
                    if (error) reject(stderr);
                    else resolve();
                });
            });
        }
        // Add C/C++/Python support here if needed based on question type
    } catch (compileError) {
        // Compilation Failed
        return {
            tests: allTests.map(tc => ({
                input: tc.input,
                expected: tc.output,
                actual: "Compilation Error:\n" + compileError,
                pass: false
            }))
        };
    }

    // 5. Run Against Each Test Case
    for (const tc of allTests) {
        // Append newline to input
        fs.writeFileSync(inputPath, (tc.input || "") + "\n");

        let command = "";
        if (language === 'java') {
            command = `java -cp "${tempDir}" Main < "${inputPath}"`;
        }

        try {
            const { stdout, stderr } = await new Promise((resolve) => {
                exec(command, (error, stdout, stderr) => {
                    resolve({ stdout: stdout || "", stderr: stderr || "" });
                });
            });

            const actualOutput = stdout.trim();
            const expectedOutput = (tc.output || "").trim();

            // Loose comparison
            const pass = actualOutput === expectedOutput;

            // Log stderr only if failed
            results.push({
                input: tc.input,
                expected: tc.output,
                actual: pass ? actualOutput : (stderr ? `Runtime Error: ${stderr}` : actualOutput),
                pass: pass
            });

        } catch (runErr) {
            results.push({
                input: tc.input,
                expected: tc.output,
                actual: "Execution Error",
                pass: false
            });
        }
    }

    return { tests: results };
});

// --------- FEEDBACK GENERATION ---------
ipcMain.handle("generate-feedback", async (event, { code, results, problem }) => {
    const passedCount = results.filter(r => r.pass).length;
    const totalCount = results.length;

    if (passedCount === totalCount) {
        return "Excellent! All test cases passed. Your solution is working correctly.";
    } else if (passedCount > totalCount / 2) {
        return `Good progress! ${passedCount}/${totalCount} tests passed. Review the failing cases and check your logic.`;
    } else if (passedCount > 0) {
        return `Some tests passed (${passedCount}/${totalCount}), but there are issues. Check your algorithm and edge cases.`;
    } else {
        return "No tests passed. Review your code structure and logic. Make sure you're implementing the required solution.";
    }
});

// ---------------- CLEAN EXIT ----------------
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});