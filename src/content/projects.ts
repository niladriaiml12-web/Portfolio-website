// YOUR PROJECTS. The first three hang on the wall. Any extra ones appear in the case files and on the résumé page.
//
// To fill one in:
//   1. Change title, summary, problem, work and result.
//   2. Paste the links. Leave "" if there is none yet: the button then says "coming soon".
//   3. Put photos in  public/projects/<slug>/  and list them in `photos`. The first one goes on the wall.
//   4. List the tech stack. The first four go on the wall as tags.
//      If two neighbouring projects use the same tech name, the red thread connects them by itself.

export type Project = {
  slug: string; // the page address: /projects/<slug>
  title: string;
  type: string; // short label, for example "AI project"
  kind: "ai" | "website" | "app"; // which sample picture to draw until you add photos
  summary: string; // one line
  problem: string;
  work: string;
  result: string;
  note: string; // the sticky note next to it, up to six words
  stack: { name: string; use: string }[];
  links: { live: string; code: string };
  photos: { file: string; caption: string }[];
};

export const projects: Project[] = [
  {
    slug: "project-1",
    title: "Project 1",
    type: "AI project",
    kind: "ai",
    summary: "One line about what this AI project does.",
    problem: "What was slow, hard or missing before you built this? Two sentences are enough.",
    work: "What did you do yourself? For example: collected the data, trained the model and put a web page in front of it.",
    result: "What changed? One real number is best: accuracy, hours saved or people using it.",
    note: "He trained this himself?",
    stack: [
      { name: "Python", use: "training code" },
      { name: "PyTorch", use: "the model" },
      { name: "FastAPI", use: "serves answers" },
      { name: "React", use: "upload page" },
    ],
    links: { live: "", code: "" },
    photos: [
      // { file: "home.jpg", caption: "The upload page" },
    ],
  },
  {
    slug: "project-2",
    title: "Project 2",
    type: "Website",
    kind: "website",
    summary: "One line about who this website is for.",
    problem: "Who needed this website, and what could they not do without it?",
    work: "Which parts did you design and build? Mention the screens, the server and the database.",
    result: "What happened after it went live? One real number or one real sentence from a user.",
    note: "He did front AND back end?",
    stack: [
      { name: "React", use: "the screens" },
      { name: "Node.js", use: "the server" },
      { name: "MongoDB", use: "the data" },
      { name: "Tailwind", use: "the styling" },
    ],
    links: { live: "", code: "" },
    photos: [],
  },
  {
    slug: "project-3",
    title: "Project 3",
    type: "Mobile app",
    kind: "app",
    summary: "One line about what people use this app for.",
    problem: "What problem did you notice, and who has it?",
    work: "What did you build first, and what was the hardest part to get right?",
    result: "What can people do now? One real number or a short, honest result.",
    note: "It fits in your pocket",
    stack: [
      { name: "React Native", use: "the app" },
      { name: "Node.js", use: "the server" },
      { name: "Firebase", use: "sign-in, alerts" },
      { name: "Figma", use: "the design" },
    ],
    links: { live: "", code: "" },
    photos: [],
  },
];
