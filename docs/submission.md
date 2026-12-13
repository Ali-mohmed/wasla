# Submission text (for the Devpost form)

Paste the section below into the submission description. Keep the two links at the end.

---

## Wasla: an Arabic-first kit for the open agentic web

The open agentic web is being built in English. Wasla (وصلة, "a connection") is the layer
that lets an Arabic website join it properly, demonstrated by two fictional Cairo shops on
two different origins.

**Two sites, one graph, two languages.** Koshary Hajj Sayed is a koshary shop with a real
menu, cart and order form, and an assistant that answers only from the page's own data.
Nile Sweets is the sweets shop next door, publishing one honest read: what is available
tonight, with prices per kilo. The koshary assistant asks it directly, after the visitor
approves a consent card that names the other site and the exact request.

**The language button is not a translation.** The same agent graph is published twice,
Arabic and English. Pressing EN switches which published network the browser runtime runs,
so an English visitor's model reads English tool descriptions, English instructions and
English refusals, and an Arabic visitor's model reads Arabic ones. The cart survives the
switch.

**The kit** is the reusable part, and it is the piece other Arabic publishers need:

- Arabic-Indic digit handling, tatweel and harakat stripping, and a time parser that reads
  "٧:٣٠ م" as 19:30, so Arabic input does not fail a tool's schema.
- The language switch, with a shareable `?lang=` address.
- An Arabic heading for the runtime's English consent card, added without hiding the
  English.
- Right-to-left design tokens, with three colours that only ever mean read, write and
  irreversible.
- A parity check that fails when the two language publications stop being the same graph.

## Two findings for the specification

**One manifest, one network.** The runtime always runs the first network in a manifest
(`runtime/engine.js`, `manifest.networks[0]`), so a single manifest cannot publish two
languages a page can choose between. Wasla publishes one manifest per language and the page
boots the runtime against the matching folder. A `network` argument to `boot()`, or a
`default_network` field, would close this, and it decides whether a site can be
multilingual at all.

**The build checks are written for English.** `build_network.mjs` verifies the shared
instruction blocks by matching the reference template's English phrases word for word, so
an Arabic network cannot pass unchanged. This project keeps the canonical safety line and
the partner rules verbatim in English and writes everything the site owns in Arabic. A
checksum or a placeholder check would verify any language without special-casing one.

## What is honest about it

- The runtime's own chrome is English: the settings panel, the chat placeholder and the
  consent card's buttons come from `runtime/ui.js`, which has no message catalogue. The
  site adds an Arabic "start in half a minute" card above the panel and an Arabic heading
  above the consent card, and leaves the English visible. Translating the runtime properly
  means forking it, and the project's own skill says not to.
- No model has run this yet. Every conversation in the repository was produced with a
  scripted router in `dev/`, which proves the plumbing, not a particular model's tool
  calling. The first real model to run it is the visitor's.
- The default model is a free one, because the site cannot pay for inference and a judge
  should not have to either. The fix for a fumbling free model is the model name in the
  manifest, not the code.
- Both shops are fictional, the order is a simulation, and both pages say so in both
  languages.

## Built with

Plain JavaScript, no framework and no build step for the site itself. The browser runtime
is Cognizant AI Lab's `agentify-website` runtime, copied unchanged under Apache 2.0, and
the networks are built with that project's script against the Open Agentic Web MVP Profile
0.3. The kit and both sites are MIT. Hosted on Vercel's free tier. No paid service is used
anywhere, and no model key belongs to the project.

## Links

- Koshary Hajj Sayed (Arabic): https://wasla-koshary.vercel.app/
- The same site in English: https://wasla-koshary.vercel.app/?lang=en
- Nile Sweets, the partner site: https://wasla-sweets.vercel.app/
- Source, README and the kit: https://github.com/Ali-mohmed/wasla
- Demonstration video: to be added. The rules require it uploaded to and publicly visible on
  YouTube, with the link on the submission form, so a direct file link will not do. The cut
  file is `wasla-demo.mp4` (68 seconds, English captions, no narration) and the same file is
  served on the site at https://wasla-koshary.vercel.app/assets/demo.mp4 until it is uploaded.
