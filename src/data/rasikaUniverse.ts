export type WorldId = 'origin' | 'galaxy' | 'projects' | 'signal';

export interface WorldMeta {
  id: WorldId;
  index: string;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export const WORLDS: WorldMeta[] = [
  {
    id: 'origin',
    index: '01',
    label: 'Origin',
    shortLabel: 'Origin',
    subtitle: 'Journey across four cities',
  },
  {
    id: 'galaxy',
    index: '02',
    label: 'Skill Galaxy',
    shortLabel: 'Skills',
    subtitle: 'Six spiral arms & certifications',
  },
  {
    id: 'projects',
    index: '03',
    label: 'Project System',
    shortLabel: 'Projects',
    subtitle: 'Shipped systems & live builds',
  },
  {
    id: 'signal',
    index: '04',
    label: 'Signal Station',
    shortLabel: 'Signal',
    subtitle: 'Open to roles & contact portal',
  },
];

export const RESUME_PROFILE = {
  name: 'Rasika Deodhar',
  role: 'AI Engineer · 4 Years Software Engineering Experience',
  headline: 'Building Generative AI applications end to end.',
  intro:
    'AI Engineer with 4 years of software engineering experience shipping RAG chatbots, AI agent workflows, and agent evaluation with LangChain, LangGraph, GPT-4o, Llama 3, and vector databases. Grounded in Python/FastAPI, Java/Spring Boot, React/Next.js, Docker, and AWS (Bedrock)/GCP.',
  email: 'rasikadeodhar95.12@gmail.com',
  phone: '+1-(612)-356-8720',
  linkedin: 'https://www.linkedin.com/in/rasika-deodhar',
  linkedinHandle: 'linkedin.com/in/rasika-deodhar',
  github: 'https://github.com/Rasika-Deodhar',
  githubHandle: 'github.com/Rasika-Deodhar',
  resumePdfUrl: '/assets/aistudio/Rasika_Deodhar_-_Resume_288fa1d9.pdf',
  workAuthorization: 'CPT, OPT & STEM OPT Authorized',
  beaconStatus: 'Open to New Roles — AI Engineer & Full-Stack Engineering',
};

export interface CityChapter {
  role: string;
  organization: string;
  period: string;
  bullets: string[];
  metrics: { label: string; value: string }[];
}

export interface OriginCity {
  id: string;
  order: number;
  name: string;
  region: string;
  period: string;
  lat: number;
  lon: number;
  /** Slight visual separation for nearby Minnesota cities on the globe */
  displayLat: number;
  displayLon: number;
  color: string;
  headline: string;
  summary: string;
  chapters: CityChapter[];
}

export const ORIGIN_CITIES: OriginCity[] = [
  {
    id: 'pune',
    order: 1,
    name: 'Pune',
    region: 'Maharashtra, India',
    period: 'Graduated July 2017',
    lat: 18.5204,
    lon: 73.8567,
    displayLat: 18.5204,
    displayLon: 73.8567,
    color: '#38BDF8',
    headline: 'Engineering Foundations in Information Technology',
    summary:
      'Earned a Bachelor of Engineering in Information Technology at The University of Pune with a 3.60 GPA, establishing the systems and software engineering base for enterprise work.',
    chapters: [
      {
        role: 'Bachelor of Engineering in Information Technology',
        organization: 'The University of Pune',
        period: 'Graduated July 2017',
        bullets: [
          'Completed core coursework in algorithms, databases, distributed software architecture, and web engineering.',
        ],
        metrics: [
          { label: 'Cumulative GPA', value: '3.60' },
          { label: 'Degree', value: 'B.E. IT' },
        ],
      },
    ],
  },
  {
    id: 'dublin',
    order: 2,
    name: 'Dublin',
    region: 'Ireland',
    period: 'September 2020 – July 2024',
    lat: 53.3498,
    lon: -6.2603,
    displayLat: 53.3498,
    displayLon: -6.2603,
    color: '#818CF8',
    headline: 'Four Years of Enterprise Full-Stack & Production GenAI',
    summary:
      'Progressed from Technology Analyst on Citi’s high-volume trading platforms to Applications Developer at MMC Innovation Lab, shipping company-wide RAG systems and internal AI APIs.',
    chapters: [
      {
        role: 'Applications Developer',
        organization: 'MMC Innovation Lab',
        period: 'October 2022 – July 2024',
        bullets: [
          'Developed and deployed Generative AI solutions including the company-wide LLM-powered RAG chatbot (LenAI) and document extraction workflows, cutting manual data entry time by 40%.',
          'Built and tested LLM PoC applications with OpenAI GPT models, Llama, and LangChain on Pinecone and Chroma vector databases, accelerating the internal R&D cycle by 3 weeks.',
          'Ran hands-on GenAI workshops and created reusable prompt templates, onboarding 100+ employees to the GenAI framework.',
          'Designed, developed, and published internal APIs and client libraries for Text-to-Speech and Speech-to-Text AI services on Google Apigee, supporting 10k+ monthly API calls.',
        ],
        metrics: [
          { label: 'Manual data entry cut', value: '-40%' },
          { label: 'Employees onboarded', value: '100+' },
          { label: 'R&D cycle accelerated', value: '3 wks' },
          { label: 'Monthly Apigee calls', value: '10k+' },
        ],
      },
      {
        role: 'Technology Analyst',
        organization: 'Citi',
        period: 'September 2020 – October 2022',
        bullets: [
          'Developed and maintained full-stack features for a global scaled application using Java 8, Spring Boot, Angular 9/10, and Oracle DB, improving overall system throughput by 20%.',
          'Performed UI migration from legacy systems to Angular, reducing page load times by 40% and improving user engagement.',
          'Supported BAU releases and on-call rotation for high-volume trading platform applications, maintaining 99.9% platform uptime.',
        ],
        metrics: [
          { label: 'System throughput', value: '+20%' },
          { label: 'Page load time cut', value: '-40%' },
          { label: 'Trading platform uptime', value: '99.9%' },
        ],
      },
    ],
  },
  {
    id: 'st-cloud',
    order: 3,
    name: 'St. Cloud',
    region: 'Minnesota, USA',
    period: 'Expected April 2027',
    lat: 45.5579,
    lon: -94.1632,
    displayLat: 47.6,
    displayLon: -96.5,
    color: '#FBBF24',
    headline: 'Master’s in Engineering Management (4.0 GPA)',
    summary:
      'Pursuing a Master’s in Engineering Management at St. Cloud State University with a 4.0 GPA, pairing technical product planning and SAP ERP operations with AI engineering.',
    chapters: [
      {
        role: 'Master’s in Engineering Management',
        organization: 'St. Cloud State University',
        period: 'Expected April 2027',
        bullets: [
          'Work Authorization: CPT, OPT and STEM OPT.',
          'Developed a Project Charter and Work Breakdown Structure (WBS) for a 6-month operational simulation in MS Project with labor/material resource baselines.',
          'Executed real-time business processes and inventory management in SAP ERP (ERPSim) and authored a 20-page supply chain analysis of Hormel Foods.',
        ],
        metrics: [
          { label: 'Graduate GPA', value: '4.0' },
          { label: 'Operational deep-dive', value: '20 pages' },
        ],
      },
    ],
  },
  {
    id: 'st-paul',
    order: 4,
    name: 'St. Paul',
    region: 'Minnesota, USA',
    period: 'June 2026 – Present',
    lat: 44.9537,
    lon: -93.09,
    displayLat: 43.2,
    displayLon: -91.4,
    color: '#34D399',
    headline: 'Agentic AI Workflows & Customer Success Automation at Qlik',
    summary:
      'Building agentic AI pipelines, automated evaluation gates, and an AI-guided Intelligent Front Door portal as an AI Program Management Intern at Qlik.',
    chapters: [
      {
        role: 'AI Program Management Intern',
        organization: 'Qlik',
        period: 'June 2026 – Present',
        bullets: [
          'Building agentic AI workflows and automation pipelines in n8n integrated with Salesforce for a post-sales support chatbot, shifting support toward self-service.',
          'Implementing an evaluation agent that reviews and quality-checks responses from a customer-support case agent as an automated quality gate.',
          'Developed the Intelligent Front Door customer success portal, a single AI-guided entry point unifying support, onboarding, and product resources.',
        ],
        metrics: [
          { label: 'Focus', value: 'Agentic AI' },
          { label: 'Integrations', value: 'n8n · Salesforce' },
        ],
      },
    ],
  },
];

export interface SkillItemDef {
  name: string;
  subSkills?: string[];
  /** Optional individual star hue variation within the category arm */
  tint?: string;
}

export interface SkillStar {
  id: string;
  name: string;
  subSkills?: string[];
  focusedSubSkill?: string;
  categoryId: string;
  categoryName: string;
  color: string;
  highlightNote: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  color: string;
  armIndex: number;
  summary: string;
  skills: SkillItemDef[];
}

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'ai-llm',
    name: 'AI / LLM',
    color: '#22D3EE',
    armIndex: 0,
    summary:
      'End-to-end Generative AI engineering: RAG chatbots, multi-step agentic workflows, automated evaluation gates, and vector search.',
    skills: [
      { name: 'Generative AI', tint: '#22D3EE' },
      { name: 'LLMs', subSkills: ['OpenAI GPT-4o', 'Llama 3'], tint: '#06B6D4' },
      { name: 'RAG', tint: '#67E8F9' },
      { name: 'LangChain', tint: '#38BDF8' },
      { name: 'LangGraph', tint: '#0EA5E9' },
      { name: 'AI Agents & Agentic Workflows', tint: '#2DD4BF' },
      { name: 'Agent Evaluation', tint: '#5EEAD4' },
      { name: 'Prompt Engineering', tint: '#22D3EE' },
      { name: 'Hugging Face Transformers', tint: '#7DD3FC' },
      { name: 'Vector Databases', subSkills: ['Pinecone', 'Chroma'], tint: '#38BDF8' },
      { name: 'Embeddings', tint: '#06B6D4' },
      { name: 'Semantic Search', tint: '#67E8F9' },
    ],
  },
  {
    id: 'languages',
    name: 'Languages & Frameworks',
    color: '#C084FC',
    armIndex: 1,
    summary:
      'Full-stack production delivery across Python/FastAPI microservices, Java/Spring Boot backends, and React, Next.js, and Angular frontends.',
    skills: [
      { name: 'Python', tint: '#A855F7' },
      { name: 'FastAPI', tint: '#C084FC' },
      { name: 'Java 8', tint: '#D946EF' },
      { name: 'Spring Boot', tint: '#E879F9' },
      { name: 'JavaScript', tint: '#FACC15' },
      { name: 'TypeScript', tint: '#818CF8' },
      { name: 'Node.js', tint: '#A78BFA' },
      { name: 'Express.js', tint: '#C084FC' },
      { name: 'React', tint: '#60A5FA' },
      { name: 'Next.js', tint: '#E2E8F0' },
      { name: 'Angular 9+', subSkills: ['RxJS', 'NgRx'], tint: '#F43F5E' },
      { name: 'HTML', tint: '#FB923C' },
      { name: 'CSS', tint: '#38BDF8' },
    ],
  },
  {
    id: 'cloud',
    name: 'Cloud & DevOps',
    color: '#FBBF24',
    armIndex: 2,
    summary:
      'Shipping containerized AI and full-stack applications across AWS Bedrock/Lambda/EC2/S3, GCP, and automated CI/CD pipelines.',
    skills: [
      { name: 'AWS', subSkills: ['Bedrock', 'Lambda', 'EC2', 'S3'], tint: '#F59E0B' },
      { name: 'GCP', tint: '#FBBF24' },
      { name: 'Docker', tint: '#38BDF8' },
      { name: 'Kubernetes (basics)', tint: '#60A5FA' },
      { name: 'GitHub Actions', tint: '#FDE047' },
      { name: 'Jenkins', tint: '#FB923C' },
      { name: 'Git', tint: '#F97316' },
      { name: 'Bitbucket', tint: '#3B82F6' },
      { name: 'CI/CD Pipelines', tint: '#FACC15' },
    ],
  },
  {
    id: 'apis',
    name: 'APIs & Automation',
    color: '#34D399',
    armIndex: 3,
    summary:
      'Designing internal AI APIs on Google Apigee, GraphQL/REST contracts, and agentic workflow automation with n8n, Make, and Salesforce.',
    skills: [
      { name: 'RESTful APIs', tint: '#10B981' },
      { name: 'GraphQL', tint: '#EC4899' },
      { name: 'Google Apigee', tint: '#34D399' },
      { name: 'Internal API & Client Libraries', tint: '#6EE7B7' },
      { name: 'Swagger / OpenAPI', tint: '#84CC16' },
      { name: 'Postman', tint: '#FB923C' },
      { name: 'n8n', tint: '#F43F5E' },
      { name: 'Make', tint: '#A855F7' },
      { name: 'Salesforce', tint: '#38BDF8' },
    ],
  },
  {
    id: 'databases',
    name: 'Databases',
    color: '#FB7185',
    armIndex: 4,
    summary:
      'Relational and document persistence across PostgreSQL, SQL, Oracle DB, and MongoDB for high-volume enterprise platforms.',
    skills: [
      { name: 'PostgreSQL', tint: '#60A5FA' },
      { name: 'SQL', tint: '#FB7185' },
      { name: 'MongoDB', tint: '#4ADE80' },
    ],
  },
  {
    id: 'tools',
    name: 'Tools & Practices',
    color: '#60A5FA',
    armIndex: 5,
    summary:
      'Experimentation notebooks, enterprise IDEs, and cross-functional Agile/Kanban delivery using JIRA and Azure DevOps.',
    skills: [
      { name: 'Jupyter', tint: '#FB923C' },
      { name: 'Anaconda', tint: '#4ADE80' },
      { name: 'VS Code', tint: '#38BDF8' },
      { name: 'IntelliJ', tint: '#F43F5E' },
      { name: 'Eclipse', tint: '#A855F7' },
      { name: 'JIRA', tint: '#3B82F6' },
      { name: 'Azure DevOps (ADO)', tint: '#0EA5E9' },
      { name: 'Slack', tint: '#E879F9' },
      { name: 'Agile / Kanban', tint: '#60A5FA' },
    ],
  },
];

