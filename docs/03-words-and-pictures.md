# Words and pictures

## The bio in three lengths

The full one lives in the admin under Settings and is the only one the site shows. Change it there first, then here.

**One line.** Full-stack software engineer from Kolkata, India, and maintainer of Anonify, an open-source document redaction tool.

**Short.** Nabeel Wasif is a full-stack software engineer from Kolkata, India. He builds products where AI agents do the legwork and a person keeps the final say, and he maintains Anonify, an open-source document redaction tool. He is moving to Ilmenau, Germany, for a master's at TU Ilmenau.

**Full.** Nabeel Wasif is a full-stack software engineer from Kolkata, India. He works at Citizen Techies, building a project management platform for home builders with AI agents alongside the team, and maintains Anonify, an open-source document redaction tool. He is moving to Ilmenau, Germany, for the Research in Computer and Systems Engineering master's at TU Ilmenau.

## What may be claimed

- Client and employer work: only what is already public.
- Numbers come from a file that others can open, such as the Anonify benchmark, and keep their limits ("100 made-up documents").
- Generated art is never shown as a picture of a product. Products get real screenshots.

## The recipe for a new picture

All art is made in one ChatGPT chat, so each new picture can point back to the last good one. A prompt has these parts, in this order:

1. **Point back.** "The exact same low-poly arcade character as in the earlier sheets, same style, same proportions."
2. **Repeat what must not change.** Big dark curls, a solid black bar as sunglasses, short beard, long black coat, black boots, a sunburst acoustic guitar on his back, a thin green light on the right edge.
3. **Say the one new thing.** A pose, or numbered frames that tell a tiny story.
4. **Pin the layout.** For a sheet: "a strict grid of 4 columns and 2 rows, 8 frames, same size, same head height and same ground line in every frame, clear empty space around each one."
5. **Leave things out.** "Transparent background, no text, no numbers, no grid lines, no ground, no shadows."

What went wrong before, so it doesn't again:

- "Transparent" can come back as a painted background. Ask for "a real alpha channel, like the first running sheet".
- Coats and hands reach into the next frame. Ask for more empty space, and check every frame edge.
- Feet slide. Name the frame and say that both boots stay on the ground line.

Save the result in `assets/character/`, add it to `scripts/build-art.mjs` and run the script. It cuts, shrinks and writes the files in `public/art/`. The photos the character is based on never enter this repository.

## Where each picture comes from

| Picture               | File in `assets/character` | Used on                          | The new thing in its prompt                                          |
| --------------------- | -------------------------- | -------------------------------- | -------------------------------------------------------------------- |
| Model sheet           | not kept                   | nowhere, the start of all others | An original 1990s polygon fighting game character, made from a photo |
| Standing              | `hero.png`                 | Home page, share pictures        | Relaxed stance, three-quarters to the right, coat lifted by wind     |
| Playing guitar        | `guitar.png`               | Beside the contact form          | Sitting cross-legged with the guitar in his lap                      |
| Running, 8 frames     | `run.png`                  | Loading screen                   | A looping run seen from the side                                     |
| Lost, 8 frames        | `lost.png`                 | "Page not found"                 | Looking left, right and at the floor, then a big shrug               |
| Knocked out, 6 frames | `knockout.png`             | "Something broke"                | Dizzy, falling, flat on his back beside the guitar. No injuries      |
| Waving, 8 frames      | `wave.png`                 | Emails, admin overview           | Only the arm, the head and a small smile move                        |

### Covers

Six covers in `assets/media/covers`, made as one set at 1536x1024. Each prompt repeats: "same character, same setting and light", near-black background, faint green rain, dark floor with a soft reflection, lots of empty space, no text. Their descriptions start with "Illustration", so nobody takes them for a product.

| Cover                   | Used on                    | Scene                                                                          |
| ----------------------- | -------------------------- | ------------------------------------------------------------------------------ |
| `code-space.webp`       | CodeSpace                  | Playing an arcade cabinet that runs code, five cartridges above it             |
| `tapup.webp`            | TapUp                      | Tossing files into an amber folder, each one gets a green tag                  |
| `assessor-agent.webp`   | Assessor Agent             | Checking a list with a magnifying glass, beside a safe with the project's icon |
| `anonify-original.webp` | Anonify, the original      | The old logo as a museum piece, a marker pen in hand                           |
| `agent-asks.webp`       | "An agent that has to ask" | A small robot shows one suggestion, the person has the button                  |
| `old-project.webp`      | "A Sunday morning..."      | Lifting an old computer out of a chest, coffee in hand                         |

For the two with a logo, the real logo file was attached and the prompt said "unchanged in shape and colours".

The logo was picked from a sheet of four ideas (curls with a redaction bar as sunglasses) and then drawn by hand as SVG in `build-art.mjs`. The two pictures in `assets/blog` are the owner's own, from the LinkedIn posts.
