---
date: 2026-12-01 06:00:00
templateKey: blog-post
title: Building a sermon prep app
published: False
tags:
  - faith
  - tech
  - webdev
  - sermon-prep
cover: "https://raw.githubusercontent.com/pypeaday/images.pype.dev/main/blog-media/sermon-prep-demo-poster.png"
---

## One place for the text, the research, and the sermon

A few weeks before a [Simeon Trust](https://www.simeontrust.org/) workshop I started
building a notes app for sermon prep, and it's quietly become the center of my whole
study workflow — weekly men's group readings, exegesis worksheets, research notes,
even this blog's pipeline touches it. Here's the 80-second tour:

<video controls preload="metadata" poster="https://cdn.jsdelivr.net/gh/pypeaday/images.pype.dev@main/blog-media/sermon-prep-demo-poster.png" style="width:100%;border-radius:8px" src="https://cdn.jsdelivr.net/gh/pypeaday/images.pype.dev@main/blog-media/sermon-prep-demo.mp4"></video>

## What it actually is

It's a markdown notes app — flat files, no database — where scripture is a
first-class citizen. Type `[[2 cor 4:16` and a formatted ESV quote drops in. But the
quote doesn't go dead on the page: there's a Greek layer underneath it with
word-level Strong's tags, study notes attached to every verse, and clicking a verse
number opens cross-references you can insert with one click.

The part I'm happiest about is the newest piece: research notes are just documents
like everything else, and any reference to one — even a backticked slug in passing —
opens it in a side-by-side pane. So when my notes say "`research-claims-festus-accession`"
I can click it and read the actual claim, verdict, and sources without losing my place.
It sounds small. It's the whole game — a notes app where your research trail is
one click deep instead of scattered across browser tabs.

## The workflow that grew around it

- Weekly men's group readings → a worksheet doc scaffolded from the Simeon questions
- Research accumulates in a claims ledger — one doc per verified historical claim,
  with approved wording, so I stop re-googling whether Festus became procurator in
  58 or 59 every time Acts comes up
- An interactive history dashboard per week (map, timeline, the cast of characters)
  embedded right in a doc
- Finished worksheets export to this blog — you're reading the output of that
  pipeline right now, in a sense

The voiceover is a local text-to-speech model, the video is HTML rendered to MP4
with HyperFrames, and the captures are the real production app, not mockups —
which felt right for a tool whose entire point is that everything in it is real.

_Stack for the curious: Node + Express backend, CodeMirror 6 editor, esbuild bundle,
docker on the homelab behind Traefik. Vim keybindings included, because obviously._
