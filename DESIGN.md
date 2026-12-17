# Design notes

One system for every page. Change a token or a layout rule here and in `src/app/globals.css`, not page by page.

## Who and what for
- **Donors:** ordinary people in Trincomalee, mostly on phones. They register, reply to a request, or remove themselves. Each page has one job.
- **The admin:** one person working fast, sometimes in an emergency, on a laptop or a phone. They need to see who is ready, message them, and see who said yes.

## Direction
The obvious look is a cream page with a serif headline, or a hospital-white page with a red cross. This design takes its colour from the place: the deep water of Trincomalee's bay. Deep harbour teal is the structure (brand panel, admin top bar, main buttons). Blood red appears only where it means blood: a blood group, and the drop.

## Colour (tokens in `src/app/globals.css`)
| Token | Hex | Used for |
|---|---|---|
| panel | `#0B2D33` | Brand panel, top bars, main buttons |
| paper | `#F2F5F4` | Page background |
| surface | `#FFFFFF` | Cards, tables, inputs |
| ink | `#10262C` | Text |
| muted | `#4A6167` | Secondary text (contrast 5.9:1 on paper) |
| line | `#DCE5E4` | Card and row dividers |
| line-strong | `#9DB0B3` | Input borders, so fields are clearly visible |
| blood | `#C0152F` on `#FBE9EC` | Blood groups and the drop only |
| harbour | `#0F6E7A` | Focus rings, ticks, progress |
| problem | `#A61B1B` on `#FDECEC` | Errors, and the Critical pill |

Status is always a word in a pill (Ready now, Ready from 15 Feb 2027, Unavailable, Urgent, Critical, Open, Fulfilled), never colour alone.

## Type
- **Bricolage Grotesque** for headings, numbers, buttons and blood groups.
- **Figtree** for everything people read or type. Tamil and Sinhala fallbacks are listed for later.
- Scale: public headline 38 / 48 / 56 px (phone / tablet / desktop); page title 28 / 32; section title 17 to 18; body 16; table and form text 15; labels 14 semibold; hints and errors 13. Inputs stay 16 px or more so iPhones never zoom.
- Sentence case everywhere. No all-caps labels and no eyebrow text.

## Layout
One 8 px grid. Radii: 10 for controls, 16 for cards, full for pills. Text is left-aligned inside every card.

| Surface | Structure |
|---|---|
| Home (register) | Split screen. Left: sticky brand panel with the headline, a live donor card and three promises. Right: a four-step registration in a 36 rem column, with “Who can register” and “What happens next” under it, or beside it from 1536 px. On a phone the panel becomes a short header without the card. |
| Status, reply, removed and admin sign-in | The same split as the home page: brand panel with the bay on the left, one card on the right. On a phone the panel is just the brand bar. |
| Admin | One bar across the top: brand, Donors, Requests, New blood request, Sign out. No sidebar, so every page gets the full width. Every page starts with the same header: back link, title, one line of context on the left; the main actions on the right. |

## Registration steps (public form)
One question at a time, because a long form looks like work and a short screen looks like a minute.
1. Blood group (big tap targets). 2. Name and mobile number. 3. Area, date of birth, last donation (optional). 4. Check and confirm: a summary with a Change link per row, then the two agreements.
- A four-segment progress bar sits above the step. Finished steps are tappable to go back. Step labels show from tablet width up.
- Continue checks only the current step, using the same `validateRegistration` rules as the server. Enter does the same from a text field. Only the last step’s button registers.
- The server still checks everything. If it rejects something, the form jumps to the first step with a problem and keeps everything typed.
- Focus moves to the first field of each new step, and the step title is announced.
- The admin’s Add donor form stays a single screen: the admin enters many donors quickly and does not need to be guided.

## The donor card (curiosity)
The brand panel holds a card that fills in as the person answers: blood group pops in, then name and area, and once they enter a last donation date it says when they can donate again. It only mirrors what was typed; nothing is saved until Register. It is hidden from screen readers (the form already says everything) and its status line is hidden on phones to keep the blood-group choices on the first screen.

## Alignment rules
- **Admin width:** the top bar and the page share one left edge and one right edge, up to 120 rem.
- **Large monitors:** the root font size grows at 1600 px and 1850 px, so everything (all sized in rem) grows together.
- **Admin forms are one sheet in columns** (donor: about them, blood, card and confirm; request: blood, where and when, who to ask and the message). Three columns from 1100 px, two from 768 px, one on a phone.
- **Under a form:** what helps avoid doing it twice (“Added recently”, “Already open”).
- **Request page:** a summary bar across the top; donors to message on the left (two columns from 1536 px), replies on the right. On a phone, replies come first.
- **Requests list:** one full-width row per open request (what, progress, who is coming), then closed requests beside the ready donor counts.
- **Donor list:** three layouts. Phone: stacked cards. Tablet and small laptop (768 to 1279 px): one compact row with three columns. Large screens: a table with name, phone, group, area, status and actions. The three actions have fixed slots, so they line up on every row.
- **Bulk actions:** ticking a donor turns the list’s top bar into the actions for the ticked rows. It stays under the top bar while scrolling. Deleting always takes a second tap.
- **Send queue:** WhatsApp can’t be sent to many people from a link, so ticked donors are sent one tap at a time from a panel pinned to the bottom of the screen.
- **Phones:** the public page has a short header (no donor card) so the blood group choices are on the first screen.

## Forms
- Grouped into labelled sections (About you, Blood, Before you register) separated by a hairline.
- Short fields sit two to a row on wider screens, one per row on a phone.
- Labels sit above fields. Optional fields say "(optional)" in the label. Errors appear under the field in words, and disappear when the field is edited.
- Blood group and urgency are big tap targets, not dropdowns.

## The memorable part
The donor dashboard opens with **one joined strip of the eight blood groups**, like a blood bank shelf: each group is a tube filled to the share of its donors who are ready now, with the number beside it. Tap a cell to filter the list. It replaces eight separate boxes, so the first thing the admin sees is the answer to “who can I call for O negative?”.

## Tables and lists
- Wide screens: real columns under a header (name and phone, group, area, status, actions), with the same widths in every row.
- Phones: each row becomes a compact card with the same information.
- "Record donation" takes two taps on purpose, because it locks a donor out for 4 months.
- A request shows a progress bar of donors who said yes against the units needed.

## Icons
A drop for the brand, and a small set of line icons (same stroke, same size) only where they speed up scanning: the two navigation items, add, download, send, call, search and sign out. No icon library.

## Motion
Only in response to what the person does: chip fill, button press, border colour. Nothing animates on load. All motion is off for people who ask their device to reduce motion.

## Accessibility
- Every field has a label (search and filters keep theirs for screen readers).
- Visible focus ring on everything that can be tabbed to.
- Tap targets are at least 40 px tall (48 px for fields, 52 px for main buttons).
- Blood-group chips are real radio buttons with spoken labels ("O negative").
- The top bar highlights the current page and marks it for screen readers.

## Copy rules
Plain words, active voice, one job per sentence. Buttons say what happens ("Register as a donor", "Send on WhatsApp", "Mark as fulfilled"). The same action keeps the same name everywhere.

## Pages that keep a rule from earlier phases
- Public and private link pages are kept out of search engines and are never cached.
- The CSV link is a quiet text link with an icon, and says how many donors it will download.
