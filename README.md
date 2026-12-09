# AI-Powered Quiz Generator

An interactive web application that generates multiple-choice quizzes from any **topic** or **uploaded/pasted study material**, lets students take the quiz with optional instant feedback, and displays their final score, tailored performance feedback, and question-by-question explanations.

## Features

- **Topic or Study Material Input**: Enter a topic, paste lecture notes, or upload `.txt`, `.md`, `.csv`, `.json`, `.html`, or text-based `.pdf` files.
- **5+ Four-Option MCQs**: Generates 5 to 15 multiple-choice questions, each with 4 distinct options, an identified correct answer, and a brief explanation.
- **Zero-Config Built-in Engine + Optional LLM**: Works immediately out of the box—both in Node.js and as a pure static site on GitHub Pages—using a built-in study-material analyzer and curated topic knowledge packs, and optionally connects to Google Gemini or OpenAI.
- **Interactive Student Quiz Interface**: Question navigator pills, keyboard shortcuts (`1–4` / `A–D`, arrow keys), progress indicator, and optional instant answer check mode.
- **Score, Review & Visual Study Guide Exports**: Final percentage & fraction score, time taken, tiered performance feedback (`Outstanding Mastery`, `Great Job`, `Good Effort`, `Needs Review`), filterable question review, Back to Dashboard navigation, and `.pdf`, `.docx`, `.png`, and `.txt` exports.

## Deploy on GitHub Pages

This project is preconfigured to run 100% client-side when deployed on **GitHub Pages** (no backend server required):

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (recommended).
   - The included workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) runs `npm test` and automatically deploys `./public` to your GitHub Pages URL.
   - *(Alternatively, if you choose **Deploy from a branch → `main` → `/ (root)`**, the root `index.html` automatically redirects visitors to `./public/`.)*

## Local Development (Node.js)

Requires **Node.js 18+** (no external npm dependencies required).

```bash
# Start the local server
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests

```bash
npm test
```

### Optional Server AI Provider Environment Variables

- `GEMINI_API_KEY`: Enables Google Gemini generation by default on the Node server.
- `OPENAI_API_KEY`: Enables OpenAI generation by default on the Node server.
- `PORT`: Custom server port (defaults to `3000`).
