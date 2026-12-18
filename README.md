# AI Prompt Checker – Chrome & Edge Extension

An AI-powered browser extension that analyzes prompt quality, identifies missing information, and improves prompts using AI.

## Features

- **Prompt Quality Score:** Evaluates prompts on a 0–100 scale.
- **Prompt Analysis:** Checks clarity, context, specificity, and instructions.
- **AI Prompt Improvement:** Rewrites weak prompts into clearer, more effective instructions.
- **Multiple AI Providers:** Supports OpenAI, Anthropic Claude, and Google Gemini.
- **Browser Integration:** Works with Google Chrome and Microsoft Edge.
- **Custom API Settings:** Users can configure their own API keys.
- **Offline Analysis:** Basic prompt scoring works without an API key.
- **Prompt Selection:** Analyze selected text through the browser context menu (if enabled in the extension).

## Tech Stack

- JavaScript
- HTML5
- CSS3
- Chrome Extension API
- Manifest V3
- OpenAI API
- Anthropic API
- Google Gemini API

## Installation

1. Download or clone this repository.
2. Open Chrome and visit `chrome://extensions`.
3. Enable Developer mode.
4. Click Load unpacked.
5. Select the project folder.
6. Open the extension settings.
7. Select an AI provider and enter your own API key.

For Microsoft Edge, visit `edge://extensions` and follow the same process.

## AI Provider Configuration

Supported providers:

- OpenAI
- Anthropic
- Google Gemini

Users must provide their own API keys. Never commit API keys to the repository.

## Project Structure

- `manifest.json` – Extension configuration
- `background.js` – AI API communication
- `analyzer.js` – Prompt quality analysis
- `content.js` – Webpage integration
- `popup.html` / `popup.js` – Extension popup
- `options.html` / `options.js` – Settings management
- `popup.css` / `options.css` – UI styling
- `ui.js` – UI interactions
- `icons/` – Extension icons

## Security

API keys are stored in local browser extension storage. Do not publish personal API keys or credentials. For a publicly distributed extension, consider using a backend to protect API credentials.

## Future Improvements

- Prompt history and saved templates
- More AI provider integrations
- Prompt comparison
- Direct integration with ChatGPT and Gemini input boxes
- Prompt quality suggestions by category

## Author

Developed as a personal project to make AI prompting easier and more effective.