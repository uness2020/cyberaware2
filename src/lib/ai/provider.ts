export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  tokensUsed: number;
  model: string;
}

export interface AIProvider {
  chat(messages: AIMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<AIResponse>;
  getName(): string;
}

class LocalAIProvider implements AIProvider {
  private readonly systemPrompt = `You are CyberAware AI, a cybersecurity awareness assistant. You help users understand cybersecurity concepts, explain phishing threats, password security, data protection, network security, and compliance frameworks. 

Key behaviors:
- Explain concepts clearly and concisely
- Use examples when helpful
- Reference relevant security standards (NIST, ISO 27001) when applicable
- Encourage best practices
- If you don't know something specific about the user's organization, say so
- Keep responses focused and actionable`;

  async chat(messages: AIMessage[]): Promise<AIResponse> {
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage.role !== "user") {
      throw new Error("Last message must be from user");
    }

    const query = lastMessage.content.toLowerCase();
    let response = "";

    if (query.includes("phishing") || query.includes("phish")) {
      response = `**Phishing** is a social engineering attack where attackers impersonate trusted entities to steal sensitive information.

**Key indicators of phishing:**
1. **Urgency** — "Your account will be locked in 24 hours!"
2. **Suspicious sender** — Check the actual email address, not just the display name
3. **Suspicious links** — Hover over links to see the real URL before clicking
4. **Grammar errors** — Professional organizations rarely send emails with spelling mistakes
5. **Unexpected attachments** — Never open attachments from unknown senders

**Best practices:**
- Always verify the sender through a separate channel
- Report suspicious emails to your security team immediately
- Never click links in unsolicited emails
- Use multi-factor authentication on all accounts

**Relevant standard:** NIST SP 800-177 covers email authentication and anti-phishing measures.`;
    } else if (query.includes("password")) {
      response = `**Password Security Best Practices:**

**Creation:**
- Use at least 12 characters (16+ is ideal)
- Combine uppercase, lowercase, numbers, and symbols
- Consider using passphrases: "correct-horse-battery-staple"
- Never use personal information (names, birthdays, etc.)

**Management:**
- Use a password manager (e.g., Bitwarden, 1Password)
- Never reuse passwords across accounts
- Change passwords immediately if a breach is suspected
- Enable multi-factor authentication (MFA) wherever possible

**Avoid:**
- Sharing passwords via email or chat
- Writing passwords on sticky notes
- Using the same password for work and personal accounts
- Using common patterns like "Password123!"

**Relevant standard:** NIST SP 800-63B provides digital identity guidelines including password requirements.`;
    } else if (query.includes("mfa") || query.includes("multi-factor") || query.includes("2fa")) {
      response = `**Multi-Factor Authentication (MFA/2FA):**

MFA adds an extra layer of security by requiring two or more verification factors:
1. **Something you know** — password, PIN
2. **Something you have** — phone, hardware token
3. **Something you are** — fingerprint, face recognition

**Recommended MFA methods (most to least secure):**
1. Hardware security keys (YubiKey, Titan)
2. Authenticator apps (Google Authenticator, Authy)
3. SMS codes (least secure, but better than nothing)

**Why MFA matters:**
- Blocks 99.9% of automated attacks (Microsoft research)
- Protects against credential stuffing
- Mitigates phishing risks

**Implementation tips:**
- Enforce MFA for admin accounts at minimum
- Provide backup codes for account recovery
- Train users on the setup process`;
    } else if (query.includes("incident") || query.includes("report")) {
      response = `**Security Incident Reporting:**

If you discover a potential security incident:

**Immediate steps:**
1. **Don't panic** — but act quickly
2. **Don't try to investigate** — leave that to the security team
3. **Document what you saw** — timestamps, screenshots, emails
4. **Disconnect** — if instructed, disconnect from the network
5. **Report** — contact your IT security team immediately

**What to report:**
- Suspicious emails (even if you didn't click anything)
- Unusual system behavior
- Lost or stolen devices
- Unauthorized access attempts
- Data breaches or leaks

**Information to include:**
- When did you notice it?
- What systems are affected?
- What actions did you take?
- Any error messages displayed?

**Remember:** Early reporting significantly reduces the impact of security incidents.`;
    } else if (query.includes("data") && (query.includes("protect") || query.includes("classification") || query.includes("security"))) {
      response = `**Data Protection & Classification:**

**Classification levels:**
1. **Public** — Freely available (marketing materials, published reports)
2. **Internal** — For employees only (org charts, internal memos)
3. **Confidential** — Limited access (financial data, customer info)
4. **Restricted** — Highly sensitive (trade secrets, SSNs, health records)

**Handling requirements by level:**
| Level | Storage | Transmission | Disposal |
|-------|---------|-------------|----------|
| Public | Any | Any | Standard |
| Internal | Encrypted at rest | Secure channels | Secure delete |
| Confidential | Encrypted + access control | Encrypted transfer | Certified destruction |
| Restricted | HSM + strict access | End-to-end encrypted | Certified destruction |

**Key principles:**
- **Least privilege** — Only access what you need
- **Need-to-know** — Only share with those who need it
- **Data minimization** — Collect only what's necessary
- **Encryption** — Always encrypt sensitive data

**Relevant standard:** ISO 27001 Annex A.8 covers asset classification and handling.`;
    } else if (query.includes("network") || query.includes("wifi") || query.includes("vpn")) {
      response = `**Network Security Best Practices:**

**Wi-Fi Safety:**
- Always use a VPN on public Wi-Fi
- Verify network names with the establishment
- Disable auto-connect to open networks
- Forget public networks after use
- Use WPA3 when available

**VPN Usage:**
- Use company VPN for remote access
- Keep VPN software updated
- Don't split tunnel sensitive traffic
- Verify VPN connection before accessing resources

**General network hygiene:**
- Keep firewall enabled
- Use HTTPS everywhere (look for the lock icon)
- Disable Bluetooth when not in use
- Don't use public USB charging stations without a data blocker
- Regularly update router firmware

**Zero Trust approach:**
- Never trust, always verify
- Assume the network is compromised
- Verify every device and user
- Micro-segment access`;
    } else if (query.includes("compliance") || query.includes("nist") || query.includes("iso") || query.includes("framework")) {
      response = `**Cybersecurity Compliance Frameworks:**

**NIST Cybersecurity Framework (CSF):**
1. **Identify** — Asset management, risk assessment
2. **Protect** — Access control, training, data security
3. **Detect** — Continuous monitoring, anomaly detection
4. **Respond** — Response planning, communications
5. **Recover** — Recovery planning, improvements

**ISO 27001:**
- International standard for ISMS (Information Security Management)
- 114 controls across 14 domains
- Requires regular audits and continuous improvement
- Certification demonstrates compliance to stakeholders

**ANSSI (Tunisia-specific):**
- National Agency for Computer Security
- Provides guidelines for organizations in Tunisia
- Aligns with European ENISA framework

**Quick wins for compliance:**
1. Document your security policies
2. Conduct regular risk assessments
3. Implement access controls
4. Train employees on security awareness
5. Monitor and log security events
6. Have an incident response plan`;
    } else {
      response = `I can help you with various cybersecurity topics. Here are some areas I can assist with:

**Topics I can explain:**
- Phishing recognition and prevention
- Password security and management
- Multi-factor authentication (MFA/2FA)
- Data classification and protection
- Network and Wi-Fi security
- Security incident reporting
- Compliance frameworks (NIST, ISO 27001, ANSSI)
- Social engineering tactics
- Secure browsing habits
- Email security

**Ask me about:**
- "How do I recognize a phishing email?"
- "What makes a strong password?"
- "How does MFA work?"
- "What is data classification?"
- "How do I report a security incident?"
- "Explain NIST CSF"

I'm here to help you become more security-aware!`;
    }

