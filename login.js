// --- 1. IMPORT FIREBASE (The Electron Way) ---
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, addDoc, query, where, getDocs } = require("firebase/firestore");

// --- 2. CONFIGURATION ---
const firebaseConfig = {
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID
};

// --- 3. INITIALIZE ---
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let currentLoginRole = null;

// --- 4. HELPER FUNCTIONS ---
function dimBackground(isDimmed) {
    const container = document.getElementById('mainContainer');
    if (isDimmed) container.classList.add('dimmed');
    else container.classList.remove('dimmed');
}

function openLoginForm(role, title, color) {
    currentLoginRole = role;
    dimBackground(true);
    document.getElementById('loginFormCard').classList.add('active');
    document.getElementById('loginHeader').innerText = title;
    document.getElementById('loginSubmitBtn').style.background = color;
}

function closeForms() {
    currentLoginRole = null;
    dimBackground(false);
    document.getElementById('loginFormCard').classList.remove('active');
    document.getElementById('signupFormCard').classList.remove('active');
    document.getElementById('loginForm').reset();
    document.getElementById('signupForm').reset();
}

// --- 5. EVENT LISTENERS ---
document.getElementById('btnStudent').onclick = () => openLoginForm('student', 'Student Login', '#3498db');
document.getElementById('btnTeacher').onclick = () => openLoginForm('teacher', 'Teacher Login', '#2c3e50');
document.getElementById('btnCasual').onclick = () => openLoginForm('casual', 'Coder Login', '#9b59b6');

document.getElementById('btnOpenSignup').onclick = () => {
    dimBackground(true);
    document.getElementById('signupFormCard').classList.add('active');
};

document.getElementById('btnCloseLogin').onclick = closeForms;
document.getElementById('btnCloseSignup').onclick = closeForms;

// --- 6. SIGN UP LOGIC ---
document.getElementById('signupForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = "Saving...";

    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const role = document.getElementById('signupRole').value;
    const password = document.getElementById('signupPassword').value;

    try {
        await addDoc(collection(db, "users"), {
            name, email, role, password, createdAt: new Date()
        });
        alert("Account Created! Please Log In.");
        closeForms();
    } catch (err) {
        alert("Error: " + err.message);
    } finally {
        btn.innerText = originalText;
    }
};

// --- 7. LOGIN LOGIC ---
document.getElementById('loginForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginSubmitBtn');
    const originalText = btn.innerText;
    btn.innerText = "Verifying...";

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const q = query(
            collection(db, "users"),
            where("email", "==", email),
            where("password", "==", password),
            where("role", "==", currentLoginRole)
        );

        const snap = await getDocs(q);

        if (!snap.empty) {
            const userData = snap.docs[0].data();
            
            // Save Session
            sessionStorage.setItem('userName', userData.name);
            sessionStorage.setItem('userEmail', userData.email);
            sessionStorage.setItem('userRole', userData.role);

            // --- REDIRECT FIX (Using ./ and assign) ---
            if (userData.role === 'teacher') {
                window.location.assign('./teacher.html');
            } else if (userData.role === 'casual') {
                window.location.assign('./casual.html');
            } else {
                window.location.assign('./index.html');
            }

        } else {
            alert("Login Failed. Please check your credentials.");
        }
    } catch (err) {
        console.error(err);
        alert("Login Error: " + err.message);
    } finally {
        btn.innerText = originalText;
    }
};