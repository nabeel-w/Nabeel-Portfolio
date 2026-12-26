# Design direction

An arcade game set in the Matrix, starring one character: low-poly, big curls, black bar for sunglasses, long coat, guitar on his back. Clean first, playful second. When a screen feels busy, take something away.

## Two worlds

| World                    | Where                                              | Feels like                         |
| ------------------------ | -------------------------------------------------- | ---------------------------------- |
| The code                 | Home page, footer, errors                          | Near black, green light, slow rain |
| The white room (`.room`) | Anything people read, the admin, the splash screen | Paper, ink, quiet                  |

## Colours

Tokens live in `src/app/globals.css`. Use them, never raw values. Contrast is measured against the background of the same world, and body text needs at least 4.5.

| Token      | The code        | White room      |
| ---------- | --------------- | --------------- |
| Text       | `#eef2ea`, 17.6 | `#0a120d`, 17.3 |
| Muted text | `#a3b5a8`, 9.2  | `#47564c`, 7.1  |
| Accent     | `#4dff88`, 15.2 | `#0b6b34`, 6.0  |
| Errors     | `#ff6b6b`, 7.2  | `#b3261e`, 6.0  |

Sunburst orange (`#f0913a`, from the guitar) is only for focus rings and strings in code.

## Lettering

Special Elite for headings, buttons and menus. Courier Prime for everything people read. Both are self-hosted. No third typeface, except the system's own for code.

## Motion

- One thing moves at a time, and only when it says something: the rain is the background, the lens shows the code inside the character, the run means loading.
- Nothing flashes more than three times a second. The cursor blinks about once a second.
- Every moving thing has a still version for people who prefer reduced motion: no splash, no rain, a still picture instead of a moving one. Moving pictures can always be paused.
- Letters behave like a typewriter: they appear one after another or jump in steps, and never slide or fade in word by word. A title decodes in under half a second when someone points at it or reaches it with the keyboard.
- Hover and focus take 0.2 seconds or less. The splash leaves in 0.6 seconds, starting slowly and ending slowly.
- The camera never moves by itself. The character leans a little with the mouse, and that is all.
- Sound is off until someone turns it on.

## Pictures

The character is generated in ChatGPT from the approved originals in `assets/character`, always passing the existing picture along so he stays the same person. Generated art never stands in for a product screenshot. Pictures and small moving ones only, no video.

## What we took, and what we left

- From The Matrix: green code on black, and the white room. Not its logo, its actors or its film stills.
- From old arcade games: the select screen, the low-poly hero, "continue?" jokes. Not the clutter around the screen.
- From typewriters: the worn letters and the block cursor. Not paper textures or sepia.
- From AshyanPortfolio: a full CMS behind a fast site, and share previews. Not its look.

## Phones

Text first, character below it. No contents list beside posts. The page must never scroll sideways, and the browser tests check that.