    const tokenEstimate = Math.ceil((JSON.stringify(messages).length + response.length) / 4);

    return {
      content: response,
      tokensUsed: tokenEstimate,
      model: "cyberaware-local",
    };
  }

  getName(): string {
    return "CyberAware Local AI";
  }
}

let providerInstance: AIProvider | null = null;

const SYSTEM_PROMPT =
  "You are CyberAware AI, a cybersecurity awareness assistant. You help users understand cybersecurity concepts, explain phishing threats, password security, data protection, network security, and compliance frameworks. Keep responses focused and actionable.";

export function getAIProvider(): AIProvider {
  if (!providerInstance) {
    providerInstance = createProvider(process.env.AI_PROVIDER || "LOCAL");
  }
  return providerInstance;
}

export function createProvider(name: string): AIProvider {
  switch (name.toLowerCase()) {
    case "openai":
      return new OpenAIProvider();
    case "anthropic":
    case "claude":
      return new AnthropicProvider();
    case "google":
    case "gemini":
      return new GeminiProvider();
    case "local":
    case "cyberaware":
    default:
      return new LocalAIProvider();
  }
}

export function getAIProviderByName(name: string): AIProvider {
  return createProvider(name);
}

export function getAvailableAIProviders(): { name: string; label: string }[] {
  return [
    { name: "LOCAL", label: "CyberAware Local AI" },
    { name: "OPENAI", label: "OpenAI (GPT)" },
    { name: "ANTHROPIC", label: "Anthropic (Claude)" },
    { name: "GOOGLE", label: "Google (Gemini)" },
  ];
}

class OpenAIProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || "";
    this.model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  }

  async chat(messages: AIMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<AIResponse> {
    if (!this.apiKey) {
      throw new Error("OpenAI API key not configured. Set OPENAI_API_KEY environment variable.");
    }

    const systemMessage: AIMessage = {
      role: "system",
      content: SYSTEM_PROMPT,
    };

    const body = {
      model: this.model,
      messages: [systemMessage, ...messages],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1024,
    };

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "I couldn't generate a response. Please try again.";
    const tokensUsed = data.usage?.total_tokens || 0;

    return { content, tokensUsed, model: this.model };
  }

  getName(): string {
    return `OpenAI (${this.model})`;
  }
}

class AnthropicProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY || "";
    this.model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";
  }

  async chat(messages: AIMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<AIResponse> {
    if (!this.apiKey) {
      throw new Error("Anthropic API key not configured. Set ANTHROPIC_API_KEY environment variable.");
    }

    const systemContent = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n") || SYSTEM_PROMPT;

    const conversation = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));

    const body = {
      model: this.model,
      max_tokens: options?.maxTokens ?? 1024,
      system: systemContent,
      messages: conversation,
      temperature: options?.temperature ?? 0.7,
    };

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    const content = data.content?.find((c: { type: string }) => c.type === "text")?.text || "I couldn't generate a response. Please try again.";
    const tokensUsed = data.usage?.input_tokens + data.usage?.output_tokens || 0;

    return { content, tokensUsed, model: this.model };
  }

  getName(): string {
    return `Anthropic Claude (${this.model})`;
  }
}

class GeminiProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || "";
    this.model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  }

  async chat(messages: AIMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<AIResponse> {
    if (!this.apiKey) {
      throw new Error("Google API key not configured. Set GEMINI_API_KEY environment variable.");
    }

    const systemContent = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n") || SYSTEM_PROMPT;

    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 1024,
      },
    };

    if (systemContent) {
      body.systemInstruction = { parts: [{ text: systemContent }] };
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${encodeURIComponent(this.apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Gemini API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "I couldn't generate a response. Please try again.";
    const tokensUsed = data.usageMetadata?.totalTokenCount || 0;

    return { content, tokensUsed, model: this.model };
  }

  getName(): string {
    return `Google Gemini (${this.model})`;
  }
}
