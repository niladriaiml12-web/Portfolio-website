# Niladri Saha, portfolio

A detective's evidence wall in 3D. Scroll, and the red thread leads you from the suspect to the projects, the skills and the history, and back to him.

Built with Next.js, TypeScript and Three.js.

## Run it on your computer

```
npm install
npm run dev
```

Then open http://localhost:3000

## Change the content

Everything you may want to change is in `src/content`. Save the file and the wall updates.

| File | What is in it |
| --- | --- |
| `projects.ts` | Your projects: text, links, photos and tech stack |
| `profile.ts` | Name, headline, statement, WhatsApp, email, Instagram, LinkedIn, résumé PDF |
| `skills.ts` | Languages, front end, databases, AI, tools |
| `history.ts` | Education, first role, now, awards |
| `activity.ts` | LeetCode counts. Until they are filled in, that card shows your tools |

### Fill in a project

1. Open `src/content/projects.ts` and find the project.
2. Change `title`, `summary`, `problem`, `work` and `result`.
3. Paste your links:

   ```ts
   links: { live: "https://my-project.com", code: "https://github.com/me/my-project" },
   ```

4. Put your photos in `public/projects/<slug>/` and list them. The first one goes on the wall. Wide pictures of about 1600 x 1000 work best. For a mobile app, use tall screenshots.

   ```ts
   photos: [
     { file: "home.jpg", caption: "The home page" },
     { file: "result.jpg", caption: "The result page" },
   ],
   ```

5. List the tech stack. The first four are pinned to the wall. If two neighbouring projects use the same name, for example `React`, the red thread connects them.

   ```ts
   stack: [
     { name: "React", use: "the screens" },
     { name: "Node.js", use: "the server" },
   ],
   ```

If you change a `slug`, rename the photo folder too. A fourth project goes at the end of the list: it gets its own page and appears under "Next cases" on the wall.

### Make the opening effects stronger or softer

The lamp, smoke, red glow and dust over the video are drawn in code. Their strengths are the four numbers in `LOOK`, at the top of `src/story/air.ts`. Use 0 to turn one off.

### GitHub activity

The wall reads the public activity chart of the username in `src/content/profile.ts` each time someone opens the site, at most once every five minutes. No token is needed. Work in private repositories only counts if you turn on "Include private contributions" on your GitHub profile. If GitHub can't be reached, the wall shows a pattern marked as a sample.

## Where things are

```
src/content   the words, links and photos
src/app       the pages: home, case files, résumé
src/story     the scroll timing and the home page
src/three     the 3D wall: papers, thread, camera, light
src/ui        menu, case file, contact desk
public        video, photos, fonts, project photos
```

`npm run check` looks for mistakes, `npm run build` makes the version for the internet.

Fonts are under the SIL Open Font License and Apache License 2.0. Icons are from Bootstrap Icons (MIT).
