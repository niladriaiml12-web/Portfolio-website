// WHAT YOU WORK WITH. Only list what you could explain in an interview.

export const skills = {
  frontend: ["JavaScript", "React", "HTML", "CSS", "Bootstrap"],
  backend: ["Python", "Java", "C and C++", "Django", "Flask", "FastAPI"],
  databases: ["SQL", "PostgreSQL", "Neo4j", "Vector databases"],
  ai: ["Machine learning", "Deep learning", "NLP", "RAG", "LLM APIs", "Multi-agent systems"],
  tools: ["Git", "GitHub", "Docker", "Jupyter"],
  spoken: ["Bengali", "Hindi", "English"],
};

export const skillGroups = [
  { name: "AI and machine learning", items: skills.ai },
  { name: "Languages and back end", items: skills.backend },
  { name: "Front end", items: skills.frontend },
  { name: "Databases", items: skills.databases },
  { name: "Tools", items: skills.tools },
  { name: "Spoken languages", items: skills.spoken },
];
