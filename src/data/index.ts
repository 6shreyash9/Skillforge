import rawSkills from "./skills.json";
import rawRoles from "./roles.json";
import coreQuestions from "./questions.json";

export const domains = [
  "Software",
  "Cloud",
  "Data",
  "AI/ML",
  "Security",
  "Other CS",
] as const;
export type Domain = (typeof domains)[number];
export interface Role {
  id: string;
  name: string;
  domain: Domain;
  overview: string;
  dayInLife: string[];
  levels: string[];
  skills: { skillId: string; weight: number; required: boolean }[];
  tools: string[];
  projects: string[];
  interviewTopics: string[];
  salary: { inr: [number, number]; usd: [number, number] };
  demand: number;
  trend: number[];
  relatedRoles: string[];
}
export interface Question {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  difficulty: number;
}
export interface Resource {
  id: string;
  skillId: string;
  type: string;
  title: string;
  creator: string;
  level: string;
  language: string;
  duration: number;
  url: string;
  verified: boolean;
}
export interface Skill {
  id: string;
  name: string;
  aliases: string[];
  category: Domain;
  why: string;
  ladder: string[];
  tasks: string[];
  prerequisites: string[];
  hours: number;
  resources: string[];
  quiz: Question[];
}
export const roles = rawRoles as Role[];
export const roleById = Object.fromEntries(
  roles.map((r) => [r.id, r]),
) as Record<string, Role>;
export const youtubeSearch = (q: string) =>
  "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
