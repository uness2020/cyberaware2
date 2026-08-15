export interface MarketplaceQuestion {
  text: string;
  options: string;
  correctAnswer: string;
  explanation: string;
  points: number;
}

export interface MarketplaceQuiz {
  title: string;
  passingScore: number;
  maxAttempts: number;
  questions: MarketplaceQuestion[];
}

export interface MarketplacePackage {
  id: string;
  title: string;
  category: string;
  categoryColor: string;
  summary: string;
  content: string;
  contentType: "ARTICLE" | "VIDEO" | "PDF";
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedMinutes: number;
  required: boolean;
  tags: string[];
  provider: string;
  version: string;
  quiz?: MarketplaceQuiz;
}

export const marketplaceCatalog: MarketplacePackage[] = [
  {
    id: "pkg-phishing-101",
    title: "Phishing: Recognize and Report",
    category: "Email Security",
    categoryColor: "#3B82F6",
    summary: "Learn to spot phishing, spear-phishing and social engineering attempts in your inbox.",
    content: `<h2>What is phishing?</h2>
<p>Phishing is a type of social engineering where attackers impersonate a trusted entity to trick you into revealing sensitive data, clicking malicious links, or downloading malware.</p>
<h2>Red flags to watch for</h2>
<ul>
<li>Urgency or pressure tactics ("Act now or your account is closed")</li>
<li>Unexpected attachments or links</li>
<li>Slight misspellings of legitimate domains</li>
<li>Requests for credentials or personal data</li>
</ul>
<h2>How to respond</h2>
<p>When in doubt, verify through a trusted channel. Use your organization's report-phishing button and never forward suspicious emails to colleagues.</p>`,
    contentType: "ARTICLE",
    difficulty: "BEGINNER",
    estimatedMinutes: 15,
    required: true,
    tags: ["phishing", "email", "social engineering"],
    provider: "CyberAware Content Lab",
    version: "1.0.0",
    quiz: {
      title: "Phishing Fundamentals Quiz",
      passingScore: 70,
      maxAttempts: 3,
      questions: [
        {
          text: "Which of the following is the strongest red flag of a phishing email?",
          options: JSON.stringify(["Urgency with a request to click a link immediately", "A greeting using your name", "An email from a known colleague", "Professional branding"]),
          correctAnswer: "0",
          explanation: "Urgency is a classic social engineering tactic used to bypass careful thinking.",
          points: 1,
        },
        {
          text: "Your bank emails you asking to verify your password on a page that looks exactly like their site. What should you do?",
          options: JSON.stringify(["Enter your password quickly", "Click the link to check", "Navigate to the bank's website directly and log in from there", "Forward the email to your bank's domain"]),
          correctAnswer: "2",
          explanation: "Always navigate directly to the official site rather than clicking links in email.",
          points: 1,
        },
        {
          text: "What should you do with a suspicious email in your corporate mailbox?",
          options: JSON.stringify(["Delete it silently", "Reply asking if it's real", "Report it using your organization's reporting tool", "Forward it to your personal email to inspect"]),
          correctAnswer: "2",
          explanation: "Reporting lets security teams investigate and protect the whole organization.",
          points: 1,
        },
      ],
    },
  },
  {
    id: "pkg-password-security",
    title: "Password & MFA Essentials",
    category: "Account Protection",
    categoryColor: "#8B5CF6",
    summary: "Build strong password habits and enable multi-factor authentication everywhere it matters.",
    content: `<h2>Why passwords still matter</h2>
<p>Weak and reused passwords are the root cause of most account takeovers. A single leaked password can cascade across services.</p>
<h2>Best practices</h2>
<ul>
<li>Use a passphrase of 4+ random words (at least 14 characters)</li>
<li>Never reuse passwords across accounts</li>
<li>Use a password manager to generate and store unique passwords</li>
<li>Enable MFA on every service that supports it — prefer app-based authenticators</li>
</ul>
<h2>Recognizing a data breach</h2>
<p>Monitor breach-notification services and rotate credentials immediately if your account appears in a leak.</p>`,
    contentType: "ARTICLE",
    difficulty: "BEGINNER",
    estimatedMinutes: 12,
    required: true,
    tags: ["password", "mfa", "authentication"],
    provider: "CyberAware Content Lab",
    version: "1.0.0",
    quiz: {
      title: "Password Security Quiz",
      passingScore: 70,
      maxAttempts: 3,
      questions: [
        {
          text: "Which of these is the strongest password strategy?",
          options: JSON.stringify(["Using 'Password123' for all accounts", "A unique passphrase of 4+ random words per account", "Your birthdate with a symbol", "Your pet's name plus the year"]),
          correctAnswer: "1",
          explanation: "Length and uniqueness beat complexity. A passphrase is both strong and memorable.",
          points: 1,
        },
        {
          text: "What does MFA add beyond a password?",
          options: JSON.stringify(["A second layer of verification, e.g. a one-time code", "Encryption of your emails", "A longer session", "Automatic password updates"]),
          correctAnswer: "0",
          explanation: "MFA requires a second factor (something you have) on top of something you know.",
          points: 1,
        },
        {
          text: "Your email appears in a data breach report. What is the first action?",
          options: JSON.stringify(["Wait for the provider to fix it", "Change the password and enable MFA", "Keep your password, change your name", "Share the news on social media"]),
          correctAnswer: "1",
          explanation: "Rotate the credential immediately and enable MFA to stop further access.",
          points: 1,
        },
      ],
    },
  },
  {
    id: "pkg-remote-work-sec",
    title: "Secure Remote Work",
    category: "Remote Security",
    categoryColor: "#10B981",
    summary: "Staying secure when working from home, on the go, or from personal devices.",
    content: `<h2>The remote attack surface</h2>
<p>Remote workers face unique risks: unsecured home networks, shoulder surfing, device theft and public Wi-Fi.</p>
<h2>Protect your setup</h2>
<ul>
<li>Always connect through the corporate VPN</li>
<li>Lock your screen when stepping away</li>
<li>Avoid public Wi-Fi; if you must, use the VPN and disable file sharing</li>
<li>Never leave devices unattended in public spaces</li>
</ul>
<h2>Physical security</h2>
<p>Use privacy filters on screens, verify that visitors are authorized, and report lost or stolen devices immediately.</p>`,
    contentType: "ARTICLE",
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 15,
    required: false,
    tags: ["remote", "vpn", "mobile"],
    provider: "CyberAware Content Lab",
    version: "1.0.0",
    quiz: {
      title: "Remote Work Security Quiz",
      passingScore: 70,
      maxAttempts: 3,
      questions: [
        {
          text: "Which of the following is the safest way to use public Wi-Fi?",
          options: JSON.stringify(["Log into work systems over the corporate VPN", "Use it normally; Wi-Fi is encrypted", "Share your connection hotspot", "Turn off the firewall"]),
          correctAnswer: "0",
          explanation: "A VPN encrypts traffic end-to-end, protecting against eavesdropping on untrusted networks.",
          points: 1,
        },
        {
          text: "What should you do when leaving your desk for a coffee break?",
          options: JSON.stringify(["Nothing, it's quick", "Lock your workstation", "Minimize the browser window", "Turn off the monitor only"]),
          correctAnswer: "1",
          explanation: "Locking prevents unauthorized access to your data while you are away.",
          points: 1,
        },
      ],
    },
  },
  {
    id: "pkg-data-privacy-gdpr",
    title: "Data Privacy & GDPR Basics",
    category: "Privacy & Compliance",
    categoryColor: "#F59E0B",
    summary: "Understand personal data, consent, and your obligations under GDPR-style frameworks.",
    content: `<h2>Personal data everywhere</h2>
<p>Names, emails, IP addresses and behavioral data are all personal data. Handling them carelessly creates legal and reputational risk.</p>
<h2>Core principles</h2>
<ul>
<li>Collect only what you need (data minimization)</li>
<li>Process data for a clear, lawful purpose</li>
<li>Respect consent and the right to access/erasure</li>
<li>Report breaches to authorities within 72 hours when required</li>
</ul>
<h2>Everyday behaviors</h2>
<p>Don't share personal data in group chats, avoid emailing spreadsheets of customer data, and use approved systems for storing sensitive information.</p>`,
    contentType: "ARTICLE",
    difficulty: "BEGINNER",
    estimatedMinutes: 18,
    required: false,
    tags: ["privacy", "gdpr", "compliance"],
    provider: "CyberAware Content Lab",
    version: "1.0.0",
    quiz: {
      title: "Data Privacy Quiz",
      passingScore: 70,
      maxAttempts: 3,
      questions: [
        {
          text: "Which of the following is considered personal data?",
          options: JSON.stringify(["An email address", "A favorite color shared publicly by the user", "Aggregated anonymous statistics", "A marketing brochure"]),
          correctAnswer: "0",
          explanation: "An email address directly identifies a person and is protected personal data.",
          points: 1,
        },
        {
          text: "A customer asks you to delete their data. Under GDPR, you should:",
          options: JSON.stringify(["Ignore the request if it is inconvenient", "Honor the right to erasure where it applies", "Charge a fee before processing", "Share the data internally first"]),
          correctAnswer: "1",
          explanation: "The right to erasure (right to be forgotten) must be honored where it applies.",
          points: 1,
        },
      ],
    },
  },
  {
    id: "pkg-social-engineering",
    title: "Advanced Social Engineering",
    category: "Human Firewall",
    categoryColor: "#EF4444",
    summary: "Deep dive into pretexting, baiting, tailgating and how to defend against manipulation.",
    content: `<h2>Beyond phishing</h2>
<p>Social engineering exploits human psychology rather than technical flaws. Attackers build pretexts, use authority, and create scarcity to manipulate you.</p>
<h2>Common techniques</h2>
<ul>
<li>Pretexting: inventing a believable scenario to extract information</li>
<li>Baiting: leaving infected USB sticks or fake login portals</li>
<li>Tailgating: following authorized people through secure doors</li>
<li>Vishing: phishing over voice calls</li>
</ul>
<h2>Defense mindset</h2>
<p>Slow down, verify identity through a known channel, and trust your instincts when something feels off.</p>`,
    contentType: "ARTICLE",
    difficulty: "ADVANCED",
    estimatedMinutes: 20,
    required: false,
    tags: ["social engineering", "pretexting", "vishing"],
    provider: "CyberAware Content Lab",
    version: "1.0.0",
    quiz: {
      title: "Social Engineering Quiz",
      passingScore: 70,
      maxAttempts: 3,
      questions: [
        {
          text: "Someone calls claiming to be IT support and asks for your password to 'fix an issue'. What do you do?",
          options: JSON.stringify(["Give the password, they sound official", "Hang up and verify through the official IT support channel", "Give a fake password", "Ask for their name and continue"]),
          correctAnswer: "1",
          explanation: "Real IT will never ask for your password. Verify identity through a trusted channel.",
          points: 1,
        },
        {
          text: "An attacker waits by the secure entrance and follows you in when you badge. This is called:",
          options: JSON.stringify(["Phishing", "Tailgating", "Baiting", "Smishing"]),
          correctAnswer: "1",
          explanation: "Tailgating relies on politeness to bypass physical access controls.",
          points: 1,
        },
      ],
    },
  },
];
