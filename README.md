# T.R.A.C.E. — Time-Resolved Analysis & Coding Evaluation System

**T.R.A.C.E.** is an Electron-based desktop application designed for proctored coding exams, local multi-language code execution, mock technical interviews, and keystroke-level session forensics. It supports three user roles—**Students**, **Faculty**, and **Casual Coders**—backed by Firebase Firestore and local compilers (`javac`/`java`, `gcc`, `g++`, and `python`).

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Security Notes](#security-notes)
- [License](#license)

---

## Features

### 1. Role-Based Authentication (`login.html`)
- Unified frameless desktop login & sign-up experience with Dark/Light mode toggle.
- Role selection for **Student**, **Faculty**, and **Casual** workspaces, routing each role to its dedicated dashboard.

### 2. Student Dashboard (`index.html`)
- **Scheduled Assessments**: View upcoming batch exams, launch timed assessments, and receive assigned question sets (Set A, B, or C).
- **Proctored Exam Mode**: Monitors focus loss, tab switching, and clipboard activity with configurable warning limits.
- **Built-in Practice Lab**: Write, compile, and run code locally in **Java**, **C**, **C++**, and **Python** with custom `stdin` support using the Ace code editor.
- **Cloud Submissions**: Automatically uploads code and session telemetry to Firebase Firestore.

### 3. Faculty Dashboard (`teacher.html`)
- **Batch & Student Management**: Create student batches and manage enrollments.
- **Exam Scheduling & Paper Designer**: Schedule, reschedule, or delete exams and assemble randomized multi-set question papers (**Set A**, **Set B**, **Set C**).
- **Results & Analytics**: Inspect student submissions, scores, integrity flags, and Chart.js performance visualizations.

### 4. Casual IDE & Mock Interview Mode (`casual.html`)
- **Local Coding Workspace**: Distraction-free Ace editor with local compilation and execution.
- **Mock Technical Interviews**: Loads curated DSA problems from `questions.json` (11 problems across Arrays, Stack, LinkedList, DP, Strings, Math, and Trees) with Java driver-code hoisting, sample & hidden test case evaluation, anti-cheat focus alerts, and automated feedback.

### 5. Examiner Playback & Forensics (`playback.html`, `playback.js`)
- **Keystroke Replay**: Load exported `trace_session_*.json` logs and replay a candidate's coding session chronologically.
- **Behavioral Metrics**:
  - **Hesitation Index**: Percentage of total session time spent idle (gaps > 2s).
  - **Integrity Score**: Scored out of 100 based on paste/alert/warning events.
  - **Typing Rhythm Chart**: Keystroke activity plotted in 5-second buckets via Chart.js.
- **PDF Export**: Print-optimized layout for generating exam audit reports.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop Runtime | [Electron](https://www.electronjs.org/) (`^39.2.7`) |
| Database / Backend | [Firebase Firestore](https://firebase.google.com/docs/firestore) (`^12.7.0`) |
| Code Editors | Ace Editor (`1.32.7`), CodeMirror |
| Data Visualization | Chart.js |
| Local Compilers | `javac`/`java` (Java), `gcc` (C), `g++` (C++), `python` (Python) |
| Configuration | `dotenv` (`^17.2.3`) |
| End-to-End Testing | [Playwright](https://playwright.dev/) (`@playwright/test` `^1.58.2`) |

---

## Project Structure

```text
.
├── main.js                # Electron main process, IPC handlers, local compiler & interview evaluator
├── db.js                  # Shared Firebase Firestore initialization (env-driven)
├── login.html             # Primary login & sign-up UI (loaded on app startup)
├── login.js               # Alternate role-based login helper module
├── index.html             # Student Dashboard (exams, proctoring, practice lab)
├── teacher.html           # Faculty Dashboard (batches, test designer, results & analytics)
├── casual.html            # Casual IDE & Mock Interview workspace
├── playback.html          # Examiner session replay & forensics UI
├── playback.js            # Keystroke replay engine, hesitation/integrity metrics & Chart.js graph
├── renderer.js            # Legacy CodeMirror renderer for practice/test/interview workflows
├── seed.html              # Utility page for seeding sample Java coding problems into Firestore
├── questions.json         # Pre-built DSA interview problem bank (starter code, drivers, test cases)
├── tests/
│   └── login.spec.js      # Playwright Electron E2E test suite
├── playwright.config.js   # Playwright configuration for Electron testing
├── .env.example           # Template for required environment variables
├── .gitignore             # Excludes .env, node_modules, and Playwright artifacts
└── package.json           # Project metadata, scripts, and dependencies
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Firebase Project** with **Cloud Firestore** enabled
- Local language toolchains (for code execution & interview evaluation):
  - **Java JDK** (`javac` and `java` in `PATH`) — required for Java execution & mock interview evaluation
  - **GCC / G++** (`gcc` and `g++` in `PATH`) — for C and C++ execution
  - **Python 3** (`python` in `PATH`) — for Python execution

---

## Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Ansh280406/trace-desktop.git
   cd trace-desktop
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate your Firebase credentials (and optional Gemini/test credentials):
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

---

## Environment Variables

All API keys and credentials are loaded from `.env` (which is excluded from version control via `.gitignore`).

| Variable | Required | Description |
| --- | --- | --- |
| `FIREBASE_API_KEY` | Yes | Firebase Web API key |
| `FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain (e.g., `your-project.firebaseapp.com`) |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `FIREBASE_STORAGE_BUCKET` | Yes | Firebase storage bucket |
| `FIREBASE_MESSAGING_SENDER_ID` | Yes | Firebase Cloud Messaging sender ID |
| `FIREBASE_APP_ID` | Yes | Firebase Web App ID |
| `FIREBASE_MEASUREMENT_ID` | Optional | Firebase Analytics measurement ID |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (if extending AI features) |
| `TEST_USER_EMAIL` | For E2E tests | Valid student account email in Firestore for Playwright login test |
| `TEST_USER_PASSWORD` | For E2E tests | Corresponding password for the Playwright student test account |

---

## Running the Application

Start the Electron desktop application:

```bash
npm start
```

The app launches directly into `login.html`. Ensure your `.env` file is populated before starting so Firebase initializes properly.

---

## Testing

Playwright is configured to launch the Electron app directly via `_electron`:

```bash
# Run the Playwright Electron E2E test suite
npm test

# Open the HTML test report
npm run test:report
```

> **Note:** Make sure `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` in `.env` match an existing student user in your Firestore `users` collection before running `npm test`.

---

## Security Notes

- **No hardcoded keys or credentials**: All Firebase configuration values, API keys, and test credentials are read from `.env` via `dotenv` and are never committed to source control.
- **Production hardening**: Before deploying to a live exam environment, consider replacing plaintext password checks in Firestore with **Firebase Authentication**, enabling **Firestore Security Rules**, and enabling `contextIsolation: true` with a dedicated Electron `preload.js` script.

---

## License

ISC License — Created by **Ansh Mehta**.