const sources: Record<string, [string, string]> = {
  javascript: [
    "MDN JavaScript Guide",
    "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
  ],
  html: ["MDN HTML", "https://developer.mozilla.org/en-US/docs/Web/HTML"],
  css: ["MDN CSS", "https://developer.mozilla.org/en-US/docs/Web/CSS"],
  typescript: [
    "TypeScript Handbook",
    "https://www.typescriptlang.org/docs/handbook/intro.html",
  ],
  react: ["React Learn", "https://react.dev/learn"],
  python: ["Python Tutorial", "https://docs.python.org/3/tutorial/"],
  kubernetes: ["Kubernetes Concepts", "https://kubernetes.io/docs/concepts/"],
  docker: ["Docker Docs", "https://docs.docker.com/get-started/"],
  sql: [
    "PostgreSQL SQL tutorial",
    "https://www.postgresql.org/docs/current/tutorial-sql.html",
  ],
  rust: ["The Rust Book", "https://doc.rust-lang.org/book/"],
  go: ["A Tour of Go", "https://go.dev/tour/"],
  pytorch: ["PyTorch Tutorials", "https://pytorch.org/tutorials/"],
  tensorflow: ["TensorFlow Tutorials", "https://www.tensorflow.org/tutorials"],
  terraform: [
    "Terraform Tutorials",
    "https://developer.hashicorp.com/terraform/tutorials",
  ],
  nextjs: ["Next.js Learn", "https://nextjs.org/learn"],
  git: ["Pro Git", "https://git-scm.com/book/en/v2"],
  pandas: [
    "pandas Getting Started",
    "https://pandas.pydata.org/docs/getting_started/",
  ],
  numpy: ["NumPy Learn", "https://numpy.org/learn/"],
};
type Entry = (typeof rawSkills)[number];
function resourcesFor(s: Entry): Resource[] {
  const alias =
    s.id === "security-assessment" ? "security control assessment" : s.name;
  const queries = [
    [
      s.name + " foundations",
      alias + " " + s.ladder[0] + " beginner course",
      "Beginner",
      "English",
      45,
    ],
    [
      s.name + " in Hindi",
      alias + " fundamentals Hindi course",
      "Beginner",
      "Hindi",
      60,
    ],
    [
      s.ladder[2] + " workshop",
      alias + " " + s.ladder[2] + " advanced tutorial",
      "Advanced",
      "English",
      90,
    ],
  ] as const;
  const entries: Resource[] = queries.map(
    ([title, q, level, language, duration], i) => ({
      id: s.id + "-course-" + i,
      skillId: s.id,
      type: "video search",
      title,
      creator: "YouTube · multiple educators",
      level,
      language,
      duration,
      url: youtubeSearch(q),
      verified: false,
    }),
  );
  const doc = sources[s.id];
  if (doc)
    entries.unshift({
      id: s.id + "-docs",
      skillId: s.id,
      type: "docs",
      title: doc[0],
      creator: new URL(doc[1]).hostname,
      level: "Beginner",
      language: "English",
      duration: 45,
      url: doc[1],
      verified: true,
    });
  const channels = [
    {
      topics: [
        "javascript",
        "typescript",
        "react",
        "html",
        "css",
        "python",
        "sql",
        "rust",
        "go",
      ],
      creator: "freeCodeCamp.org",
      handle: "freecodecamp",
    },
    {
      topics: [
        "statistics",
        "machine-learning",
        "probability",
        "scikit-learn",
        "model-evaluation",
        "linear-algebra",
      ],
      creator: "StatQuest with Josh Starmer",
      handle: "statquest",
    },
    {
      topics: [
        "deep-learning",
        "large-language-models",
        "transformers",
        "pytorch",
        "natural-language-processing",
      ],
      creator: "Andrej Karpathy",
      handle: "AndrejKarpathy",
    },
    {
      topics: [
        "docker",
        "kubernetes",
        "terraform",
        "cicd",
        "helm",
        "argo-cd",
        "infrastructure-as-code",
      ],
      creator: "TechWorld with Nana",
      handle: "TechWorldwithNana",
    },
  ];
  const channel = channels.find((c) => c.topics.includes(s.id));
  if (channel)
    entries.push({
      id: s.id + "-channel",
      skillId: s.id,
      type: "channel",
      title: channel.creator + " · educator channel",
      creator: channel.creator,
      level: "Intermediate",
      language: "English",
      duration: 45,
      url: "https://www.youtube.com/@" + channel.handle,
      verified: true,
    });
  return entries;
}
export const resources = rawSkills.flatMap(resourcesFor);
function question(
  q: string,
  choices: string[],
  i: number,
  seed: number,
  explanation: string,
): Question {
  const answer = (i * 3 + seed) % choices.length;
  const options = choices.slice(1);
  options.splice(answer, 0, choices[0]);
  return {
    question: q,
    options,
    answer,
    explanation,
    difficulty: Math.min(3, Math.floor(i / 2) + 1),
  };
}
function quizFor(s: Entry, i: number) {
  const custom = (coreQuestions as Record<string, string[][]>)[s.id];
  if (custom)
    return custom.map(([q, ...opts], j) =>
      question(q, opts, j, i, opts[0] + "."),
    );
  const alternatives = [17, 43, 79].map(
    (k) => rawSkills[(i + k) % rawSkills.length],
  );
  const probes: [string, (e: Entry) => string][] = [
    ["Which problem does " + s.name + " address?", (e) => e.why],
    ["Which exercise directly practices " + s.name + "?", (e) => e.task],
    [
      "Which concept is a starting point for " + s.name + "?",
      (e) => e.ladder[0],
    ],
    [
      "Which topic builds on the foundations of " + s.name + "?",
      (e) => e.ladder[1],
    ],
    [
      "Which advanced topic belongs in a " + s.name + " review?",
      (e) => e.ladder[2],
    ],
  ];
  return probes.map(([q, select], j) =>
    question(
      q,
      [select(s), ...alternatives.map(select)],
      j,
      i,
      select(s) + " — " + s.why,
    ),
  );
}
export const skills: Skill[] = rawSkills.map((s, i) => ({
  ...s,
  category: s.category as Domain,
  tasks: [
    s.task,
    "Extend your example to demonstrate " +
      s.ladder[2] +
      ". Record the inputs, expected behavior, and measured result.",
  ],
  resources: resources.filter((r) => r.skillId === s.id).map((r) => r.id),
  quiz: quizFor(s, i),
}));
export const skillById = Object.fromEntries(
  skills.map((s) => [s.id, s]),
) as Record<string, Skill>;
