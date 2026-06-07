# AI English Speaking Coach Demo

A browser-based English speaking practice demo for scenario-driven conversation training.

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

## Notes

This is a front-end demo. It uses browser Web Speech APIs and a local scoring engine so the demo can run without a backend service. In production, the speech recognition, pronunciation scoring, and feedback engine can be connected to dedicated ASR, pronunciation assessment, and LLM services.
