# Poker AI Pro

A fast static website for poker study with AI-assisted hand review and built-in pro tools.

## What it includes

- Competitor-informed positioning
- Pot odds calculator
- Outs/equity estimator
- Bankroll planner
- Session EV tracker
- Range matrix
- Local study notes
- AI hand analysis panel (BYOK, browser-local only)
- PostHog-ready analytics hook

## Competitor notes

Based on review of:
- GTO Wizard
- PokerSnowie
- PokerCoaching
- Upswing Poker
- DTO Poker

Positioning goal: less content sprawl, faster workflow, more practical tools in one place.

## PostHog setup

Before deploy, set a key in `index.html`:

```html
window.POSTHOG_KEY = "phc_your_key_here";
window.POSTHOG_HOST = "https://eu.i.posthog.com";
```

Or inject via a small config script later.

## AI coach

The AI coach uses the OpenAI Chat Completions API directly from the browser.

Important:
- API key is stored only in the current browser session input unless you customize it.
- For production hardening, move this behind a small serverless proxy.

## Deploy

This project is static and works great on GitHub Pages, Cloudflare Pages, or Netlify.
