export interface IndustryHero {
  headline: string;
  subheadline: string;
}

export interface IndustryBenefit {
  icon: string;
  title: string;
  desc: string;
}

export interface Industry {
  name: string;
  icon: string;
  hero: IndustryHero;
  itPitch: string;
  nbnPitch: string;
  mobilePitch: string;
  cloudTalkPitch: string;
  painPoints: string[];
  benefits: string[];
  cloudTalkBenefits?: IndustryBenefit[];
  cloudTalkFeaturesTitle?: string;
  cloudTalkFeaturesSubtitle?: string;
  cloudTalkAITitle?: string;
  cloudTalkAISubtitle?: string;
  cloudTalkIntegrationsTitle?: string;
  cloudTalkIntegrationsSubtitle?: string;
  cloudTalkWhyTitle?: string;
  cloudTalkWhySubtitle?: string;
}

export type IndustryKey =
  | 'default'
  | 'trades'
  | 'medical'
  | 'realestate'
  | 'accounting'
  | 'legal'
  | 'retail'
  | 'transport';
