# PulseARR brand guidelines

Version 1.1, December 22, 2026.

This guide covers everything PulseARR looks like and sounds like: the app, the website, emails, social posts, decks and anything else with our name on it. When something isn't covered here, pick the option that is calmer, clearer and more exact.

The visual system is taken from Mosaic's site (mosaic.pe, pulled November 10, 2026): deep navy and white, one strong blue, serif headlines over a clean sans, square shapes and slow, smooth motion. We use the system with our own names and our own assets. **Never use Mosaic's logo, pictures, videos, icons or wording.**

Code tokens live in `docs/brand-tokens.css`. Use tokens everywhere. A raw hex code in a screen is a bug.


---

## The app's look

The app moved to a clean blue look in December 2026. The homepage followed the same month. **For the app and the website, this section replaces sections 3 to 9, 12, and the chart colors and number cards in section 10.** What only the homepage does is in section 15. Emails and decks still follow the earlier sections until they're moved over. Voice, writing rules, number formats, motion and accessibility stay the same everywhere.

The idea: the numbers are the page. White space and thin lines do the sorting, and one blue, shared with Perceptric, marks what matters.

### Color
Every value lives in `src/app/globals.css`.

| Token | Hex | Use |
| --- | --- | --- |
| `--pulse-blue` | `#0943B0` | Money in charts, what people can press, the picked item |
| `--visits` | `#6B93E4` | Visitors in charts and on the map |
| `--ice` | `#E9F0FD` | The bar behind a table row, the picked item's fill |
| `--ink` | `#0B0D12` | Text and numbers |
| `--muted` | `#566072` | Second-level text |
| `--line`, `--line-strong` | `#E3E8F1`, `#C9D3E4` | Dividers, and the outline of buttons and inputs |

**Full blue is money and pale blue is visitors**, on every chart, table and map. Pale blue never colors text, because it's too light to read on white. Good and bad numbers use `--up` and `--down`.

**Blue is for buttons, what's picked, and charts.** A colored label is for something to look at: a failed payment in amber, a canceled customer in red. Everything ordinary is gray or ink, so a screen with no color has no problem. A customer's tag is gray.

### Type
Inter for everything, in five sizes. Each one brings its own line height, so nothing else sets one (`leading-*` is never used).

| Class | Size and line | Weight | Use |
| --- | --- | --- | --- |
| `text-small` | 12 / 16px | 400 or 500 | Captions, tags, table headers, chart axes |
| `text-body` | 14 / 20px | 400, 500 or 600 | Everything people read or press. The page's default |
| `text-lead` | 16 / 24px | 400 or 600 | One sentence that matters, dialog and settings titles |
| `text-title` | 20 / 28px | 600 | The page's title, an empty screen's title |
| `text-big` | 28 / 36px | 600 | Key numbers, and the question on a setup page |

Labels are sentence case. Digits line up (`.num`).

### Layout
- **Steps of 4px.** The page's base is 16px, so every Tailwind step is whole. No half steps (`gap-1.5`).
- **The title stands in one place.** Every page is a `Page`: its title and its buttons share one 36px row, 24px from the top and 32px from the side (16px on a phone). Where the page sits reads before the title on the same line: "Visitors / Oren Petrossi". The logo is level with it, and the first screen in the sidebar is level with the first thing on the page.
- **One height for controls**: 36px, and 44px on a phone (`CONTROL`). There's no small button. A text link that stands alone takes `tap`, which gives it the same 44px on a phone.
- **One height for rows**: 48px in every table and list, with a 40px header row.
- **One edge.** Text in a card starts 20px in (16px on a phone): the header, the numbers, the chart's axis and the rows.

### Shape
- **Cards** (`.card`, 8px corners and a thin line) hold everything with an edge. A card's header is `CardHead`: 48px, the title in 600.
- **The number strip** (`Strip` and `StripNumber`) holds a screen's key numbers. It's the top of a card and stands on the chart or the list it sums up, with thin lines between the numbers. The change sits beside the number, and what it's compared with shows on hover. When a number picks what the chart draws, the picked one has a blue line under it (`.pick`), like a tab. One strip on a screen.
- **Buttons, inputs, menus and tooltips**: 6px corners. **Tags and rows**: 4px. Buttons are flat.
- **Tables** keep their header at the top while the page scrolls. Lists of what happened (the feed, a journey) are grouped by day, with the time on each row.
- **Bars behind rows** show the number the rows are sorted by.
- **Round things**: people's initials, journey steps and the status dot.
- No shadows except on floating layers. No gradients.

### Otto
Otto is an octopus with eight arms and three hearts, drawn in ink lines with blue hearts and a white body. His arms bend from the body to whatever they reach for, with suckers on the pale side underneath and skin between them. His eyes move first and his head follows. Freckles on his crown swell slowly, one after another. `src/components/Otto.tsx` has two parts:

- `Otto` is his face, 40px on the Overview, beside one fixed sentence with counted numbers.
- `Scene` is Otto doing something on a small tilted platform: stacking a chart, watching people walk by, pulling channels in, plugging Stripe in. Each empty screen and each setup has the scene that fits it (`SceneKind` in `src/components/otto/scenes.ts`).

The things around him are thin pale lines (`--art`) filled white, with one blue edge on the part that matters. Movement is slow and springy, and starts from a pose that already reads. He looks at the pointer and hops when pressed. With reduced motion set, he holds that pose. Drawings stop moving when they're off the screen.

He cheers good news and looks worried when something needs fixing. One Otto on a screen: when a scene shows, his face steps aside. He never carries meaning alone, so the words always say what happened. The name is a working name: check it for trademarks before using it in public.

### The sea
Sign-in shows Otto at home (`Ocean`, `src/components/ocean`). It fills its half of the screen, and on a phone it's a strip over the form.

