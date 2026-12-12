# AI Prompt & Conversation History (`prompts/`)

This directory preserves the complete, unedited AI-assisted development transcripts for **EventSphere** in accordance with the Incubyte Assessment **AI Usage Policy**:

> *"Put your AI chat history in a `prompts/` folder at the root of your repository, exactly as your tool exports or saves it (for example `.md`, `.json`, `.jsonl` or `.txt` files), or as public share links. Include every session you used on this assessment. Do not summarise, edit or convert it; summarised or edited history may lead to immediate rejection. You may redact credentials, personal information and local file paths."*

---

## Directory Structure

```text
prompts/
├── README.md
├── Antigravity/
│   ├── transcript_full.jsonl
│   └── subagents/
│       ├── browser-design-reference-inspector.jsonl
│       ├── image-generator-concert-sports.jsonl
│       ├── image-generator-theatre-culture.jsonl
│       └── image-generator-tech-conference.jsonl
└── ChatGPT/
    └── README.md
```

---

## Included Sessions

### 1. Antigravity (`prompts/Antigravity/`)
- **`transcript_full.jsonl`**: Raw, verbatim Antigravity main coding session log (`1,665` JSONL entries), saved in native `.jsonl` format with zero summarization or rewrites.
- **`subagents/`**: Complete raw `.jsonl` logs from all four Antigravity subagents spawned during design inspection and curated event-cover image generation.
- **Redactions Applied Only**: Runtime secrets/credentials from `.env`, personal email addresses (`[REDACTED_EMAIL]`), and local Windows user profile directory names (`Users\<USER>`).

### 2. ChatGPT (`prompts/ChatGPT/`)
- Dedicated directory for the raw ChatGPT planning/prompt-design conversations (`Phases 1–7` & architecture discussions), exported via ChatGPT Settings → Data Controls → Export Data (`.json` / `.html` / `.md` / `.txt`) or listed as public ChatGPT share links in `prompts/ChatGPT/README.md`.
