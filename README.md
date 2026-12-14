# Wasla (وصلة)

**An Arabic-first kit for the open agentic web, and two sites that use it.**

Wasla means "a connection" or "a link". The kit connects an Arabic website to the open
agentic web: it publishes the site's agent network in Arabic, switches the whole page
between Arabic and English by switching which published network runs, keeps Arabic-Indic
digits and Arabic times from breaking tool calls, and puts an Arabic face on the parts of
the runtime that are still English.

Two sites use it, on two origins, because the interesting part of the specification is
what happens between sites:

- **كشري الحاج سيد / Koshary Hajj Sayed** — a koshary shop in Sayeda Zeinah, Cairo. Menu,
  cart, a demo order, and an assistant that answers from the shop's own data.
- **حلواني النيل / Nile Sweets** — the sweets shop next door. It publishes one honest read:
  what is available tonight, with prices per kilo. The koshary assistant asks it directly,
  and the visitor approves that contact on a consent card first.

Everything here is a demonstration. The shops, their menus and their prices are
invented, no money is taken, and nothing is delivered.

## Try it

| Site | Arabic (the default) | English |
| --- | --- | --- |
| Koshary Hajj Sayed | `https://wasla-koshary.vercel.app/` | `https://wasla-koshary.vercel.app/?lang=en` |
| Nile Sweets | `https://wasla-sweets.vercel.app/` | `https://wasla-sweets.vercel.app/?lang=en` |

The pages work without a key: the menu, the cart and the order form are plain JavaScript.
The assistant needs a model, and the site does not pay for one. Open **⚙ إعدادات الموديل**,
press **Connect with OpenRouter**, and approve a key on OpenRouter's page. The key stays in
your browser and never reaches this site's server, because there is no server.

A two-minute tour, in Arabic or English:

1. Ask what is in the koshary, and whether it contains gluten. The answer comes from the
   page's own data through `website_get_shop_state`, not from the model's memory.
2. Ask it to add a medium koshary and a lentil soup. The visible cart changes.
3. Ask it to place the order, with your name and mobile number. A dialog in Arabic shows
   the dishes, the total, the name and the collection details, and only then does it run.
4. Ask what sweets Nile Sweets has today. A consent card names the other site and the
   exact request. After you allow it, that site's own agent network runs in your browser,
   on your key, and answers from its own data.

## What is actually in here

```
koshary/            the koshary shop, served as the root of the first origin
  koshary_ar.hocon      the Arabic network (source)
  en/                   the English publication of the same graph
  runtime/              the reference browser runtime, copied unchanged
  script.js             the page object: menu, cart, order rules
  site-actions.js       the four actions the model may call
  site.js               mounts the assistant, owns the Arabic confirmation dialog
sweets/             the sweets shop, on the second origin
  sweets_ar.hocon       the Arabic network
  bridge/bridge-actions.js   the one read it shares with the koshary shop
kit/                the reusable part
  ar.mjs                digits, marks, letter folding, Arabic time parsing, formatting
  i18n.mjs              the language switch and the network switch
  consent-ar.mjs        an Arabic heading for the runtime's English consent card
  check-parity.mjs      fails when the two language graphs drift apart
  tests/                tests for the helpers
dev/                development only, not part of the site
  mock-router.mjs       a scripted OpenAI-compatible router, so nothing needs a key
  cdp.mjs               a small Chrome DevTools driver
  e2e.mjs               drives a whole conversation in a real browser
```

## How the language door works, and the gap it exposed

The toggle is not a translation layer over one network. It switches **which published
agent network the runtime runs**, so an English visitor's model reads English tool
descriptions, English instructions and English refusals, and an Arabic visitor's model
reads Arabic ones.

That exposed a real gap. The runtime always runs the first network in a manifest
(`runtime/engine.js`, `const entry = manifest.networks[0]`), so a single manifest cannot
publish two languages that a page can choose between. The kit therefore publishes **one
manifest per language**: `agent-manifest.json` at the root for Arabic, and
`en/agent-manifest.json` for English. The page boots the runtime against the folder that
matches `?lang=`. The cart lives in `sessionStorage`, so switching language does not throw
away what the visitor picked.