- **Depth is flat bands** of our blue, each darker than the one above. No gradients. The sea's blues (`--sea-*`) live inside `.sea` and nothing else uses them.
- **What stands in it** is drawn as [Hairline](https://github.com/lucasmarkes/hairline) solids: the rock, the sponges and the chest, seen from the same side as everything around Otto. The animals are outlines that swim with a wave down their own body.
- **It answers the pointer.** Fish open round it, kelp leans away, sponges stretch, the anemone closes, the chest opens and the crab hurries off. Pressing the water leaves bubbles, and pressing Otto makes him hop in a puff of ink.
- **Otto waves**, then swims up and glides back every 20 seconds.
- With reduced motion set, it's a still picture.

It's for sign-in only. Inside the app Otto keeps his small platform, so the numbers stay the loudest thing on the screen.

### Icons
A picture is for something people know by its picture: a company's logo, a country's flag. The name is always written next to it. Everything else is words. Labels, tabs, details, channels, pages, campaigns and key numbers have no icon. All of the pictures come from `src/components/Marks.tsx`. Settings are the exception, below.

- **Logos** keep their own colors: traffic sources, browsers, systems, website builders and Stripe. `src/components/logos.ts` says which file belongs to which name. The files are in `public/logos`, served by us, so no other company learns who is looking. A source we have no logo for gets its first letter.
- **Flags** are round, by country code, in `public/flags`. A code without one gets a globe.
- **Our icons** are Lucide at a 1.75px stroke, 16px, in the text's color. They're in the sidebar and menus, in the setup list, on buttons, and beside what happened in the feed and a journey. One event keeps one icon everywhere.
- **Anonymous visitors** get an animal's face beside their made-up name (`Critter`): Otto's ink line, white, and one of six soft colors (`--coat-*`, `--fur-*`) that nothing else uses. People who are identified keep their initials.
- **A team's own website** shows the icon it serves itself, asked for from that website only. In the demo it's a globe, since the website is made up.
- **Stripe** is in its own colors beside an account and in the text's color on a button (`StripeIcon`).
- Buttons that open, add, connect, retry or delete something carry an icon. Save, Back and Continue don't: they're where the eye already is.

### Settings
People open settings rarely and look for one thing, so icons help them find it, and there's room for a little movement.

- **Icons** go on the tabs, in a pale blue square beside each section's title, on each kind of usage, on roles and on what a plan includes. Roles are in `src/components/roles.tsx`, so an owner looks the same everywhere.
- **A drawing at the top** (`SettingsTop`): one for each tab, beside the thing the page is about. Most are [Hairline](https://github.com/lucasmarkes/hairline) figures in our colors (`Figure`). They move for seven seconds when the page opens, then rest and answer the pointer. When a page is empty Otto is there, so the drawing isn't.
- **Plan sizes** are five glass towers of our own (`src/components/planTowers.ts`). The picked size stands up and fills with this month's events, and turns amber when they don't fit. Pressing a tower picks that size.
- **Movement**: the line under the tabs slides, icons draw themselves once, usage bars fill from the left and a price rolls to its new number. With reduced motion set, everything is there at once.

### Charts
Thin lines and slim blue bars with small round corners at the top and a square foot on the zero line. Gridlines are one pixel, and their numbers start on the card's text edge. The highest point has its number written on it. The period still going isn't final, so it's a lighter bar or the dotted end of a line, and its tooltip says "so far" (`openPeriod`). The previous period is a dotted line. A rate changes by points ("+1.3 pts"), never by a percent of a percent. Net new MRR is a short ink mark on each period's bars. MRR that came in is blue and MRR that went out is red, with the exact numbers in the tooltip and the table.

---

## Contents
1. Brand core
2. Name
3. Logo
4. Color
5. Typography
6. Layout and spacing
7. Shape, borders and depth
8. Icons
9. Imagery and illustration
10. Data and charts
11. Motion
12. App components
13. Voice and tone
14. Writing rules
15. Website
16. Email
17. Social, ads and decks
18. Accessibility
19. Checklists
20. Files and assets

---

## 1. Brand core

### Mission
Give every subscription business numbers it can trust and the answers behind them.

### Promise
Your MRR, explained, with the money you're losing won back on its own.

### Positioning
For SaaS founders and small finance and growth teams who run on Stripe, PulseARR is the revenue analytics tool that tells you what moved, why it moved and what to do next. Baremetrics and ChartMogul show charts. PulseARR explains them, wins back failed payments and links revenue to the deals, campaigns and AI search answers that brought it in.

### Who we serve
| Person | What they want | What they fear |
|---|---|---|
| Founder ($0–2M ARR) | One honest number each morning and a clear next step | Wrong numbers in front of investors |
| Head of growth | Which channel and campaign brings paying customers | Spending on channels that don't pay back |
| Finance lead | Clean MRR, churn and cohorts that match Stripe | Spending month-end fixing spreadsheets |
| Investor watching a company | A trustworthy public revenue page | Numbers that change after the fact |

### Personality
| Trait | What it looks like | What we steer clear of |
|---|---|---|
| **Exact** | Real numbers with their source, dates and units | Rounding to sound good, vague claims |
| **Calm** | Plain words, lots of space, slow motion | Hype, alarms, exclamation points |
| **Direct** | Says what moved and what to do | Long setups before the point |
| **Warm** | Respects the founder's work and time | Jokes about churn or failed payments |
| **Confident** | Clear sentences, no hedging when the data is clear | Bragging and superlatives |

### Brand story (use on the About page and in pitches)
Every subscription founder opens Stripe each morning and does math in their head. Was that a good day? Why did churn jump? Where did last month's best customers come from? The tools built to answer this show charts and leave the thinking to you. PulseARR does the thinking with you. It counts revenue the same way every time, explains each change in plain English, and wins back the money that slips away through failed cards and quiet cancels.

### Tagline and lines we can use
- **Main tagline:** Revenue you can trust.
- **Long version:** Your MRR, explained.
- **Recover:** Win back failed payments on autopilot.
- **Pulse AI:** Every morning, what moved and why.
- **Revenue by source:** See which deals, campaigns and AI answers pay.

---

## 2. Name

- Written **PulseARR**: capital P, lowercase "ulse," capital "ARR." No space.
- Say it "pulse A-R-R" (letters), or "pulse-are" in casual talk. Both are fine.
- The AI analyst is **Pulse**. The product is **PulseARR**. Never call the AI "PulseARR AI" or "the bot."
- Feature names use title case only as names: **Recover**, **Cancel Flow**, **Open Pages**, **Revenue by Source**. In a sentence about the idea, use lowercase: "set up failed payment recovery with Recover."
- Domain: pulsearr.com. App: app.pulsearr.com. Card page: pay.pulsearr.com. Public pages: pulsearr.com/open/name.

| Right | Wrong |
|---|---|
| PulseARR | Pulsearr, PULSEARR, Pulse ARR, Pulse-ARR, PulseArr |
| Pulse (the AI) | PulseBot, Pulse AI Assistant, our AI |
| Recover | ReCover, recovery tool (as a name) |

---

## 3. Logo

The mark is a P, and its bowl is a pulse. Three beats start from one point beside the stem, and each is bigger than the one before. So it says all of the name at once: a **pulse**, that **recurs**, and **grows**.

### How it's drawn
- `scripts/logo.mjs` draws it from a few numbers, and `npm run logo` writes every file. Change it there, never in a file it writes. `tests/logo.test.ts` checks that they match. Run `npm run homepage` afterwards, because the website holds its own copy.
- The mark sits on a grid of 24. It's 24 high and 16.5 wide, the stem is 4 and every gap is 2. The beats are 6, 13 and 21 high and stand on the same foot. At 24px that makes the stem and the gaps whole pixels, so it stays sharp on every screen.
- Each beat cuts a gap out of the next, the way a nearer plate covers a farther one in Hairline's drawings.
- **Two cuts.** Three beats from 22px up. Under that, and in the browser tab's icon, two beats with wider gaps, because three would run together.
- **Name:** "PulseARR" in Inter 600, spaced -0.02em, 0.84 of the mark's height and centered on it. The space between them is a third of the mark's height.
- **No tile in the lockup.** The blue tile is only for icons: the browser tab, phones and social profiles.

### Files
| File | Use |
|---|---|
| `public/brand/pulsearr-logo.svg`, `-white`, `-ink` | The mark and the name, for partners, press and slides. The name is an outline, so no font is needed |
| `public/brand/pulsearr-mark.svg`, `-white`, `-ink` | The mark alone |
| `public/brand/pulsearr-app-icon.svg`, `-1024.png` | The mark on its tile, for app stores and social profiles, which round the corners themselves |
| `src/app/icon.svg`, `src/app/apple-icon.png` | The browser tab and phones' home screens |
| `public/brand/mark-reverse-56.png` | The header of our emails |
| `Lockup` and `LogoMark` (`src/components/Logo.tsx`) | The app |

### Color versions
| Version | Mark | Name | Use on |
|---|---|---|---|
| Primary | `--pulse-blue` | `--ink` | White and `--paper` |
| Reverse | white | white | `--pulse-blue`, navy, and photos with a dark overlay |
| One color | `--ink` | `--ink` | Print and single-color merch |

### Clear space and size
- Keep the stem's width clear on every side, a sixth of the mark's height.
- Smallest size: the lockup 20px high on screen and 6mm in print, the mark alone 16px.

### Never
- Stretch, rotate, outline or redraw the logo, or change the number of beats beyond the two cuts.
- Recolor it outside the three versions, or give the beats different colors.
- Add effects, a tagline inside the lockup, or a pill behind it.

---

## 4. Color

### Core palette
| Token | Hex | Role |
|---|---|---|
| `--navy-deep` | `#000522` | Dark sections, app sidebar, hero, top banner |
| `--navy` | `#131824` | Dark cards on white, dark panels |
| `--ink` | `#0E0E0E` | Main text on light backgrounds |
| `--pulse-blue` | `#131FA7` | The one accent on light: primary button, links, eyebrows, highlighted headline words, main chart line |
| `--pulse-blue-hover` | `#081170` | Primary button hover and pressed |
| `--pulse-blue-deep` | `#0F1988` | Second filled button |
| `--sky` | `#AACBFF` | The one accent on dark: eyebrows, highlighted headline words, hover fills, comparison chart line |
| `--ice` | `#E5EFFF` | Soft blue panels, picked rows, picked tabs |
| `--slate` | `#2D3C60` | Quiet buttons and lines on dark |
| `--slate-fade` | `#2D3C6066` | Icon buttons on dark cards |
| `--paper` | `#FAF8FB` | Light cards on white |
| `--hover-gray` | `#ECEEF4` | White button hover, arrow chip, gridlines on white |
| `--line` | `#E4E6EE` | Borders and dividers on white |
| `--muted` | `#5D6275` | Secondary text on white (labels, captions, timestamps) |
| `--gray` | `#9AA0B4` | Secondary text on dark only, footer labels |
| `--white` | `#FFFFFF` | Light sections, text on dark |
| `--navy-glass` | `#000522CC` | Sticky header after scroll (with 20px blur) |
| `--navy-glass-2` | `#000417CC` | Footer (with 20px blur) |

Grays are tinted toward the navy so they belong to the palette.

### Status colors (numbers and states only)
| Token | Hex on light | Token | Hex on dark | Means |
|---|---|---|---|---|
| `--up` | `#0B7A4B` | `--up-on-dark` | `#3FD08A` | Growth, recovered, paid, good change |
| `--down` | `#B42318` | `--down-on-dark` | `#FF7A6B` | Churn, failed, lost, bad change |
| `--warn` | `#B54708` | `--warn-on-dark` | `#FFB45C` | Past due, at risk, needs a look |

Each status color has a soft fill for tags: `--up-soft #E7F5EE`, `--down-soft #FDECEA`, `--warn-soft #FEF3E6`.

"Good" depends on the metric. Churn going down is green. Always color by what the change means for the business, not by the direction of the arrow.

### How much of each
On a light screen, roughly:
- 70% white and `--paper`
- 20% `--ink` and `--muted` text
- 7% `--navy` or `--navy-deep` blocks
- 3% `--pulse-blue`

On a dark screen, swap white for `--navy-deep` and `--pulse-blue` for `--sky`. If a screen has more than about 5% blue, take some away.

### Section order on the website
Navy hero, white feature rows, navy product panels, white quotes, navy trust row, white or light call to action, glass footer. Two navy sections never touch. Two white sections may touch if a `--paper` card separates them.

### Contrast (WCAG)
| Text | On | Ratio | Passes |
|---|---|---|---|
| `--ink` | white | 19.3 | AAA |
| `--pulse-blue` | white | 11.8 | AAA |
| white | `--pulse-blue` | 11.8 | AAA |
| `--pulse-blue` | `--ice` | 10.2 | AAA |
| `--pulse-blue` | `--paper` | 11.2 | AAA |
| white | `--navy-deep` | 20.1 | AAA |
| white | `--navy` | 17.7 | AAA |
| `--sky` | `--navy-deep` | 12.2 | AAA |
| `--sky` | `--navy` | 10.7 | AAA |
| black | `--sky` | 12.7 | AAA |
| white | `--slate` | 10.9 | AAA |
| `--muted` | white | 6.05 | AA |
| `--gray` | `--navy-deep` | 7.7 | AAA |
| `--gray` | white | 2.61 | **Fails. Never use `--gray` text on white.** |
| `--up` | white | 5.4 | AA |
| `--down` | white | 6.6 | AA |
| `--warn` | white | 5.4 | AA |
| `--up-on-dark` | `--navy-deep` | 10.2 | AAA |
| `--down-on-dark` | `--navy-deep` | 7.9 | AAA |

### Never
- Gradients in the app or on buttons. The only gradient allowed is the dark overlay on a hero video.
- Blue text on navy or navy text on blue.
- Status colors for decoration.
- New colors without adding them here first.

---

## 5. Typography

### Families
| Role | Licensed font | Free stand-in (use now) | Fallback |
|---|---|---|---|
| Display serif | GT Canon (Grilli Type) | **Newsreader** 500 | Source Serif 4, Georgia, serif |
| Sans | GT Standard (Grilli Type) | **Inter** 400, 500, 600 | Arial, sans-serif |
| Mono (code and IDs only) | — | **JetBrains Mono** 400 | ui-monospace, monospace |

GT Canon and GT Standard need a paid license from Grilli Type (price: check grillitype.com). Switching later only means changing `--font-display` and `--font-sans`.

Load Newsreader, Inter and JetBrains Mono from Google Fonts with `display=swap`.

### Website scale (fluid)
The base size grows with the screen (section 6). Sizes are in em of that base.

| Style | Font | Desktop | Mobile | Weight | Line height | Tracking |
|---|---|---|---|---|---|---|
| Display | Serif | 4.375em | 3.25em | 500 | 1.0 | -0.02em |
| H1 | Serif | 3.75em | 3.25em | 500 | 1.0 | -0.02em |
| H2 | Serif | 3.25em | 2.75em | 500 | 1.0 | -0.01em |
| H3 | Serif | 3em | 2.25em | 500 | 1.0 | -0.01em |
| H4 | Serif | 2.375em | 2em | 500 | 1.1 | -0.01em |
| Quote | Serif | 2em | 1.5em | 400 | 1.25 | -0.01em |
| Lead | Sans | 1.25em | 0.94em | 400 | 1.4 | -0.01em |
| Body | Sans | 1em | 1em | 400 | 1.3 | 0.01em |
| Small | Sans | 0.875em | 0.875em | 400 | 1.4 | 0 |
| Eyebrow | Sans, uppercase | 0.88em | 0.88em | 500 | 1.0 | 0.15em |
| Button and nav | Sans | 1em | 1em | 400 | 1.0 | 0.01em |
| Footer link | Sans | 0.81em | 0.81em | 400 | 1.4 | 0 |

### App scale (fixed)
| Style | Font | Size | Weight | Line height |
|---|---|---|---|---|
| Hero number (metric page) | Serif | 48px | 500 | 52px |
| Card number | Serif | 28px | 500 | 32px |
| Page title | Serif | 24px | 500 | 30px |
| Section title | Sans | 16px | 600 | 22px |
| Body | Sans | 14px | 400 | 20px |
| Table and label | Sans | 13px | 400 | 18px |
| Eyebrow | Sans, uppercase | 11px | 500 | 14px, tracking 0.12em |
| Caption | Sans | 12px | 400 | 16px |

### Rules
- **Numbers:** always tabular figures in tables, charts and number cards (`font-variant-numeric: tabular-nums`), so digits line up.
- **Two-tone headlines:** split the headline at a natural break. The first part takes the accent (`--pulse-blue` on light, `--sky` on dark), and the rest stays the base color. One two-tone headline per section at most.
  - "**Revenue you can trust,** every single time."
  - "**Every failed card,** followed up for you."
- **Case:** sentence case for every headline, button, label and menu item. Uppercase only for eyebrows.
- **Line length:** 45–75 characters for body text. Headlines may wrap; use `text-wrap: balance` for headlines and `text-wrap: pretty` for paragraphs.
- **Weights:** the serif uses 500 only (400 for quotes). The sans uses 400 for text, 500 for buttons and eyebrows, 600 for section titles. No bold inside paragraphs except a number or a product name.
- **Never cut text off.** No ellipsis, `truncate` or line clamps. Text wraps and the layout makes room.
- Never set body text in the serif. Never set a headline in the mono.

---

## 6. Layout and spacing

### Website container and fluid size
- Max width 1440px, centered.
- Side padding: 4em desktop, 1.5em tablet, 1em phone.
- The base font size equals the container width ÷ (design width ÷ 16), so the page scales as one piece:

| Range | Container min–max | Design width |
|---|---|---|
| Desktop | 992–1440px | 1440 |
| Tablet | 768–991px | 900 |
| Large phone | 480–767px | 600 |
| Phone | 320–479px | 390 |

### Grid
- Website: 12 columns, gap 2em. Feature rows use 6 + 6.
- App: 12 columns inside the main area, gap 16px. Sidebar 240px fixed. Right rail 320px when shown.

### Spacing scale
The app uses a 4px grid. The website uses em steps of the same ratios.

| Token | App | Website | Use |
|---|---|---|---|
| `--space-1` | 4px | 0.25em | Icon to label |
| `--space-2` | 8px | 0.5em | Inside tags and small controls |
| `--space-3` | 12px | 0.75em | Between label and value |
| `--space-4` | 16px | 1em | Card padding (small), grid gap |
| `--space-6` | 24px | 1.5em | Card padding (default) |
| `--space-8` | 32px | 2em | Between cards |
| `--space-10` | 40px | 2.5em | Inside large panels |
| `--space-16` | 64px | 4em | Between page sections in the app |
| `--space-24` | 96px | 6.25em | Section padding on the site |
| `--space-40` | 160px | 10em | Space above the final call to action |

### Website section patterns
- **Section padding:** 6.25em top and bottom on desktop, 3.75em on phones.
- **Feature row:** text on one side, a tall product picture or animation (about 41em by 42.5em) on the other, switching sides each row. Stacks on tablet and phone with the picture first.
- **Product panel:** full-width `--navy` block, 6.25em by 11em padding, title and text on the left, square icon button on the right.
- **Number cards:** two or more `--paper` cards, 5em by 7em padding, small label above a big `--pulse-blue` serif number.
- **Link panels:** two square panels side by side, one `--paper` and one `--ice`, each with a large two-tone H2, one line and a button.
- **Trust row:** three square cells on `--navy`, icon on top, label below, 5em padding.
- **Call to action:** centered, max 41em wide, H2 plus one line plus one button.

---

## 7. Shape, borders and depth

| Element | Corner |
|---|---|
| Cards, panels, sections, tables, images, charts | 0px (square) |
| Buttons, inputs, menus, tooltips, dialogs | 8px |
| Tags and status labels | 2px |
| Icons in menus, arrow chip | 2px |
| Avatars | 0px (square crop) |

- Borders: 1px `--line` on white, 1px `--slate` on dark.
- No shadows on cards or panels. Depth comes from navy against white and `--paper` against white.
- The only shadows allowed are on floating layers (menus, tooltips, dialogs): `0 8px 24px rgba(0, 5, 34, 0.12)`.
- Focus ring: 2px `--pulse-blue` outline with 2px offset on light, 2px `--sky` on dark.
- No pills. No circles except the status dot (8px) in the live feed.

---

## 8. Icons

- Set: **Lucide**, stroke 1.5px, square line caps where the icon allows.
- Sizes: 16px in tables and buttons, 20px in navigation, 24px in empty states and feature cards.
- Color: same as the text next to it. `--pulse-blue` only when the icon is the action itself.
- Icon buttons sit in an 8px-corner square: 32px in the app, 2.5em on the site. On dark cards use `--slate-fade` behind a white icon.
- Every icon button has a tooltip and an accessible name.
- **Arrow chip:** a 1.5em square in `--hover-gray` (turns `--sky` on hover) holding a small arrow, placed before bold `--pulse-blue` link text. Use it for "Learn more" style links only.
- No emoji anywhere: app, site, emails, social posts.

---

## 9. Imagery and illustration

### Product pictures
- The main image type. Show real screens with realistic but invented data. Never show a real customer's numbers without written permission.
- Crop tight to the part that matters. Place screens on `--navy` or `--paper` with generous space around them.
- Never tilt screens in 3D or add device frames on the website. Phone frames are fine in app store and social posts.

### Abstract art
- One motif: **the pulse line.** A thin line (1–2px, `--sky` on navy or `--pulse-blue` on white) that runs flat, beats once and keeps rising. Use it in hero backgrounds, section breaks and empty states.
- Grids of small squares that fill in like a cohort chart are the second motif.
- Keep art in two colors at most, plus the background.

### Video and motion art
- Hero video: muted, looping, under 20 seconds, under 4 MB, with a still poster frame. A dark overlay (navy to clear, top to middle) keeps text readable.
- Show product motion: numbers counting up, a line drawing itself, a chart splitting into segments.

### Photos
- Use rarely: About page and team pages only. Natural light, real people from the team, no stock photos of people pointing at screens.

### Never
- Stock illustrations, 3D blobs, robots, brains or glowing "AI" art.
- Mosaic's pictures, videos or frame sequences.

---

## 10. Data and charts

Charts are the product. They follow the strictest rules in this guide.

### Chart colors
| Series | Light background | Dark background |
|---|---|---|
| Main metric | `--pulse-blue` | `--sky` |
| Comparison period | `--sky` (dashed) | `--slate` (dashed) |
| Second series | `#5B6CF0` | `#7F8CFF` |
| Third series | `#8FA3C7` | `#8FA3C7` |
| Fourth series | `#C4CCDA` | `#4A5778` |
| Good movement (new, expansion, reactivation) | `--up` | `--up-on-dark` |
| Bad movement (churn, contraction) | `--down` | `--down-on-dark` |
| Gridlines | `--hover-gray` | `--slate` at 40% |
| Axis labels | `--muted` | `--gray` |

At most four series in one chart. More than four: switch to a table or let the person pick segments.

### Chart rules
- Lines 2px, square joins. Area fills at 8% opacity of the line color.
- Bars square, gap 25% of bar width.
- MRR movement bars: good movements stack above zero, bad ones below, and a short `--ink` mark shows the net.
- Y axis starts at zero for bars. Lines may start above zero only when the axis label says so.
- No 3D, no pie charts, no donut charts. Use a bar or a table.
- Every chart has a title, the date range, and the source ("From Stripe, updated 4 min ago").
- Hover shows one tooltip with the date, each value and the change. Click opens the customers behind the point.
- Cohort heat maps use one blue ramp from `--ice` (low) to `--pulse-blue` (high). Numbers sit inside each square.

### Number formatting
| Kind | Format | Example |
|---|---|---|
| Money that was added up or averaged | Whole, at any size | $8,420, $48,213 |
| One payment, or one customer's change | To the cent | $49.00, +$99.00 |
| Money beside a gridline, from a million | Two decimals and M | $1.25M |
| Percent | One decimal | 3.4% |
| Change | Sign and arrow-free | +12.3%, −2.1% |
| Change in money that was added up | Sign, whole | +$1,200 |
| Counts | Commas | 1,284 customers |
| Dates | Mon D, YYYY | Nov 10, 2026 |
| Short dates in charts | Mon D or Mon 'YY | Nov 10, Nov '26 |
| Time ago | Plain | 4 min ago, yesterday |
| How long | Largest two units | 45s, 1m 52s, 1h 05m |

- **One rule for cents:** a summary is whole, and a single payment is exact. MRR is a summary, even for one customer. A sum under one dollar still shows its cents, so a small loss is never "$0". New MRR per visitor keeps its cents, because it's a rate.
- Use the real minus sign (−) for negatives.
- Currency follows the team's setting. Show the code when more than one currency appears ("€4,200 EUR").
- Never round in a way that changes a sign or hides a loss.

### Number cards
- Label (eyebrow) on top, big serif number, change below in the status color with the comparison period ("+4.2% vs. last 30 days").
- A tiny line chart (sparkline) at the bottom, 32px tall, no axes.

---

## 11. Motion

### In the app
Motion says where something came from and that a press was felt. It stays under 300ms, so nobody waits for it. The tokens are in `src/app/globals.css` and the moves in `src/lib/motion.ts`.

| Token | Value | Use |
|---|---|---|
| `--ease` | `cubic-bezier(0.23, 1, 0.32, 1)` | What arrives, leaves or answers a press |
| `--ease-move` | `cubic-bezier(0.77, 0, 0.175, 1)` | What's on screen already and moves somewhere else |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets |
| `--dur-instant` | 120ms | Tooltips, and what closes |
| `--dur-hover` | 160ms | Hover and press |
| `--dur-menu` | 180ms | Menus and pickers |
| `--dur-panel` | 280ms | Dialogs, sheets, messages, the picked tab |

- **Press:** buttons shrink to 97% while held (`.btn`), and cards that are links to 99%. A whole row opens what its name opens (`.row-link`).
- **Menus and pickers** grow from 97% out of the button that opened them. Opened with the keyboard, they're there at once.
- **Tooltips** wait 300ms. After one has shown, the next ones come at once.
- **Dialogs** grow from their middle, sheets slide in from their edge, and messages come up from the bottom. Everything that closes leaves too, quicker than it came (`leave`).
- **What's picked** slides: the line under tabs, and the fill in a row of choices.
- **Waiting:** a button keeps its size and shows the loader where its words were (`busy`). When a date or a filter changes, the last numbers stay at half strength until the new ones land (`useHeld`, `.stale`). A skeleton is only for a first load.
- **Numbers people read don't move.** Rows don't animate when data refreshes. A changed value flashes `--ice` for 0.6s.
- Hover styles only answer a real pointer, so nothing stays lit after a tap.
- With reduced motion on, things fade and colors change, and nothing moves or changes size.

### On the website
| Token | Value | Use |
|---|---|---|
| `--dur-reveal` | 0.735s | Section and card entrances |
| `--dur-number` | 0.8s | Numbers counting to their value |

Section 15 says what moves there. With reduced motion on: no video autoplay, no scroll sequences and no count-ups. Everything appears in place.

### Rules everywhere
- Motion answers something the person did, or shows a first load. Nothing loops in the app but the loader and Otto.
- Only transform and opacity move. No bounces, spins, shakes or pulsing dots.
- Loading uses skeleton blocks in `--hover-gray`, at the size of what's coming. No spinners.

---

## 12. App components

### Shell
- Sidebar: `--navy-deep`, 240px, logo at top, nav items in white at 14px, picked item on `--slate` with a 2px `--sky` bar on the left.
- Main area: white. Page header with a serif page title, one primary button on the right.
- Pulse's morning brief sits at the top of the Overview in a `--paper` block with an eyebrow "PULSE" and a timestamp.

### Buttons
| Variant | Background | Text | Hover | Use |
|---|---|---|---|---|
| Primary | `--pulse-blue` | white | `--pulse-blue-hover` | The one main action on a screen |
| Secondary | white, 1px `--line` | `--ink` | `--hover-gray` | Other actions |
| Soft | `--ice` | `--pulse-blue` | `--sky` | Picked or in-place actions |
| Danger | white, 1px `--down` | `--down` | `--down-soft` | Delete and disconnect (always with a confirm dialog) |
| On dark: white | white | black | `--hover-gray` | Main action on navy |
| On dark: sky | `--sky` | black | `--ice` | Second action on navy |
| On dark: slate | `--slate` | white | `--navy` | Quiet action on navy |

- Height 36px in the app (32px small). Padding 0 16px. 8px corners. Sans 14px, weight 500.
- One primary button per screen. Secondary actions use icon buttons with tooltips where they fit.
- Disabled: 40% opacity, no hover.

### Inputs
- 36px tall, white, 1px `--line`, 8px corners, 12px side padding.
- Focus: 2px `--pulse-blue` ring. Error: 1px `--down` border with the error text under the field in `--down`.
- Labels above fields in 13px `--ink`. No placeholder-as-label.
- Dropdowns use the app's own `Select` and menus. Never the browser's `<select>`, `alert`, `confirm` or `prompt`.

### Tags and status
- 2px corners, 20px tall, 8px side padding, 12px text, weight 500.
- Soft fill with deep text: `--up-soft` and `--up`, `--down-soft` and `--down`, `--warn-soft` and `--warn`, `--ice` and `--pulse-blue` for neutral.
- Status words: Active, Trialing, Past due, Canceled, Recovered, Failed, Saved.

### Tables
- Header row: 12px eyebrow-style labels in `--muted`, no fill, 1px `--line` below.
- Rows 44px minimum, grow to fit wrapped text. 1px `--line` between rows. Hover row `--paper`. Picked row `--ice`.
- Numbers right-aligned in tabular figures. Text left-aligned.
- Bulk bar appears at the bottom in `--navy-deep` with white text when rows are picked.

### Cards
- Square, white with 1px `--line`, or `--paper` with no border. 24px padding.
- Card title in 16px sans weight 600, or an eyebrow plus a serif number for number cards.

### Tabs and segmented switches
- Tabs: text in `--muted`, picked tab in `--ink` with a 2px `--pulse-blue` underline.
- Segmented switch (for chart views): 8px corners, picked segment on `--ice` with `--pulse-blue` text.

### Dialogs, sheets and menus
- Dialog: white, 8px corners, the floating shadow, max 480px wide, title in 18px sans 600, buttons bottom right (primary last).
- Sheet: slides in from the right, 480px, square.
- Menus and tooltips open on the floating layer above the page and are never clipped by a card or table.

### Notices
- One short line at the bottom left with an action ("Couldn't sync Stripe. Retry"). Errors retry on their own before showing a notice.

### Empty states
- Every empty screen shows Otto in the scene that fits, a short title ("Connect Stripe to see your MRR"), one line at most and the one button that fills it. `ToolIntro` for a tool's first screen, `Empty` for the rest, `Empty compact` inside a page.
- An empty list with nothing to do about it has a title and no button ("No visitors in this range").
- The scene says why it's empty: `waiting` before the first visit, `quiet` when nothing happened, `search` when the filters match nobody, `unplugged` when something broke.

### Setup
- Everything that takes more than one field has its own setup under `/setup`: naming the workspace, Stripe, a website, a goal, inviting people, and the read-only key as a fallback. `/setup` lists them with what's done.
- One question on a page, on the left, with Otto on the right (above it on a phone). "Step 1 of 4" shows how far along it is. The main button says what happens next.
- The step is in the address, so the browser's Back button, a reload and a shared link all work.
- Otto's scene moves with what the person does, and cheers at the end. The last page offers the next setup that isn't done.
- Adding the script is the one page with a long guide, because the work happens in another tool. "With an AI agent" comes first: one button copies a prompt with the website's key in it. "By hand" has numbered steps for each website builder. Each step says what to press and why, menu names are bold, and the last step is always how to check. Otto stays at the top while the guide scrolls (`tall`).
- Only owners and admins can open a setup. Everyone else is told whom to ask.

### Pulse (the AI) in the app
- Pulse's words appear in `--paper` blocks with the eyebrow "PULSE."
- Every number Pulse states links to the rows behind it.
- When Pulse isn't sure, it says so in plain words ("4 of these 6 matches are unsure").

---

## 13. Voice and tone

### Voice (always the same)
We sound like a sharp finance friend: clear, exact and on your side. We say the number, say what it means and say what to do. We keep it short.

### Tone (changes with the moment)
| Moment | Tone | Example |
|---|---|---|
| Good news | Plain, no cheering | "MRR rose 4.2% this week. Two annual upgrades drove most of it." |
| Bad news | Calm and useful | "Churn was higher than usual yesterday. 4 of 6 cancels named price. See the cancels." |
| Errors | Short, says the fix | "Couldn't reach Stripe. We'll try again in 2 minutes." |
| Selling | Confident, specific | "See your real MRR in 60 seconds. Plans from $9 a month." |
| Emails to a team's customers (Recover) | Polite, helpful, in the team's brand | "Your card didn't go through. Update it here to keep your account active." |
| Help and docs | Patient, step by step | "Open Settings, then Sources, then Connect Stripe." |

### Writing principles
1. **Number first.** Lead with what changed and by how much.
2. **Then why.** One sentence with the main cause.
3. **Then what to do.** One link or button.
4. **Clear and warm.** In the app, keep paragraphs under 3 sentences and most sentences under 20 words. In longer copy, mix sentence lengths and give each tip its reason.
5. **Plain words.** Write for a busy reader at a 9th grade level.

### Words we use
| Use | Instead of |
|---|---|
| MRR, ARR, churn, NRR | Spelled out every time (spell out once on the site) |
| Customers | Users, accounts (for paying customers) |
| Cancels | Churned users |
| Failed payment | Involuntary churn (in app copy) |
| Win back | Recapture, salvage |
| Connect | Integrate |
| Set up | Configure |
| Update your card | Update payment method details |
| Pulse found | AI detected, our algorithm identified |

### Words we never use
Unlock, supercharge, leverage, seamless, robust, revolutionary, game-changing, cutting-edge, delve, empower, synergy, best-in-class, world-class, magic, effortless, ninja, rockstar, crush it, skyrocket, 10x (as hype), "quietly," "simply," "just" (as in "just click").

Also never: emoji, exclamation points in the app, negative words about customers ("deadbeats," "bad payers," "losers").

### Sample copy
- **Home headline:** "**Revenue you can trust,** every single time."
- **Home subline:** "PulseARR turns Stripe into clear numbers, explains every change and wins back failed payments."
- **Primary button:** "Connect Stripe"
- **Secondary button:** "See a live demo"
- **Pricing line:** "Plans from $9 a month."
- **Recover headline:** "**Every failed card,** followed up for you."
- **Morning brief:** "MRR is $48,213, up $640 since yesterday. One expansion from Acme ($400) and two new Starter plans. Nothing needs you today."
- **Alert:** "Failed payments hit $1,140 this week, 2.4x normal. Most are cards from one bank. Recover is following up."
- **Empty state:** "Connect Stripe to see your MRR."
- **Error:** "Stripe didn't answer. Trying again."

---

## 14. Writing rules

- Sentence case everywhere except eyebrows.
- Use numerals for all numbers in the app ("3 customers"). On the site, spell out one through nine in running text.
- Oxford comma: yes.
- Contractions: yes ("we'll," "didn't").
- Dashes: avoid em dashes. Use a period or a comma.
- Use "you" for the reader and "we" for PulseARR. Pulse speaks in plain statements and never says "I think."
- Dates: "Nov 10, 2026." Times: "9:40 AM ET." Ranges: "Nov 1–10."
- Links say where they go ("See the cancels"), never "click here."
- Buttons start with a verb: Connect, Export, Save, Send, Turn on.
- Headlines have no period. Sentences under them do.
- No help text or cost notes inside working screens. Labels, buttons and real errors only. Explain things once on a tool's first screen.

---

## 15. Website

The website is the homepage, the privacy policy (`/privacy/`) and the terms (`/terms/`), in the app's look. Its source is `homepage/`: `page.ts` holds the words and layout, `sample.ts` the numbers, `style.css` the styles, `scene.ts` the street map in the hero and `main.ts` everything that moves. `npm run homepage` builds it into the one file `site/index.html`, with its styles, script, drawings and font inside, so the page asks no other server for anything until someone sends the form. `tests/homepage.test.ts` checks that the saved file is the built one, that the numbers add up and that every link goes somewhere.

### What the homepage does differently from the app
- **Type** is larger and fluid: H1 up to 62px, H2 up to 42px, both Inter 600. Text is 17 to 20px on a computer and 16 to 18px on a phone.
- **Corners** are 16px on big panels and 20px on the blue band, since they're much larger than the app's cards.
- **Drawings** are [Hairline](https://github.com/lucasmarkes/hairline) figures in our blue, one per idea, beside words that say the same thing. The hero's street map is ours, built from Otto's props.
- **Critters** (the visitors' made-up faces) stand for visitors, and a blue ring means that visitor pays.
- **Motion** runs by itself only in the hero, the product tabs and one customer's story. The pause button in the tab bar stops all of it, and it doesn't start for people who ask for less motion.

### Outline
1. **Hero:** what you'll learn, "Join the beta" and "Open the live demo", between visitors arriving and customers paying.
2. **The product:** Channels, Visitors, Revenue and Feed in tabs, labelled as sample data.
3. **The names** of places visits come from.
4. **One customer's story,** from an unknown visitor to a paying customer.
5. **The blue band:** traffic beside revenue for the same five channels.
6. **What customers have in common:** countries, first pages, devices and a goal.
7. **Setup** in three steps.
8. **How we count** MRR, with one worked example per rule.
9. **Data and privacy.**
10. **Pricing:** four plans with the MRR range under each price. Every plan has everything.
11. **Questions,** then the dark closing section with Otto and the beta form.

### Rules
- Offer only what exists today. When something ships or goes away, change the page in the same pull request.
- Example numbers come from the public demo and say "sample data". People and companies are made up.
- Company logos show where visits come from. Say that they belong to their owners, and never suggest that those companies are customers.

### Legal pages (the privacy policy and the terms of service)
- **Voice:** formal and exact, the one place the warm voice doesn't apply. Numbered sections and clauses, defined terms, "shall" for duties, no contractions, no summaries, jokes or thank-yous. Capitals are only for the warranty, liability and jury clauses, where US law expects them to stand out. Long dates ("December 23, 2026").
- **Source:** `homepage/privacy.ts` and `homepage/terms.ts` hold the words, and `homepage/doc.ts` numbers the clauses and links between them. `npm run homepage` builds `site/privacy/index.html` and `site/terms/index.html`. They have no script.
- **Privacy policy:** it says what the product does today. A change to what we store, how long we keep it, a cookie, or an outside company that sees people's data changes this page in the same pull request. Google sign-in, PostHog and AI are off, and the page says so. Update it before any of them is turned on.
- **Terms:** no fees are payable during the beta, because the app has no billing. Before billing ships, rewrite "Beta Period and Fees" and email account holders at least 30 days ahead, as the page promises.
- **Data processing addendum:** Schedule 1 of the terms. A new company that handles customers' data goes in its Annex C, after 30 days' notice to customers.
- `tests/privacy.test.ts` and `tests/terms.test.ts` compare the cookies, times and limits with the code.

### Blog (`/blog/`)
- **Source:** one Markdown file per article in `homepage/blog/posts/`, with its title, description and `publish` time. `npm run homepage` builds `site/blog/`. `tests/blog.test.ts` checks it.
- **Timing:** the pages are Caddy templates that read the clock, so an article answers 404 until its `publish` time and nothing lists or links to it before then. Everything can be deployed ahead. To move an article, change its `publish`, build and deploy.
- **Covers:** a Hairline figure in our blue, the tools' logos on platforms and visitors walking in (`homepage/blog/covers.ts`). `homepage/blog/plan.ts` picks each article's figure and color. `npm run covers -- <slug>` draws them, and needs Playwright.
- **Lists of tools:** say that PulseARR is ours, show a real screenshot of every tool, take prices from each company's own page and give the date they were checked.

### Compare pages (when we write them)
- Title: "PulseARR vs. Baremetrics." Short, fair, with a table of plans and features and a date ("Checked Nov 10, 2026"). Never insult the other product.

### SEO and AI search
- One H1 per page. Titles under 60 characters, descriptions under 155.
- A metric glossary page has the formula, a worked example and a free calculator.
- Track PulseARR's visibility in ChatGPT, Perplexity and Google AI answers through Arrowsterr from day one.

---

## 16. Email

### PulseARR's own emails (morning brief, reports, alerts)
- Width 600px. White body, `--navy-deep` header strip with the reverse logo.
- Eyebrow, then one serif number, then 2–4 short lines, then one button.
- Plain-text version always included.
- Subject lines: number first, under 50 characters. "MRR $48,213, up 1.3% this week."
- From: "Pulse at PulseARR <pulse@pulsearr.com>."

### Recover and cancel emails (sent for a team, to their customers)
- Wear the team's brand: their logo, their color, their name in "From." PulseARR appears only as a small "Sent with PulseARR" line, which paid teams can turn off.
- Polite and short. Never blame the customer. One button: "Update card."
- Default sequence tone moves from helpful ("Your card didn't go through") to clear ("Your account pauses in 3 days") and never threatening.

---

## 17. Social, ads and decks

### Social posts
| Place | Size |
|---|---|
| X and LinkedIn image | 1200 × 675 |
| LinkedIn square | 1200 × 1200 |
| Instagram and LinkedIn carousel | 1080 × 1350 |
| Open Graph image | 1200 × 630 |
| Product Hunt gallery | 1270 × 760 |

- Navy background, one two-tone headline in the serif, one product crop or one number card, logo bottom left.
- Build-in-public posts show our own Open page numbers with the date.
- No emoji, no hashtag walls (two at most).

### Ads
- One claim, one number, one button. "See your real MRR in 60 seconds. Plans from $9 a month."
- Comparison ads may name Baremetrics only with a dated, true price fact.

### Decks
- 16:9. Title slides on `--navy-deep` with a two-tone serif title. Content slides on white.
- One idea per slide. Numbers as big serif figures with a small label.
- Charts follow section 10 exactly.
- Footer: logo bottom left, page number bottom right, nothing else.

### Open Graph and Open pages
- Each public revenue page gets an auto image: company name, MRR, change, and "Verified by PulseARR" with the date.

---

## 18. Accessibility

- Text meets WCAG AA at minimum (4.5:1 for body, 3:1 for large text). The contrast table in section 4 lists safe pairs.
- Never show meaning with color alone. Every status color comes with a word or a sign (+ or −).
- Focus is always visible. Every action works with the keyboard.
- Every icon button and chart has an accessible name. Charts have a table view.
- Touch targets at least 40px on phones.
- Reduced motion is respected everywhere (section 11).
- Videos have no sound or carry captions.

---

## 19. Checklists

### Before a screen ships
- [ ] Only tokens, no raw hex codes
- [ ] One primary button
- [ ] Sentence case, no help text, no emoji
- [ ] Numbers use tabular figures and section 10 formats
- [ ] Charts have a title, a range and a source
- [ ] No cut-off text at 320px wide
- [ ] Keyboard and screen reader check done
- [ ] Reduced motion check done

### Before a page or post goes out
- [ ] Two-tone headline used at most once per section
- [ ] Blue under about 5% of the area
- [ ] Every claim is true and dated where it can change
- [ ] No Mosaic assets or wording
- [ ] Logo has its clear space
- [ ] Alt text on every image

### Do and don't
| Do | Don't |
|---|---|
| Lead with the number | Open with a setup sentence |
| Square cards on white with navy for depth | Rounded cards with shadows |
| One blue accent | Several bright colors |
| Serif for headlines and big numbers | Serif in body text or tables |
| Calm, slow motion | Bounces, spinners, looping effects in the app |
| Real product screens | Stock art or glowing AI pictures |
| Say what to do next | Leave the reader with only a chart |

---

## 20. Files and assets

| File | Holds |
|---|---|
| `docs/brand.md` | This guide |
| `docs/brand-tokens.css` | Colors, type, spacing, shape and motion tokens |
| `public/brand/` | Logo files, written by `npm run logo` (section 3) |
| `public/brand/social/` (to make) | Social, Open Graph and deck templates |

### Still to make
1. Pulse-line art set (hero, section breaks, empty states).
2. Social and deck templates.
3. A GT Canon and GT Standard license, or a final decision to stay on Newsreader and Inter.