export interface CertificationGem {
  id: string;
  name: string;
  issuer: string;
  validUntil: string;
  color: string;
  note: string;
}

export const CERTIFICATIONS: CertificationGem[] = [
  {
    id: 'aws-ai',
    name: 'AWS Certified AI Practitioner',
    issuer: 'Amazon Web Services',
    validUntil: 'September 2029',
    color: '#38BDF8',
    note: 'Validates applied knowledge of foundation models, Generative AI workflows, and AWS Bedrock services.',
  },
  {
    id: 'aws-cloud',
    name: 'AWS Certified Cloud Practitioner',
    issuer: 'Amazon Web Services',
    validUntil: 'November 2029',
    color: '#FBBF24',
    note: 'Covers core AWS cloud architecture, security, serverless compute, and deployment practices.',
  },
  {
    id: 'safe-agilist',
    name: 'Certified AI-Empowered SAFe Agilist',
    issuer: 'Scaled Agile, Inc.',
    validUntil: 'April 2027',
    color: '#34D399',
    note: 'Combines scaled Agile/Lean enterprise delivery with AI-empowered product and program workflows.',
  },
];

export interface ProjectPlanet {
  id: string;
  title: string;
  organization: string;
  period: string;
  location: string;
  /** Visual radius proportional to project scale */
  radius: number;
  orbitRadius: number;
  orbitSpeed: number;
  initialAngle: number;
  color: string;
  accentColor: string;
  hasRings?: boolean;
  isForming?: boolean;
  moons: string[];
  stack: string[];
  metrics: { label: string; value: string }[];
  story: string[];
  closingLine: string;
}

