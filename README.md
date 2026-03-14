# English Reader with Hebrew Tooltip
        
- Main Goal  
  A simple English reading tool that:  
  1. Reads pasted text aloud.  
  2. Allows clicking individual words to see a Hebrew translation in a floating tooltip.  

- Page Layout  
  • Centered container.  
  • Multiline text input at the top for pasting English text.  
  • “Play” button below the input.  
  • Display area underneath that renders the text as individually clickable words.  
  • Minimal, clean design with good spacing and a readable font.  
  • Responsive layout.  

- Text‑to‑Speech Feature  
  • Use the browser SpeechSynthesis API.  
  • Cancel any ongoing speech before starting new playback.  
  • Speak the full text when the Play button is pressed.  

- Word Splitting Logic  
  • Accept a full paragraph of text.  
  • Split it into individual words while preserving punctuation.  
  • Produce an array of word objects, each with a unique identifier.  

- Interactive Text Component  
  • Render each word as a clickable span.  
  • Add a slight hover effect (subtle underline or color change).  
  • Maintain proper spacing between words.  

- Translation Feature  
  • When a word is clicked, call Floot AI internally with the prompt:  
    “Translate the English word “{word}” into Hebrew as used in this sentence: “{fullSentence}”. Return only the Hebrew translation. No explanation.”  
  • Return only the Hebrew word.  

- Tooltip Behavior  
  • Show a small floating tooltip near the clicked word.  
  • Tooltip should have rounded corners, a light background, and a small shadow.  
  • Disappear when clicking anywhere else.  
  • Only one tooltip visible at a time.  

- State Management  
  • Keep everything client‑side.  
  • No endpoints needed.  
  • No external APIs.  
  • No modification of the root or entry component.  

- Code Organization  
  • Use helpers for logic and a component for UI.  
  • Keep architecture clean and modular.  
  • Use TypeScript.  

- Final Result  
  A simple, smooth reading experience: paste text, press Play to hear it, and click any word to see the Hebrew translation instantly.

Made with Floot.

# Instructions

For security reasons, the `env.json` file is not pre-populated — you will need to generate or retrieve the values yourself.  

For **JWT secrets**, generate a value with:  

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then paste the generated value into the appropriate field.  

For the **Floot Database**, download your database content as a pg_dump from the cog icon in the database view (right pane -> data -> floot data base -> cog icon on the left of the name), upload it to your own PostgreSQL database, and then fill in the connection string value.  

**Note:** Floot OAuth will not work in self-hosted environments.  

For other external services, retrieve your API keys and fill in the corresponding values.  

Once everything is configured, you can build and start the service with:  

```
npm install -g pnpm
pnpm install
pnpm vite build
pnpm tsx server.ts
```
