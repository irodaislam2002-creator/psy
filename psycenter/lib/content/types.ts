export interface Seo {
  title: string;
  description: string;
}
export interface NavBlock {
  links: { label: string; href: string }[];
  cta: string;
}
export interface HeroBlock {
  eyebrow: string;
  title: string;
  lead: string;
  fact: string;
  secondaryCta: string;
  formTitle: string;
  formHint: string;
}
export interface FactsBlock {
  items: { value: string; label: string }[];
}
export interface ServicesBlock {
  title: string;
  lead: string;
  items: { title: string; text: string; price: string }[];
}
export interface ApproachBlock {
  title: string;
  lead: string;
  steps: { title: string; text: string }[];
}
export interface TeamBlock {
  title: string;
  lead: string;
  members: { name: string; role: string; experience: string; tags: string[] }[];
}
export interface TestimonialsBlock {
  title: string;
  items: { text: string; name: string; service: string }[];
}
export interface FaqBlock {
  title: string;
  lead: string;
  items: { question: string; answer: string }[];
}
export interface ContactsBlock {
  title: string;
  lead: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
  formTitle: string;
  formHint: string;
}
export interface FooterBlock {
  about: string;
  copyright: string;
}
export interface PrivacyBlock {
  title: string;
  body: string;
}
export interface AssistantBlock {
  name: string;
  greeting: string;
  quick: string[];
  disclaimer: string;
  crisis: string;
  unavailable: string;
}

export interface SiteContent {
  seo: Seo;
  nav: NavBlock;
  hero: HeroBlock;
  facts: FactsBlock;
  services: ServicesBlock;
  approach: ApproachBlock;
  team: TeamBlock;
  testimonials: TestimonialsBlock;
  faq: FaqBlock;
  contacts: ContactsBlock;
  footer: FooterBlock;
  privacy: PrivacyBlock;
  assistant: AssistantBlock;
}

export type ContentKey = keyof SiteContent;