export const PROJECT_PLANETS: ProjectPlanet[] = [
  {
    id: 'qlik-agentic',
    title: 'Intelligent Front Door & Agentic Support',
    organization: 'Qlik',
    period: 'June 2026 – Present',
    location: 'St. Paul, MN',
    radius: 0.78,
    orbitRadius: 4.1,
    orbitSpeed: 0.24,
    initialAngle: 0.7,
    color: '#F97316',
    accentColor: '#38BDF8',
    isForming: true,
    moons: ['Evaluation Agent Gate'],
    stack: ['n8n', 'Salesforce', 'Agentic Workflows', 'Agent Evaluation', 'AI Portal'],
    metrics: [
      { label: 'Status', value: 'In Orbit (Active)' },
      { label: 'Workflow Stack', value: 'n8n · Salesforce' },
      { label: 'Quality Control', value: 'Evaluation Agent' },
    ],
    story: [
      'Currently taking shape at Qlik in St. Paul, this system rethinks post-sales customer support from the ground up as a guided self-service experience rather than a manual help desk queue.',
      'Behind the Intelligent Front Door portal—which unifies support, onboarding, and product resources—agentic workflows in n8n integrate directly with Salesforce while a dedicated evaluation agent reviews and quality-checks case agent responses before they reach customers.',
    ],
    closingLine:
      'Support stops feeling like a ticket queue the moment an AI front door solves the issue and checks its own work first.',
  },
  {
    id: 'mmc-lenai',
    title: 'LenAI RAG Platform & Enterprise GenAI Suite',
    organization: 'MMC Innovation Lab',
    period: 'October 2022 – July 2024',
    location: 'Dublin, Ireland',
    radius: 1.12,
    orbitRadius: 7.2,
    orbitSpeed: 0.16,
    initialAngle: 2.5,
    color: '#38BDF8',
    accentColor: '#818CF8',
    hasRings: true,
    moons: ['Document Extraction', 'PoC Rapid R&D', 'Apigee TTS/STT APIs'],
    stack: ['OpenAI GPT', 'Llama', 'LangChain', 'Pinecone', 'Chroma', 'Google Apigee'],
    metrics: [
      { label: 'Manual data entry cut', value: '-40%' },
      { label: 'R&D cycle accelerated', value: '3 weeks' },
      { label: 'Employees onboarded', value: '100+' },
      { label: 'Monthly Apigee API calls', value: '10k+' },
    ],
    story: [
      'At MMC Innovation Lab in Dublin, I built and deployed production Generative AI capabilities from scratch—anchored by LenAI, a company-wide RAG chatbot, and automated document extraction pipelines that reduced manual data entry time by 40%.',
      'To turn early models into reusable infrastructure, I shipped OpenAI GPT, Llama, and LangChain PoCs on Pinecone and Chroma—accelerating the internal R&D cycle by 3 weeks—published internal Text-to-Speech and Speech-to-Text APIs on Google Apigee serving 10k+ monthly calls, and led hands-on workshops that onboarded 100+ colleagues.',
    ],
    closingLine:
      'A proof of concept becomes real engineering culture the day a hundred colleagues start building with it.',
  },
  {
    id: 'citi-trading',
    title: 'Global Trading Platform & Angular Migration',
    organization: 'Citi',
    period: 'September 2020 – October 2022',
    location: 'Dublin, Ireland',
    radius: 0.92,
    orbitRadius: 10.4,
    orbitSpeed: 0.11,
    initialAngle: 4.3,
    color: '#60A5FA',
    accentColor: '#E2E8F0',
    moons: ['Java 8 & Spring Boot Core', 'Angular 9/10 Migration'],
    stack: ['Java 8', 'Spring Boot', 'Angular 9/10', 'Oracle DB', 'Production On-Call'],
    metrics: [
      { label: 'System throughput gain', value: '+20%' },
      { label: 'Page load time cut', value: '-40%' },
      { label: 'Platform uptime held', value: '99.9%' },
    ],
    story: [
      'Before focusing on Generative AI, I spent two years engineering full-stack features for Citi’s global high-volume trading applications using Java 8, Spring Boot, Angular 9/10, and Oracle DB, raising overall system throughput by 20%.',
      'I led a legacy UI migration to Angular that cut page load times by 40%, while supporting production releases and on-call rotations that sustained 99.9% platform uptime.',
    ],
    closingLine:
      'On a global trading platform, cutting load times by 40% while holding 99.9% uptime is how speed becomes trust.',
  },
  {
    id: 'scsu-operations',
    title: 'ERP & Global Supply Chain Operations',
    organization: 'St. Cloud State University',
    period: 'Academic Project · MEM 4.0 GPA',
    location: 'St. Cloud, MN',
    radius: 0.6,
    orbitRadius: 13.2,
    orbitSpeed: 0.08,
    initialAngle: 5.5,
    color: '#FBBF24',
    accentColor: '#FDE68A',
    moons: ['ERPSim Hormel Deep-Dive'],
    stack: ['MS Project', 'SAP ERP (ERPSim)', 'WBS', 'Resource Baselines'],
    metrics: [
      { label: 'Simulation Horizon', value: '6 months' },
      { label: 'Supply Chain Report', value: '20 pages' },
      { label: 'Graduate GPA', value: '4.0' },
    ],
    story: [
      'As part of my Master’s in Engineering Management at St. Cloud State University, I built a complete Project Charter and Work Breakdown Structure in MS Project for a 6-month operational simulation, tracking task dependencies, labor and material allocation, and cost baselines.',
      'I also executed live inventory and business workflows in SAP ERP (ERPSim) and authored a 20-page operational deep-dive into Hormel Foods’ global supply chain covering demand forecasting, procurement, and distribution efficiency.',
    ],
    closingLine:
      'Software scales faster when the engineer building it also understands the schedules, budgets, and supply chains around it.',
  },
];

