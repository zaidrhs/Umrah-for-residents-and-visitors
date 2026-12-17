# Update pass on the client's page — what changed

Baseline: `hajj-App-current.tsx` + `hajj-index-current.css` (the client's own newest files).
Rule followed: improve the existing work only. No rebuild, no deletion of existing sections, offers,
form fields, languages, admin panel, invoice summary or footer. Backup kept as
`index-old-2026-12-17.html` (the page exactly as it was before these edits).

## Changed

1. **Header — now a 72 px bar, as in the reference.** Before: 320 px tall, with the four section
   buttons inside the green bar. Now: a 72 px `#084C35` bar that sticks to the top and holds the gold
   logo, the name (عمرة / المقيم والزائر), the subtitle "خدمة موثوقة لضيوف الرحمن", the language pill and
   the WhatsApp pill 0535886495. The four section buttons moved to a strip directly under the bar on
   the page background: white fill, green border, gold when active — as drawn in the mockup.
   Measured height 72 px at 320, 360, 375, 390, 393, 412 and 430 px.
2. **"اختيار العروض" heading.** Was plain green text; now carries the gold underline stroke from the mockup.
3. **Floating WhatsApp button.** Was a green pill at the bottom-left sitting on top of the offer text.
   Now the white pill with the green circle and "واتساب / 0535886495" on two lines, bottom-right, as in
   the mockup. It still hides itself while the booking form or the footer is on screen (existing behaviour kept).
4. **Calendar day status.** Added the three-state indicator the client's board asks for:
   متاح `#15803D`, محجوز `#DC2626`, غير متاح `#6B7280`, with a dot on every day row and a key under the
   list ("حالة الأيام"). A day marked محجوز or غير متاح cannot be selected. States come from data
   (collection `day_status`: `{date, state}`); with no data every day shows متاح, and محجوز is not shown
   in the key at all — no invented booked days.
5. **Calendar start date.** Was hardcoded to 16 December 2026; it now starts from today, so the 45-day
   window does not go stale on the live site.
6. **New strings in all nine languages** for the subtitle and the day-status key.
7. `index.css` is unchanged: the 15 approved colours were already defined there as CSS variables, and
   the palette panel with all 15 swatches was already at the bottom of the page. Both kept as they were.

## Could not match exactly, and why

- **Two offer cards per row on mobile (mockup) vs one per row (built).** At 320–430 px two cards per
  row gives roughly 145 px per card and buttons well under 48 px, which breaks the client's own rules
  ("أزرار لمس لا تقل عن 48 بكسل", "خط إدخال 16 بكسل"). One per row is kept; two/three columns from
  tablet width up, as in the existing code. Client decision if he prefers the drawing.
- **Section buttons under the bar scroll away.** The mockup shows them on the page background, not
  inside the green bar, and the client asked for a 72 px header, so only the 72 px bar sticks.
- **Subtitle hidden below 412 px, brand name on two lines at 390–393 and three lines at 320.**
  At 320 px the brand, the language pill, the number pill and 48 px targets cannot share one 72 px row
  on one line. Nothing is clipped or truncated; nothing scrolls sideways.
- **Calendar stays inside the booking form (vertical 45 days, as the docx asks) instead of the separate
  "تقويم التواريخ المتاحة" card drawn in the mockup.** Adding a second calendar would duplicate it.
- **Standalone build has no backend.** Every read/write goes to `fetch("actions")`, which does not exist
  outside his Laravel app, so the "الحجوزات المستلمة" block shows its error line and the day-status /
  favourite reads fall back to defaults. On his server these are the Laravel routes.

## Verified (real Chrome, the delivered single-file page)

- 320 / 360 / 375 / 390 / 393 / 412 / 430 px: horizontal overflow 0 px at every width, header 72 px,
  smallest input font 16 px, no touch target under 48×48 px.
- Tapping an offer: page jumps from y=559 to y=13457 in one click, cursor lands in الاسم الأول, and the
  "هذا العرض الذي اخترته، أكمل الحجز الآن" alert is visible.
- Empty submit: scrolls to and focuses الاسم الأول and shows the `#DC2626` alert.
- "المزيد من العروض" in the hotels section: 15 offers and 15 WhatsApp links after expanding.
- 1280 px desktop checked as well. No JavaScript errors.
