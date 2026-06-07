# AI English Speaking Coach Demo

A browser-based English speaking practice demo for scenario-driven conversation training.

## Demo Video

Video link: [English Speaking Coach demo walkthrough](https://github.com/dailei-dl/ai-english-speaking-coach-demo/releases/download/v1.0-demo/english-speaking-coach-demo.mp4)

The video demonstrates scenario switching, AI-led conversation, speech/text input fallback, real-time scoring, correction feedback, and after-class summary.

## Features

- Scenario selection: job interview, restaurant ordering, business meeting, and travel help desk
- Real-time speech conversation through browser speech recognition and speech synthesis
- Four-part speaking assessment: fluency, pronunciation, grammar, and expression
- Grammar and expression correction with instant, balanced, or after-class timing
- Session summary with overall score, WPM, filler rate, goal coverage, and practice plan

## Run Locally

```bash
npm install
npm run serve
```

Open:

```text
http://127.0.0.1:4173
```

## Tests

```bash
npm test
npm run test:ui
```

The UI smoke test expects the local server to be running on port `4173`.

## Dependencies

Runtime:

- Browser Web Speech APIs: speech recognition and speech synthesis in supported browsers
- No production backend dependency for the demo

Development and verification:

- `http-server`: local static server
- `playwright`: browser smoke testing and demo material capture
- Node.js built-in `node:test`: unit tests
- FFmpeg: local demo video assembly
- Windows SAPI voice: local narration audio generation in `scripts/create-demo-video.ps1`

## Original Work Statement

The scenario design, scoring heuristics, correction rules, conversation flow, interface layout, tests, README, and demo generation script in this repository were created for this submission. Third-party dependencies are limited to the tools listed above and are used only for local serving, testing, browser automation, and video assembly.

## PR and Commit Policy

New features should be added through pull requests instead of direct commits to `main`.

Each PR should cover one focused change and include:

- Title: one sentence describing the change
- Feature description: what the change does and how to use it
- Implementation notes: key technical choices or logic
- Test method: commands or manual steps used to verify the change

## Notes

This is a front-end demo. It uses browser Web Speech APIs and a local scoring engine so the demo can run without a backend service. In production, the speech recognition, pronunciation scoring, and feedback engine can be connected to dedicated ASR, pronunciation assessment, and LLM services.