export interface SignalNode {
  id: string;
  label: string;
  value: string;
  detail: string;
  href: string;
  color: string;
  actionType: 'copy-email' | 'external' | 'copy-phone' | 'pdf';
}

export const SIGNAL_NODES: SignalNode[] = [
  {
    id: 'email',
    label: 'Email',
    value: 'rasikadeodhar95.12@gmail.com',
    detail: 'Direct inbox for AI engineering, full-stack, and program roles',
    href: 'mailto:rasikadeodhar95.12@gmail.com',
    color: '#38BDF8',
    actionType: 'copy-email',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'linkedin.com/in/rasika-deodhar',
    detail: 'Full professional timeline, credentials, and network',
    href: 'https://www.linkedin.com/in/rasika-deodhar',
    color: '#818CF8',
    actionType: 'external',
  },
  {
    id: 'github',
    label: 'GitHub',
    value: 'github.com/Rasika-Deodhar',
    detail: 'Repositories, GenAI experiments, and engineering code',
    href: 'https://github.com/Rasika-Deodhar',
    color: '#34D399',
    actionType: 'external',
  },
  {
    id: 'phone',
    label: 'Phone',
    value: '+1-(612)-356-8720',
    detail: 'Direct US mobile line (St. Paul / St. Cloud, MN)',
    href: 'tel:+16123568720',
    color: '#FBBF24',
    actionType: 'copy-phone',
  },
  {
    id: 'resume',
    label: 'Resume PDF',
    value: 'Rasika Deodhar — Resume',
    detail: 'Open or download the original 2-page PDF resume',
    href: '/assets/aistudio/Rasika_Deodhar_-_Resume_288fa1d9.pdf',
    color: '#FB7185',
    actionType: 'pdf',
  },
];
