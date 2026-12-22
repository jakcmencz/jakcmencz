<p align="center">
  <img src="./sentinel-ir-banner.png" alt="Sentinel-IR - Give your AI agent a map, not the whole codebase" width="100%">
</p>

## ⭐ One Star. One Repository. One Security Challenge.

In exchange for a ⭐ on both [sentinel-ir](https://github.com/jakcmencz/sentinel-ir) and [sentinel-ir-mcp](https://github.com/jakcmencz/sentinel-ir-mcp), I’ll use an AI agent to review one repository of your choice and look for one potentially critical security or design gap.

### How does it work?

Open an [Issue in the review-request repository](https://github.com/jakcmencz/jakcmencz/issues/new) and include just the name of the repository you’d like me to review. I’ll investigate it and, if I find a meaningful gap, document it in an Issue with the relevant evidence and an explanation.

The AI agent used for this work has model training disabled. Your repository content is not used to train other models.

**One important boundary:** this is an independent, AI-assisted review, not a guarantee of finding a vulnerability or a substitute for testing. You will need to reproduce and verify any findings and run the relevant tests on your side.

No payment. No sales pitch. Just a little contribution to making software safer.

**Good ideas are worth sharing. And sometimes, the best help is free.**

---

<p align="center">
  <img src="./follower-welcome.svg" alt="A colorful one-time fireworks welcome for new followers." width="100%">
</p>

<p align="center">
  <sub>New followers, welcome! The animation plays once when the profile loads; GitHub can't detect who just followed.</sub>
</p>

<p align="center">
  <a href="https://jakcmencz.github.io/jakcmencz/guide/">
    <img src="./guide-card.svg" alt="Meet the Sentinel-IR Guide — ask what it does, explore the playground, and get started." width="100%">
  </a>
</p>

# Give your AI agent a map, not the whole codebase.

Sentinel-IR turns source code into compact structural facts, so AI agents can understand what code does without being handed every line.

[Try the live playground](https://sentinel-ir-playground-dc30c8.gitlab.io/) · [Get the npm package](https://www.npmjs.com/package/sentinel-ir) · [Find the MCP server](https://www.npmjs.com/package/sentinel-ir-mcp)

Hi, I'm Jakub. I'm building Sentinel-IR, a small experiment in giving AI agents useful code context without making them swallow the entire repository first. Less raw source in the prompt, more structure to reason about. And hopefully fewer tokens going on an unnecessary sightseeing tour.

## What is Sentinel-IR?

Think of it as a map of a code file for an AI agent.

Instead of sending an LLM the whole source file, Sentinel-IR uses Tree-sitter to extract a compact structural representation: imports, exports, routes, environment access, filesystem/network/process/crypto operations, and risk signals with source locations.

```text
SOURCE CODE  →  TREE-SITTER AST  →  COMPACT STRUCTURAL IR  →  AI AGENT
```

The library currently supports JavaScript, TypeScript, TSX, Python and Rust.

## Two pieces, one idea

| Project | What it does |
| --- | --- |
| **Sentinel-IR** | The analysis library. Turns source files into compact, structured facts instead of passing the raw file to the model. |
| **Sentinel-IR-MCP** | A local, read-only MCP server that lets compatible AI clients inspect explicitly allowed project folders through three tools: `analyze_code`, `analyze_file` and `analyze_directory`. |

The MCP server is deliberately boring about permissions: it reads only within the folders you allow, applies file and scan limits, and does not edit project files, execute commands or open network connections. An optional audit log stays outside the project and records tool activity plus hashes of analyzed files, not their source code.

## Why bother?

- **Less prompt baggage.** On one of the project's own files, the structural output measured 486 characters from 96,821 characters of source. That's a character-count example, not a promise about billed tokens; tiny files may not benefit.
- **Less untrusted text in context.** Comments, string bodies and function bodies are not copied into the IR. That reduces one prompt-injection route; it does not make prompt injection disappear.
- **Evidence instead of vibes.** Structural facts come from parsed syntax, and risk signals point to the syntax and source line that triggered them.
- **Honest uncertainty.** If parsing is incomplete, the result says so. `risk: "low"` with `analysisStatus: "incomplete"` is not a safety certificate.

## The important fine print

Sentinel-IR is not a complete security scanner and a risk label is not a guarantee that code is safe. The IR is intentionally lossy: it is made for reasoning about code structure, not for reconstructing or rewriting the original source. Some identifiers and literals remain in the output, so the prompt-injection surface is reduced, not removed. Keep normal review, tests and least-privilege controls in the loop. No magic shields. Just a more useful boundary.

## Pick a door and have a look

- [Try Sentinel-IR in your browser](https://sentinel-ir-playground-dc30c8.gitlab.io/) — nothing to install.
- [Sentinel-IR on GitLab](https://gitlab.com/jakubrojicek11/sentinel-ir) — main source repository and development.
- [Sentinel-IR-MCP on GitLab](https://gitlab.com/jakubrojicek11/sentinel-ir-mcp) — the local MCP server and setup instructions.
- [Sentinel-IR on npm](https://www.npmjs.com/package/sentinel-ir) — install the library.
- [Sentinel-IR-MCP on npm](https://www.npmjs.com/package/sentinel-ir-mcp) — install the MCP server.
- [Sentinel-IR on GitHub](https://github.com/jakcmencz/sentinel-ir) — GitHub mirror.
- [Sentinel-IR-MCP on GitHub](https://github.com/jakcmencz/sentinel-ir-mcp) — GitHub mirror.

## A little about how this is built

I'm the project maintainer: I set the direction, write the specs, decide what counts as acceptable evidence, and approve releases. AI coding agents write much of the implementation; tests and CI are part of the deal. The goal is not to pretend AI wasn't involved. The goal is to make the result measurable and reviewable.

Found a useful edge case, a wrong assumption, or a way to make the boundary clearer? Issues and constructive questions are welcome. I'm especially interested in real-world agent workflows, local trust boundaries, and the awkward Windows details that tend to appear five minutes after everyone says “works on my machine”.

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-EA4AAA?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/jakcmencz)

Built with curiosity, tests, and a healthy suspicion of the phrase “probably safe”.
