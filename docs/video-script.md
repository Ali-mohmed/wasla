# Video script (under two minutes)

The rules want: under two minutes, footage of the project running in a browser, and the
entrant explaining it in his own words. No third-party logos, no music. Judges may stop
watching at two minutes, so the whole argument has to land in the first ninety seconds.

Record at 1280×720 or larger, browser at about 80% zoom so the Arabic text is readable.
Speak over the screen; do not appear on camera unless you want to.

---

**0:00 – 0:12 · What it is**

> Screen: the Arabic home page, scrolled slowly from the headline to the menu.

"The open agentic web is being built in English. I built Wasla: a kit that puts an Arabic
site on it properly, and two Cairo shops that use it, on two different addresses."

**0:12 – 0:35 · The site works before any AI**

> Screen: add a koshary to the cart with the page's own button, then a lentil soup. Point
> at the price, the delivery minimum, the opening hours.

"This is Koshary Hajj Sayed. Menu, cart, order form, all plain JavaScript. The prices,
the allergens and the opening hours are the page's own data. Notice the prices are in
Arabic-Indic digits, ٤٥ ج.م, because that is how an Egyptian menu is written."

**0:35 – 1:00 · The assistant, and the language door**

> Screen: open the settings, press Connect with OpenRouter, come back. Ask in Arabic:
> "إيه المكونات اللي في الكشري، وفيه جلوتين؟" Then click EN and show the same page in
> English with the English assistant.

"The assistant runs in your browser on your own key. The site pays nothing. And the
language button is not a translation: the same agent graph is published twice, Arabic and
English, and the button switches which publication runs. Arabic is the default; English is
the door."

**1:00 – 1:20 · An action the visitor controls**

> Screen: "ضيف كشري وسط". The cart changes. Then "اطلب الأوردر استلام، اسمي أحمد ورقمي…"
> The Arabic dialog appears. Hold on it for three seconds, then press أكد الأوردر.

"When it wants to do something it cannot undo, the browser asks, in Arabic, with the
dishes, the total and the collection details. The model never confirms anything."

**1:20 – 1:45 · The part only the agentic web can do**

> Screen: "إيه الحلويات المتاحة النهاردة عند حلواني النيل؟" The consent card appears. Read
> it aloud. Press Allow. The sweets shop's answer arrives.

"The sweets shop next door is a second site on a second address, with its own agent
network. Our assistant asks it directly. The visitor approves the contact first, the other
site's agents run here in this browser on this key, and its answer comes back with its own
prices. Neither site had to give the other a database."

**1:45 – 2:00 · Close**

> Screen: the README's findings section, then the two URLs.

"Two things I found: the runtime can only run the first network in a manifest, so a
multilingual site needs one manifest per language; and the build checks match English
phrases, so an Arabic network cannot pass them unchanged. Both are written up in the repo,
with what is still English and what a real model has not yet done. Wasla. Thank you."

---

## If you would rather speak Arabic

Keep the same beats and the same timings, speak in Egyptian Arabic, and burn English
subtitles into the video. The rules accept a non-English video when an English translation
is provided, and the subtitles are that translation. Upload both the subtitled video and
the subtitle file, and say in the submission description that the spoken language is Arabic
with English subtitles.

## Before you record

1. Deploy both sites first, and open the deployed URLs, not localhost.
2. Connect a key, run the four beats once, then start recording. A cold first turn is slow.
3. Clear the chat before recording so the first message is the greeting.
4. Check the recording for: no other browser tabs, no bookmarks bar with personal links, no
   email notifications. The rules forbid third-party marks in the video, and a visible
   personal account is worse than a missing frame.
5. Keep the file under two minutes. If it runs long, cut the close, not the consent card.

## The narration, for Ali to read

The rules ask for the entrant explaining the project, and say it must not be AI generated, so
this is written to be read aloud by him, not by a voice model. Egyptian Arabic, about eighty
words, thirty-five to forty seconds at an unhurried pace.

> بنيت وصلة عشان المواقع العربية تقدر تشتغل مع وكلاء الذكاء الاصطناعي زي المواقع الإنجليزية.
>
> ده محل كشري، وجنبه محل حلويات على موقع تاني. الاتنين بينشروا نفس شبكة الوكلاء مرتين،
> عربي وإنجليزي، وزرار EN بيغيّر اللي المتصفح بيشغّله.
>
> الفرق عن أي محل عادي: موديلك انت اللي بيستخدم الصفحة. يسأل عن المكونات، يضيف للسلة،
> ويطلب بعد ما تأكد انت.
>
> أهم لحظة عندي: السلة. الموديل مجابش سعر من عنده، سأل الصفحة، والصفحة ردّت بأسعارها.
>
> الكود مفتوح، والصفحة شغالة من غير مفتاح. والمحل خيالي والأوردر محاكاة.

Against the picture: the first line over the title card, the second over the Arabic page and
the language switch, the third over the assistant answering and the confirmation card, the
fourth over the cart and the order number, the last over the closing card, after a beat on
the receipt.

## The spoken script, for Ali's own voice

The rules ask for the entrant explaining the project, not AI generated, so this is written to
be read aloud by him. Egyptian Arabic, 188 words, about 78 seconds at a normal pace.

> أنا علي، وده وصلة.
>
> وصلة مكتبة صغيرة، بتخلي أي موقع عربي يشتغل مع الـ agents زي أي موقع إنجليزي.
>
> المشكلة إن الـ agentic web كله مكتوب بالإنجليزي. الموقع العربي لو عايز يدخل، لازم يترجم كل
> حاجة، والـ model بيغلط في الأرقام العربية وفي الوقت.
>
> وصلة بتنشر نفس الـ graph مرتين، عربي وإنجليزي، والـ runtime بيشغّل النسخة اللي الصفحة
> تختارها.
>
> ده موقع كشري، عربي، والأصناف والأسعار جوه الصفحة نفسها.
>
> هسأله: إيه المكونات اللي في الكشري؟
>
> هو مش بيجاوب من دماغه. بينادي أداة على الصفحة، والصفحة هي اللي بترد.
>
> دلوقتي: ضيف كشري وسط للسلة. بيقرا المنيو، بياخد الـ id من الصفحة، والسلة بتتغير،
> والإجمالي بيتحسب من أسعار الصفحة.
>
> هطلب أوردر. بيطلع كارت تأكيد بالعربي: الأصناف، الإجمالي، والاستلام. أوافق، ورقم الأوردر
> بيظهر على الصفحة.
>
> بعد كده بيسأل محل الحلويات اللي جنبه، وهو موقع تاني خالص. الصفحة بتسألني أسمحله، بوافق،
> وبيفتحلي موقعهم بأسعار النهاردة.
>
> دلوقتي بضغط EN. نفس الـ graph، بس النسخة الإنجليزية، والمساعد بيرد بالإنجليزي من نفس
> الأدوات.
>
> الموقع ده demo، والطلب محاكاة، ومفيش فلوس بتتدفع. بس اللي حقيقي إن موقع عربي بقى يقدر
> يتكلم مع agent.

Beats: 0:00 top of the Arabic page, 0:10 the menu and prices, 0:22 the assistant and the
question, 0:35 adding to the cart, 0:46 the confirmation card and the order number, 0:56 the
sweets question and the consent card (the shop opens in its own window), 1:08 the EN toggle and
the English answer, 1:18 the closing line back on the Arabic page.
