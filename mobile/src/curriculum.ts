export type Topic = {
  id: string;
  title: string;
  module: number;
  difficulty: Difficulty;
  objectives: string[]; // may contain {lang}
};

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export const LANGUAGES: string[] = ['C++', 'Java', 'Python', 'TypeScript', 'Go', 'C#', 'Kotlin', 'Rust'];

export const MODULES: string[] = [
  'OOP Fundamentals',
  'Object Relationships and UML',
  'SOLID and Design Principles',
  'Creational Design Patterns',
  'Structural Design Patterns',
  'Behavioral Design Patterns',
  'Advanced LLD',
  'Machine Coding Practice',
  'Interview Preparation',
];

const TOPIC_TITLES: string[][] = [
  ['Classes and objects', 'Encapsulation', 'Abstraction', 'Inheritance', 'Polymorphism', 'Runtime polymorphism', 'Virtual functions', 'Abstract classes', 'Interfaces', 'Composition versus inheritance', 'Object lifecycle'],
  ['Association', 'Aggregation', 'Composition', 'Dependency', 'Class diagrams', 'Sequence diagrams', 'Multiplicity', 'Class responsibilities'],
  ['SRP', 'OCP', 'LSP', 'ISP', 'DIP', 'Dependency injection', 'Loose coupling', 'High cohesion', 'DRY', 'KISS', 'YAGNI'],
  ['Singleton', 'Factory Method', 'Abstract Factory', 'Builder', 'Prototype'],
  ['Adapter', 'Bridge', 'Composite', 'Decorator', 'Facade', 'Flyweight', 'Proxy'],
  ['Strategy', 'Observer', 'State', 'Command', 'Chain of Responsibility', 'Iterator', 'Mediator', 'Memento', 'Template Method', 'Visitor'],
  ['Concurrency', 'Thread safety', 'Mutex and locks', 'Race conditions', 'Deadlocks', 'Immutability', 'Exception safety', 'API design', 'Extensibility', 'Testability'],
  ['Parking Lot', 'Elevator System', 'Splitwise', 'ATM', 'Vending Machine', 'Chess', 'Tic-Tac-Toe', 'Library Management System', 'Movie Ticket Booking', 'Logging Framework', 'Snake and Ladder', 'Food Delivery System', 'Car Rental System', 'Notification System', 'Rate Limiter'],
  ['Requirement gathering', 'Entity identification', 'Class responsibility design', 'Design pattern selection', 'UML diagrams', 'Interface design', 'Edge cases', 'Design trade-offs', 'Extensibility in interviews', 'Machine coding interview preparation'],
];

function templatesFor(module: number, title: string): string[] {
  const patternModules = [3, 4, 5];
  if (patternModules.indexOf(module) >= 0) {
    return [
      'Understand why ' + title + ' exists.',
      'Study its class structure.',
      'Understand how it avoids conditional-heavy implementations.',
      'Study a practical {lang} implementation.',
    ];
  }
  if (module === 7) {
    return [
      'Identify the requirements and core entities of ' + title + '.',
      'Sketch classes, responsibilities and relationships.',
      'Study a full {lang} implementation of the main flow.',
      'List edge cases and ways to extend the design.',
    ];
  }
  return [
    'Understand what ' + title + ' means and why it matters in LLD.',
    'See how it appears in real {lang} code.',
    'Connect it to design problems asked in SDE-2 interviews.',
  ];
}

const EASY_TITLES = ['Classes and objects', 'Encapsulation', 'Abstraction', 'Association', 'DRY', 'KISS', 'YAGNI', 'SRP', 'Singleton', 'Adapter', 'Facade', 'Strategy', 'Observer', 'Aggregation', 'Composition', 'Dependency', 'Tic-Tac-Toe'];
const HARD_TITLES = ['Bridge', 'Flyweight', 'Visitor', 'Mediator', 'Memento', 'Concurrency', 'Deadlocks', 'Race conditions', 'Elevator System', 'Splitwise', 'Chess', 'Movie Ticket Booking', 'Food Delivery System', 'Car Rental System', 'Rate Limiter'];

function difficultyOf(module: number, title: string): Difficulty {
  if (EASY_TITLES.indexOf(title) >= 0) return 'Easy';
  if (HARD_TITLES.indexOf(title) >= 0) return 'Hard';
  return 'Medium';
}

export const TOPICS: Topic[] = [];

for (let m = 0; m < TOPIC_TITLES.length; m++) {
  for (let i = 0; i < TOPIC_TITLES[m].length; i++) {
    const title = TOPIC_TITLES[m][i];
    TOPICS.push({
      id: 'm' + (m + 1) + '-' + (i + 1),
      title: title,
      module: m,
      difficulty: difficultyOf(m, title),
      objectives: templatesFor(m, title),
    });
  }
}

export function topicById(id: string): Topic | undefined {
  for (const topic of TOPICS) {
    if (topic.id === id) return topic;
  }
  return undefined;
}

export type Resource = { title: string; url: string };

// Shown for every topic. Nothing in the app depends on these being reachable.
export const GENERAL_RESOURCES: Resource[] = [
  { title: 'awesome-low-level-design', url: 'https://github.com/ashishps1/awesome-low-level-design' },
  { title: 'kumaransg/LLD', url: 'https://github.com/kumaransg/LLD' },
  { title: 'LLD-Preparations', url: 'https://github.com/CodeForContribute/LLD-Preparations' },
  { title: 'Low-Level-Design (nitin-kumar-sde)', url: 'https://github.com/nitin-kumar-sde/Low-Level-Design' },
];

export function objectivesOf(topic: Topic, language: string): string[] {
  return topic.objectives.map(o => o.split('{lang}').join(language));
}

// Search links work for any topic and any language, so the app stays language agnostic.
export function topicLinks(topic: Topic, language: string): Resource[] {
  const query = encodeURIComponent(topic.title + ' low level design ' + language);
  const repoQuery = encodeURIComponent(topic.title + ' ' + language);
  return [
    { title: 'Video walkthroughs (YouTube)', url: 'https://www.youtube.com/results?search_query=' + query },
    { title: 'Code examples (GitHub)', url: 'https://github.com/search?type=repositories&q=' + repoQuery },
    { title: 'Articles (web search)', url: 'https://www.google.com/search?q=' + query },
  ];
}