`kit/check-parity.mjs` compares the two publications and fails when the graphs stop
matching: same agents, same tools, same action names, same sample-query count. Without it,
one language quietly becomes a different product.

## Two findings for the specification

1. **One manifest, one network.** As above: `manifest.networks[0]` is the only network a
   page can run, so a site that wants to publish the same graph in more than one language
   must publish more than one manifest. A `network` parameter on `boot()`, or a
   `default_network` field the page could read, would close this. It is a small change and
   it decides whether a site can be multilingual at all.

2. **The build checks are written for English.** `build_network.mjs` verifies the shared
   instruction blocks by matching the reference template's English phrases word for word,
   so an Arabic network cannot pass its checks unchanged. This repository keeps the
   canonical safety line and the partner rules verbatim in English, and writes everything
   the site itself owns in Arabic. A checksum or a placeholder check would let any language
   be verified without special-casing English.

## Honest limits

- **The runtime's own chrome is English, and the page translates it from the outside.** The
  settings panel, the chat placeholder, the Send button and the consent card's buttons are
  English literals in `runtime/ui.js`, which has no message catalogue. `kit/chrome-ar.mjs`
  translates the fixed strings in the page after the runtime draws them, and
  `kit/consent-ar.mjs` adds an Arabic heading over the consent card. The map is exact-match,
  so a string a runtime update adds shows up in English rather than as a wrong translation,
  and the consent card's three buttons stay English on purpose because the Arabic heading
  explains them by name. The right fix is a message catalogue in the runtime, which the
  project's own skill says not to fork in.
- **The assistant answers from a scripted model until you add your own key.** With no key
  saved, the page runs `/api/v1` on the site itself, which is the scripted model in
  `kit/demo-model.mjs`: it reads the conversation and picks the tool calls a model would,
  so the cart, the confirmation dialog and the partner call all really run, but no AI is
  behind it. The page says so above the assistant. Add a key in the settings and your own
  model takes over.
- **No model has run this yet.** Every conversation in this repository was produced with
  the scripted router in `dev/`, which proves the plumbing (tool calls, the dialog, the
  consent card, the cross-origin call) but not a particular model's willingness to call
  tools. The first real model to run it will be the visitor's.
- **The default model is a free one.** `llm_config.model_name` is
  `google/gemma-4-31b-it:free` because the site cannot pay for inference and a judge should
  not have to either. A free model is likelier to fumble a tool call than a paid one. The
  fix is the model name in the manifest, not the code.
- **The demo video on the page is a recording.** The assistant area opens with a labelled
  recording of the real flow, cut from the scripted router, with English captions and no
  narration. It is a recording, not a live assistant: the live one needs the visitor's own
  key, and the label above it says exactly that.
- **The shops are fictional.** No real business, address or phone number is represented.
  Both pages say so, in both languages.
- **The order is a simulation.** Nothing is paid, cooked or delivered, and the receipt says
  so.

## Run it locally

```shell
# two origins, because the consent card and the bridge need them
node <path-to-agentify-website>/scripts/serve_site.mjs koshary --host 127.0.0.1 --port 8083 &
node <path-to-agentify-website>/scripts/serve_site.mjs sweets  --host 127.0.0.1 --port 8084 &
```

`serve_site.mjs` is from Cognizant's `agentify-website` skill and sends the cross-origin
header the specification requires on the public files. Then open
<http://127.0.0.1:8083/>.

To run without any key, start the scripted router and point the settings at it:

```shell
node dev/mock-router.mjs 9100        # http://127.0.0.1:9100/v1, any key, model "mock-model"
```

## Tests

```shell
node --test "kit/tests/*.test.mjs"     # the Arabic helpers
node kit/check-parity.mjs koshary      # the two language publications still match
node kit/check-parity.mjs sweets
node dev/e2e.mjs http://127.0.0.1:8083 9100   # a whole conversation, in a real browser
```

## Build the networks

The networks are built with Cognizant's `agentify-website` build script, which validates
them against the runtime's own parser:

