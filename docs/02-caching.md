# Caching

Every public page is ready-made HTML. The database is only asked again after something changed.

## Content

Reads go through `src/features/content/queries.ts`. Each is cached under a tag, and every save in the admin expires the tags it touches through `invalidate`.

| Tag                 | Holds                          | Expired by                                                                      |
| ------------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| `site`              | Name, job, bio, profiles       | Settings                                                                        |
| `projects`          | The list of published projects | Saving, publishing or deleting a project, or describing or replacing an image   |
| `project:<address>` | One project                    | The same, for its old and new address                                           |
| `posts`             | The list of published posts    | Anything on a post, and anything on a project, because posts name their project |
| `post:<address>`    | One post                       | The same, for its old and new address                                           |
| `milestones`        | The journey                    | Saving or deleting a stage                                                      |

Projects, journey and site details stay cached until they change. Posts are also refreshed every hour, so scheduled ones appear on time.

## Files

| What                  | How long                                | Why it is safe                         |
| --------------------- | --------------------------------------- | -------------------------------------- |
| `/media/...`          | A year, never rechecked                 | A changed picture gets a new address   |
| `/media/cv/...`       | Five minutes                            | A removed CV has to disappear          |
| Fonts and scripts     | A year, never rechecked                 | Next.js puts a fingerprint in the name |
| `/art/...`            | A day, then refreshed in the background | Same name after a change               |
| `/og/...`             | A day at the edge                       | Titles can change                      |
| Admin, preview, login | Never                                   | Personal                               |
