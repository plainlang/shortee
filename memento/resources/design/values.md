# Design values

The exact values of the look that the mockups show. Sizes are in CSS pixels; a line height follows a font size after
a slash.

## Page

- Background `#090909`, text white `#ffffff`.
- Font Inter, falling back to `ui-sans-serif, system-ui, sans-serif`; body text 16/24, bold is weight 700.
- Header, main content and footer share one centered column, at most 640 wide, with 16 of padding left and right.
- Header: 24 of padding above and below; the link to the home page in 20/28 bold white.
- Main content: 32 of padding above and below.
- Footer: 24 of padding above and below; centered 14/20 text in `#a1a1aa`.

## Home page

- Hero line: 30/36 bold, left-aligned; the app name in it in `#e0ff6e`.
- Form: 32 below the hero line, 24 between its fields.
- Label: 16/24 bold, 8 above its field; the asterisk of a required field in `#f87171`.
- Text field: full width, transparent background, 1 border in `#3f3f46`, radius 8, padding 10 above and below and 12
  left and right. A focused field has a 2 outline in `#e0ff6e`.
- Invalid field: a 2 outline in `#f87171`, and its message in 14/20 `#f87171`, 8 below the field.

## Buttons

- Main button (the submit button of the form, and the link to a new form after a result): right-aligned, background `#e0ff6e`, 16/24 bold text in `#090909`,
  radius 8, padding 10 above and below and 20 left and right. 90% opacity on hover; 60% when disabled, with the
  spinner 8 left of the text.
- Small button (the copy button of the result): 14/20 text, 1 border in `#3f3f46` that turns `#e0ff6e` on hover, radius 6, padding 6 above
  and below and 12 left and right, a 16 icon 6 left of the text.

## Alerts

- Padding 16, radius 8, a 20 icon 12 left of the bold message.
- Success: text `#15803d` on `#dcfce7`. Error: text `#dc2626` on `#fee2e2`.

## Result

- 32 below the form. The success alert first, then the old URL and the new URL, each in a block with 24 of padding
  above and below, with a 1 line in `#3f3f46` after each block.
- Block heading: 16/24 bold, 8 above the link.
- Link: `#e0ff6e`, underlined on hover, broken at any character when it does not fit, with a 16 external-link icon
  6 after it.
- Length line: 14/20 `#a1a1aa`, 4 below the link.
- The copy button 12 below the length line of the new URL.
- The link to a new form 24 below the last line.