```shell
node <skill>/scripts/build_network.mjs koshary/koshary_ar.hocon --manifest koshary/agent-manifest.json
node <skill>/scripts/build_network.mjs koshary/en/koshary_en.hocon --manifest koshary/en/agent-manifest.json --runtime koshary/runtime
node <skill>/scripts/build_network.mjs sweets/sweets_ar.hocon --manifest sweets/agent-manifest.json
node <skill>/scripts/build_network.mjs sweets/en/sweets_en.hocon --manifest sweets/en/agent-manifest.json --runtime sweets/runtime
```

## Credits and licence

The browser runtime in `koshary/runtime` and `sweets/runtime` is Cognizant AI Lab's
`agentify-website` runtime, copied unchanged and licensed under the Apache License 2.0. See
`NOTICE`. Everything else here is MIT; see `LICENSE`.

The specification is the Open Agentic Web MVP Profile 0.3
(<https://github.com/cognizant-ai-labs/agentic-web>). The fonts are IBM Plex Sans Arabic,
under the SIL Open Font License.

---

# وصلة — عربي

**عدة عربية للويب الوكيلي المفتوح، وموقعين بيستخدموها.**

وصلة بتربط موقع عربي بالويب الوكيلي المفتوح: بتنشر شبكة الوكلاء بالعربي، وبتخلي الصفحة
كلها تتقلب بين العربي والإنجليزي عن طريق تبديل الشبكة المنشورة نفسها، وبتخلي الأرقام
العربية والمواعيد اللي بنكتبها بالعربي ما تكسرش استدعاءات الأدوات، وبتدي وش عربي للأجزاء
اللي لسه إنجليزي في الـ runtime.

والموقعين على أوريجين مختلف، لأن الجزء المهم في المواصفة هو اللي بيحصل بين المواقع:

- **كشري الحاج سيد**: قائمة وسلة وأوردر تجريبي، ومساعد بيجاوب من بيانات المحل نفسه.
- **حلواني النيل**: المحل اللي جنبه، بينشر قراية واحدة أمينة: إيه المتاح النهاردة وأسعاره
  بالكيلو. مساعد الكشري بيسأله، والزائر بيوافق على الكلام ده في كارت موافقة الأول.

كل حاجة هنا للعرض: المحلات والقوايم والأسعار متخيلة، مفيش فلوس بتتدفع، ومفيش حاجة بتتوصل.

## جرّبه

الصفحة بتشتغل من غير مفتاح: القائمة والسلة والفورم جافاسكريبت عادي. المساعد محتاج موديل،
والموقع مش بيدفع. افتح **⚙ إعدادات الموديل**، اضغط **Connect with OpenRouter**، ووافق على
مفتاح في صفحة OpenRouter. المفتاح بيفضل في المتصفح بتاعك، ومش بيوصل لسيرفر الموقع، لأن
مفيش سيرفر.

## إزاي باب اللغة بيشتغل، والفراغ اللي كشفه

الزرار مش ترجمة فوق شبكة واحدة. الزرار بيغيّر **الشبكة المنشورة اللي الـ runtime بيشغلها**،
فموديل الزائر الإنجليزي بيقرا أوصاف أدوات وإرشادات ورفض بالإنجليزي، وموديل الزائر العربي
بيقراها بالعربي.

وده كشف فراغ حقيقي: الـ runtime بيشغّل دايمًا أول شبكة في المانيفست
(`runtime/engine.js`, `const entry = manifest.networks[0]`)، فمانيفست واحد مش قادر ينشر
لغتين الصفحة تختار بينهم. عشان كده العدّة بتنشر **مانيفست لكل لغة**:
`agent-manifest.json` في الجذر للعربي، و`en/agent-manifest.json` للإنجليزي. والسلة محفوظة
في `sessionStorage`، فتغيير اللغة مش بيرمي اللي الزائر اختاره.

## ملاحظتين للمواصفة

1. **مانيفست واحد، شبكة واحدة.** زي ما فوق. باراميتر `network` في `boot()`، أو حقل
   `default_network` الصفحة تقراه، هيقفل الموضوع، وهو تغيير صغير وبيحدد إذا كان الموقع
   يقدر يبقى متعدد اللغات أصلًا.
2. **فحوصات البناء مكتوبة للإنجليزي.** `build_network.mjs` بيتحقق من بلوكات الإرشادات
   المشتركة بمطابقة عبارات القالب الإنجليزي كلمة بكلمة، فشبكة عربية مش بتعدّي الفحوصات زي
   ما هي. المستودع ده بيسيب سطر السلامة وقواعد الشريك زي ما هما بالإنجليزي، وبيكتب كل حاجة
   الموقع بيملكها بالعربي. تشيك-سام أو فحص placeholder كان هيخلي أي لغة تتتحقق من غير
   استثناء للإنجليزي.

## حدود أمينة

- **واجهة الـ runtime نفسها إنجليزي، والصفحة بتترجمها من بره.** لوحة الإعدادات، وبليس
  هولدر الشات، وزرار Send، وأزرار كارت الموافقة، كلها نصوص إنجليزي جوّه `runtime/ui.js`
  اللي ملهاش كتالوج رسايل. `kit/chrome-ar.mjs` بيترجم النصوص الثابتة في الصفحة بعد ما
  الـ runtime يرسمها، و`kit/consent-ar.mjs` بيضيف عنوان عربي فوق كارت الموافقة. المطابقة
  حرفية، فأي نص جديد ييجي مع تحديث للـ runtime هيظهر بالإنجليزي بدل ما يترجم غلط، وأزرار
  كارت الموافقة التلاتة سايبينها إنجليزي بقصد لأن العنوان العربي بيشرحهم بالاسم. الحل الصح
  كتالوج رسايل جوه الـ runtime، وسكيل المشروع بيقول متفرعوش.
- **المساعد بيجاوب من موديل مكتوب لحد ما تضيف مفتاحك.** من غير مفتاح، الصفحة بتشغّل
  `/api/v1` على الموقع نفسه، وده الموديل المكتوب في `kit/demo-model.mjs`: بيقرا المحادثة
  ويختار استدعاءات الأدوات زي ما موديل بيعمل، فالسلة وديالوج التأكيد والاستدعاء للمحل
  التاني بيشتغلوا فعلاً، بس مفيش ذكاء اصطناعي وراهم. والصفحة بتقول كده فوق المساعد. ضيف
  مفتاح من الإعدادات وموديلك هيشتغل مكانه.
- **مفيش موديل حقيقي شغّل المشروع ده لسه.** كل المحادثات في المستودع اتعملت بالراوتر
  المكتوب في `dev/`، وده بيثبت التوصيلات (استدعاء الأدوات، الديالوج، كارت الموافقة،
  الاستدعاء بين الأوريجينز) لكنه مش بيثبت إن موديل معين هينادي الأدوات. أول موديل حقيقي
  هيشغّله هو موديل الزائر.
- **الموديل الافتراضي مجاني.** `google/gemma-4-31b-it:free`، لأن الموقع مش بيدفع والزائر
  مش المفروض يدفع. الموديل المجاني أسهل إنه يغلط في استدعاء أداة. الحل هو اسم الموديل في
  المانيفست، مش الكود.
- **الفيديو اللي على الصفحة تسجيل.** منطقة المساعد بتبدأ بتسجيل مكتوب عليه إنه تسجيل
  للشغل الحقيقي، متقطّع من الراوتر المكتوب في `dev/`، بتعليقات إنجليزي على الشاشة ومفيش
  صوت. ده تسجيل مش مساعد شغال: المساعد الحقيقي محتاج مفتاح الزائر، واللي مكتوب فوقه
  بيقول كده بالنص.
- **المحلات متخيلة.** مفيش محل أو عنوان أو تليفون حقيقي. والصفحتين بيقولوا كده بالعربي
  والإنجليزي.
- **الأوردر محاكاة.** مفيش دفع ولا أكل ولا توصيل، والإيصال بيقول كده.

## الرخصة

الـ runtime في `koshary/runtime` و`sweets/runtime` هو runtime بتاع Cognizant AI Lab من
سكيل `agentify-website`، منقول زي ما هو، برخصة Apache 2.0. شوف `NOTICE`. والباقي MIT، شوف
`LICENSE`.
