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
    slug: "legacy-modernization",
    title: "AI-Driven Legacy Modernization",
    type: "Multi-agent AI system. Best AI/ML Track winner, Innofusion3.O",
    kind: "ai",
    summary: "AI agents that move an old Java monolith to modern microservices.",
    problem: "Old Java systems are hard to change. Moving them to microservices can break the business logic inside.",
    work: "I designed a five-stage pipeline. JavaParser reads the old code, Neo4j maps what depends on what, and OpenRewrite changes the Java code. An LLM prompt pipeline then generates FastAPI services. I also built a dashboard where a person can filter, review and approve each module, with a confidence score next to it.",
    result: "Won Best AI/ML Track at Innofusion3.O. Locust tests check that old and new behave the same.",
    note: "Best AI/ML Track. He won it.",
    stack: [
      { name: "Python", use: "the new services" },
      { name: "JavaParser", use: "reads old code" },
      { name: "Neo4j", use: "dependency graph" },
      { name: "OpenRewrite", use: "rewrites Java" },
      { name: "FastAPI", use: "service framework" },
      { name: "Locust", use: "parity tests" },
    ],
    links: { live: "", code: "" },
    photos: [{ file: "pipeline.jpg", caption: "The five-stage pipeline" }],
  },
  {
    slug: "heart-disease-prediction",
    title: "Heart Disease Prediction",
    type: "Machine learning web app",
    kind: "website",
    summary: "Enter 11 health values and get a heart disease risk score.",
    problem: "Heart risk depends on many values at once, and a table of numbers is hard to read.",
    work: "I compared five models on 918 patient records and chose K-Nearest Neighbors, because it also gives a probability for each answer. A Flask API serves the model, and a React page shows the risk as a clear chart.",
    result: "86.4% accuracy on 184 test records, live on the web. It is for learning, not for medical advice.",
    note: "He trained this himself?",
    stack: [
      { name: "React", use: "the form, chart" },
      { name: "Flask", use: "serves answers" },
      { name: "scikit-learn", use: "the KNN model" },
      { name: "Python", use: "training code" },
    ],
    links: { live: "https://heartdeseasepred.vercel.app", code: "https://github.com/niladriaiml12-web/heart_desease_pred" },
    photos: [
      { file: "home.jpg", caption: "The patient form" },
      { file: "result.jpg", caption: "A low-risk result" },
    ],
  },
  {
    slug: "hospital-management",
    title: "Hospital Management System",
    type: "Full-stack web app",
    kind: "website",
    summary: "Patients, doctors, appointments, prescriptions and bills in one place.",
    problem: "A hospital has to keep patients, doctors, appointments and bills in step with each other.",
    work: "I built it with Django. Admins, doctors, patients and staff each get their own login. It handles booking without clashes, prescriptions with follow-ups, and invoices with tax and payment status. There is also a REST API.",
    result: "One system covers the visit from booking to bill, with four kinds of login.",
    note: "One system, four logins",
    stack: [
      { name: "Python", use: "the language" },
      { name: "Django", use: "the server" },
      { name: "MySQL", use: "the data" },
      { name: "Bootstrap", use: "the screens" },
      { name: "Django REST", use: "the API" },
    ],
    links: { live: "https://hospital-management-system-five-psi.vercel.app", code: "https://github.com/niladriaiml12-web/Hospital-management-System" },
    photos: [
      { file: "login.jpg", caption: "The sign-in page" },
      { file: "register.jpg", caption: "Patient registration" },
    ],
  },
  {
    slug: "medtech",
    title: "MEDTECH",
    type: "AI-assisted research tool. 1st runner-up, Hackolution 2026",
    kind: "ai",
    summary: "A drug-research tool for doctors and medical researchers.",
    problem: "Doctors and researchers need support while they develop new medicines.",
    work: "An AI-assisted tool that helps them with drug research during development.",
    result: "1st runner-up at Hackolution 2026, as a team of four.",
    note: "1st runner-up, 2026",
    stack: [],
    links: { live: "", code: "" },
    photos: [{ file: "team.jpg", caption: "Our team at Hackolution 2026" }],
  },
  {
    slug: "hr-management",
    title: "HR Management System",
    type: "Web app",
    kind: "website",
    summary: "A web application for everyday HR operations.",
    problem: "HR work is easier to follow when it is in one system.",
    work: "I developed the web application with Django.",
    result: "A working Django project for HR operations.",
    note: "HR, in one place",
    stack: [{ name: "Python", use: "the language" }, { name: "Django", use: "the server" }],
    links: { live: "", code: "" },
    photos: [],
  },
  {
    slug: "food-delivery",
    title: "AI-Powered Food Delivery",
    type: "Website",
    kind: "website",
    summary: "A food delivery website, built and deployed with the help of AI tools.",
    problem: "People need a simple way to order food online.",
    work: "I built and deployed the site using AI tools.",
    result: "Built and deployed as a working site.",
    note: "Hungry?",
    stack: [],
    links: { live: "", code: "" },
    photos: [],
  },
];
