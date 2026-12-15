/**
 * The questions each line of the site answers (Work search; read by tools/build-ask.ts into the index).
 *
 * A small embedding model is far better at "are these two the same question?" than at "does this line answer that
 * question?". So every line that answers something is filed under the questions it answers, and a visitor's
 * question is measured against those as well as against the lines themselves. The questions are an index and are
 * never shown: answers quote the lines themselves, word for word, as content/ has them.
 *
 * Each entry names its line by its opening words (a whole unit of the corpus, or one sentence inside a unit). The
 * index build fails when an opening no longer matches exactly one line: the words changed, so the entry is read
 * again by a person. Written by the site's builder, not by Jack; nothing here states a fact.
 * (The things a skills or a stack line names are filed by the build itself, "Do you know X?": lines.ts.)
 */
// File a broad question under each relevant passage, in reading order.
const banks = 'Which banks have you worked with?';
const stack = 'What is your tech stack?';
const certifications = 'What certifications do you have?';
const university = 'How did you do at university?';
const honors = ['What academic honors did you receive?', 'What academic honours did you receive?'];

export const QUESTIONS: [opens: string, questions: string[]][] = [
  [
    'What did we decide last time, and why?',
    ['What is Northstar?', 'How do you remember decisions?', 'What does Northstar do?', 'Northstar'],
  ],
  ['Three of eight steps were complete.', ['What are the three stars?', 'How far along is Northstar?']],
  [
    'If an earthquake strikes near a TSMC chip plant',
    ['What is Stock Insight?', 'How does Stock Insight work?', 'Stock Insight'],
  ],
  ['Short ticks mark checks of USGS', ['How often does Stock Insight check its sources?']],
  ['Does a prompting tip help?', ['What is briefbench?', 'What are you building for prompts?', 'briefbench']],
  ['Of 59 tips, 12 had results on these tasks.', ['Do prompting tips help?', 'How many tips worked?']],
  [
    'A prototype that turns help desk decisions',
    ['What does Logic Foundry do?', 'What is Logic Foundry?', 'Logic Foundry'],
  ],
  ['Fifty synthetic records yielded', ['How did Logic Foundry perform?']],
  // ---------------------------------------------------------------- the Résumé
  [
    'CGI Impact Award 2026: Led development of an LLM-powered Email Agent',
    ['What was the 2026 Impact Award for?', 'Tell me about the email agent', 'Have you built an email agent?'],
  ],
  [
    'Architected a scalable agent evaluation pipeline',
    [
      'How do you evaluate agents?',
      'How do you test AI agents?',
      'Do you use LLM-as-a-judge?',
      'How do you know an agent works?',
    ],
  ],
  [
    'Drive technical direction across 13+ AI initiatives for TD Bank',
    ['What do you do for TD Bank?', 'Do you lead a team?', 'How big is your team?', banks],
  ],
  ['CGI Impact Award 2024: Architected and shipped', ['What was the 2024 Impact Award for?']],
  ['Automated AxiomSL regulatory rule updates at RBC', ['Have you worked with RBC?', banks]],
  [
    'Lead AI/ML Architect and Tech Lead at CGI’s AI Center of Excellence with 5+ years',
    ['Summarize your career', 'What is your professional summary?', 'What are your strengths?'],
  ],
  ['Python, Java, Go, SQL', ['What programming languages do you know?', 'Which languages do you code in?', stack]],
  [
    'PyTorch, LangGraph, Retrieval-Augmented Generation (RAG), AI agents',
    ['What AI frameworks do you use?', 'Do you use the Model Context Protocol?', stack],
  ],
  ['Apache Spark, Kafka, Airflow', ['What data tools do you use?', 'Do you know Spark?', 'Do you use Airflow?', stack]],
  [
    'Azure, GCP, AWS, Docker, Kubernetes',
    ['Which cloud platforms have you used?', 'What infrastructure tools do you use?', stack],
  ],
  [
    'Bachelor of Science in Computer Science, Specialized Honours',
    ['What degree do you have?', 'What did you study?', 'What is your education?'],
  ],
  ['York University', ['Where did you study?', 'Which university did you attend?', 'Where did you go to school?']],
  ['GPA: ', ['What were your grades like?', 'What was your GPA?', 'What is your GPA?', 'GPA', university]],
  ['First in Class', [university, ...honors]],
  ['Dean’s List (all semesters)', [university, ...honors, 'Did you make the Dean’s List?']],
  ['Microsoft Certified: Azure Solutions Architect Expert', ['Are you Azure certified?', certifications]],
  ['Google Cloud Professional Cloud Developer', ['Are you Google Cloud certified?', certifications]],
];
