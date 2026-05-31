# Bridgelyn - Local Development Guide

This guide will help you set up and run the Bridgelyn project locally in **VS Code**.

## 1. Prerequisites

Ensure you have the following installed:
*   **Node.js** (v18 or higher)
*   **npm** (comes with Node.js)

## 2. Getting Started

1.  **Download the Project:**
    *   Extract the project ZIP file.
    *   Open the folder in **VS Code**.

2.  **Install Dependencies:**
    Open your terminal in VS Code and run:
    ```bash
    npm install
    ```

3.  **Configure Environment Variables:**
    *   Create a new file named `.env` in the root directory.
    *   Copy the content from `.env.example` into your new `.env` file.
    *   **Fill in your API keys:**
        *   `GEMINI_API_KEY`: Get one for free at the developer site.
        *   `VITE_GEMINI_API_KEY`: Use the same key as above.
        *   `RESEND_API_KEY`: (Optional) Required for email notifications. Get one at [resend.com](https://resend.com/).

4.  **Run the Development Server:**
    ```bash
    npm run dev
    ```
    The app will be available at `http://localhost:3000`.

## 3. Project Structure

*   `src/`: React frontend components and logic.
*   `server.ts`: Express backend server (handles API routes and serves the frontend).
*   `firebase-applet-config.json`: Public configuration for Firebase (Auth and Firestore).
*   `firestore.rules`: Security rules for your Firestore database.

## 4. Key Features

*   **AI Resume Checker:** Uses advanced Gemini intelligence to analyze resumes and give precise alignment recommendations.
*   **AI Chatbot (Jo):** Career companion with Google Search grounding.
*   **Media Intelligence:** Multimodal analysis for images, video, and audio assets.
*   **Student Showcase:** Portfolio and project display for students.

## 5. Deployment

This project is configured to run on all leading Node.js and containerized application hosts, containing native configurations for Google Cloud Run, Vercel, and modern container build environments.

---
*Created by Jeril Joy Joseph*
