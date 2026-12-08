/**
 * CV Summary and Grounding
 * 
 * Creates concise CV summaries for interviewer context.
 * Provides CV grounding utilities for referencing during interview.
 */

import type { ProfileData } from './prompts';

/**
 * Create a concise bullet-point summary of the CV/profile
 * This is what gets sent to the interviewer AI for context
 */
export function createCVSummary(profileData: ProfileData): string {
  const sections: string[] = [];
  
  // Header
  if (profileData.name) {
    sections.push(`**Candidate:** ${profileData.name}`);
  }
  
  // Core capability and positioning
  if (profileData.coreCapability) {
    sections.push(`**Core Capability:** ${profileData.coreCapability}`);
  }
  if (profileData.positioningStatement) {
    sections.push(`**Positioning:** ${profileData.positioningStatement}`);
  }
  
  // Experience overview
  if (profileData.yearsOfExperience) {
    sections.push(`**Years of Experience:** ${profileData.yearsOfExperience}`);
  }
  
  // Top experiences (most important for interview)
  if (profileData.topExperiences && profileData.topExperiences.length > 0) {
    const expSummary = profileData.topExperiences.slice(0, 3).map(exp => {
      const parts = [];
      if (exp.title) parts.push(exp.title);
      if (exp.company) parts.push(`at ${exp.company}`);
      if (exp.duration) parts.push(`(${exp.duration})`);
      if (exp.description) parts.push(`- ${exp.description.substring(0, 100)}...`);
      return `  • ${parts.join(' ')}`;
    }).join('\n');
    sections.push(`**Key Experiences:**\n${expSummary}`);
  } else if (profileData.experience && profileData.experience.length > 0) {
    const expSummary = profileData.experience.slice(0, 3).map(exp => {
      const parts = [];
      if (exp.title) parts.push(exp.title);
      if (exp.company) parts.push(`at ${exp.company}`);
      if (exp.duration) parts.push(`(${exp.duration})`);
      return `  • ${parts.join(' ')}`;
    }).join('\n');
    sections.push(`**Experience:**\n${expSummary}`);
  }
  
  // Skills
  if (profileData.skills && profileData.skills.length > 0) {
    sections.push(`**Skills:** ${profileData.skills.slice(0, 10).join(', ')}`);
  }
  
  // Subspecialities
  if (profileData.subSpecialities && profileData.subSpecialities.length > 0) {
    sections.push(`**Subspecialities:** ${profileData.subSpecialities.join(', ')}`);
  }
  
  // Industry expertise
  if (profileData.industryExpertise && profileData.industryExpertise.length > 0) {
    sections.push(`**Industry Expertise:** ${profileData.industryExpertise.join(', ')}`);
  }
  
  // Certifications
  if (profileData.certifications && profileData.certifications.length > 0) {
    sections.push(`**Certifications:** ${profileData.certifications.join(', ')}`);
  }
  
  // Bio snippet
  if (profileData.bio) {
    const bioSnippet = profileData.bio.substring(0, 300);
    sections.push(`**Bio:** ${bioSnippet}${profileData.bio.length > 300 ? '...' : ''}`);
  }
  
  // Raw CV content (truncated)
  if (profileData.cvText) {
    const cvSnippet = cleanCVText(profileData.cvText).substring(0, 800);
    sections.push(`**CV Content:**\n${cvSnippet}${profileData.cvText.length > 800 ? '...' : ''}`);
  }
  
  return sections.join('\n\n');
}

/**
 * Clean and format raw CV text
 */
export function cleanCVText(rawText: string): string {
  if (!rawText) return '';
  
  return rawText
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    // Remove excessive newlines
    .replace(/\n{3,}/g, '\n\n')
    // Remove weird characters
    .replace(/[^\x20-\x7E\n]/g, '')
    // Trim
    .trim();
}

/**
 * Extract key facts from CV for quick reference
 */
export interface CVKeyFacts {
  companies: string[];
  roles: string[];
  technologies: string[];
  years: string[];
  education: string[];
  achievements: string[];
}

export function extractKeyFacts(cvText: string): CVKeyFacts {
  const text = cvText || '';
  
  // Extract companies (common patterns)
  const companyPatterns = [
    /(?:at|with|for)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?)/g,
    /([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?)\s+(?:Inc|LLC|Ltd|Corp|Company)/gi,
  ];
  const companies: Set<string> = new Set();
  for (const pattern of companyPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1].length > 2) companies.add(match[1]);
    }
  }
  
  // Extract roles
  const roleKeywords = [
    'engineer', 'developer', 'manager', 'director', 'lead', 'architect',
    'analyst', 'consultant', 'designer', 'specialist', 'coordinator',
    'head', 'chief', 'officer', 'president', 'founder', 'owner'
  ];
  const roles: Set<string> = new Set();
  const rolePattern = new RegExp(`(\\b[A-Za-z]+\\s+(?:${roleKeywords.join('|')})\\b)`, 'gi');
  let roleMatch;
  while ((roleMatch = rolePattern.exec(text)) !== null) {
    roles.add(roleMatch[1]);
  }
  
  // Extract technologies
  const techTerms = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Ruby', 'Go', 'Rust',
    'React', 'Angular', 'Vue', 'Node.js', 'Django', 'Flask', 'Spring',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Jenkins', 'Git',
    'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch',
    'TensorFlow', 'PyTorch', 'Machine Learning', 'AI', 'Data Science',
    'Figma', 'Sketch', 'Adobe', 'Photoshop', 'Illustrator'
  ];
  const technologies: Set<string> = new Set();
  for (const tech of techTerms) {
    if (text.toLowerCase().includes(tech.toLowerCase())) {
      technologies.add(tech);
    }
  }
  
  // Extract years
  const yearPattern = /\b(19|20)\d{2}\b/g;
  const years: Set<string> = new Set();
  let yearMatch;
  while ((yearMatch = yearPattern.exec(text)) !== null) {
    years.add(yearMatch[0]);
  }
  
  // Extract education
  const eduPatterns = [
    /(?:Bachelor|Master|PhD|MBA|B\.?S\.?|M\.?S\.?|B\.?A\.?|M\.?A\.?)\s+(?:in\s+)?[A-Za-z\s]+/gi,
    /(?:University|College|Institute)\s+of\s+[A-Za-z\s]+/gi,
  ];
  const education: Set<string> = new Set();
  for (const pattern of eduPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      education.add(match[0].trim());
    }
  }
  
  // Extract achievements (numbers + context)
  const achievementPatterns = [
    /\d+%\s+[a-z]+/gi,
    /\$[\d,.]+[KMB]?/gi,
    /\d+\s+(?:users|customers|clients|team members)/gi,
    /(?:increased|decreased|improved|reduced|grew|achieved)\s+[^.]+\d+/gi,
  ];
  const achievements: Set<string> = new Set();
  for (const pattern of achievementPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      achievements.add(match[0].trim());
    }
  }
  
  return {
    companies: Array.from(companies).slice(0, 5),
    roles: Array.from(roles).slice(0, 5),
    technologies: Array.from(technologies).slice(0, 10),
    years: Array.from(years).sort().slice(-5),
    education: Array.from(education).slice(0, 3),
    achievements: Array.from(achievements).slice(0, 5),
  };
}

/**
 * Find relevant CV snippet for a given topic
 */
export function findRelevantCVSnippet(
  cvText: string,
  topic: string,
  maxLength: number = 300
): string | null {
  if (!cvText || !topic) return null;
  
  const text = cvText.toLowerCase();
  const searchTerm = topic.toLowerCase();
  
  // Find the position of the topic
  const pos = text.indexOf(searchTerm);
  if (pos === -1) return null;
  
  // Extract context around the match
  const start = Math.max(0, pos - 100);
  const end = Math.min(cvText.length, pos + searchTerm.length + maxLength);
  
  let snippet = cvText.substring(start, end);
  
  // Clean up the snippet
  if (start > 0) snippet = '...' + snippet;
  if (end < cvText.length) snippet = snippet + '...';
  
  return snippet;
}

/**
 * Generate CV-grounded questions
 */
export function generateCVGroundedQuestions(
  profileData: ProfileData,
  keyFacts: CVKeyFacts
): string[] {
  const questions: string[] = [];
  
  // Company-based questions
  for (const company of keyFacts.companies.slice(0, 2)) {
    questions.push(`Your CV mentions ${company}. Can you tell me about your most impactful project there?`);
  }
  
  // Role-based questions
  for (const role of keyFacts.roles.slice(0, 2)) {
    questions.push(`I see you worked as a ${role}. What were your key responsibilities?`);
  }
  
  // Technology-based questions
  if (keyFacts.technologies.length > 0) {
    const techList = keyFacts.technologies.slice(0, 3).join(', ');
    questions.push(`You list ${techList} on your profile. Can you walk me through a complex problem you solved using one of these?`);
  }
  
  // Achievement-based questions
  for (const achievement of keyFacts.achievements.slice(0, 2)) {
    questions.push(`I noticed "${achievement}" in your experience. Can you tell me more about how you achieved this?`);
  }
  
  // Experience-based questions
  if (profileData.topExperiences && profileData.topExperiences.length > 0) {
    const exp = profileData.topExperiences[0];
    if (exp.title && exp.company) {
      questions.push(`Your CV shows you were ${exp.title} at ${exp.company}. What was the biggest challenge you faced in that role?`);
    }
  }
  
  return questions;
}

/**
 * Calculate experience timeline from CV
 */
export function calculateExperienceTimeline(cvText: string): {
  earliestYear: number | null;
  latestYear: number | null;
  totalYears: number;
} {
  const yearPattern = /\b(19|20)\d{2}\b/g;
  const years: number[] = [];
  let match;
  
  while ((match = yearPattern.exec(cvText || '')) !== null) {
    const year = parseInt(match[0]);
    if (year >= 1970 && year <= new Date().getFullYear() + 1) {
      years.push(year);
    }
  }
  
  if (years.length === 0) {
    return { earliestYear: null, latestYear: null, totalYears: 0 };
  }
  
  const earliestYear = Math.min(...years);
  const latestYear = Math.max(...years);
  const totalYears = latestYear - earliestYear;
  
  return { earliestYear, latestYear, totalYears };
}

/**
 * Build AI prompt for CV summarization (for very long CVs)
 */
export function buildCVSummarizationPrompt(cvText: string): string {
  return `Summarize this CV/resume into a concise bullet-point format for an interviewer.

CV TEXT:
${cvText.substring(0, 5000)}

Create a summary with these sections:
1. Current/Most Recent Role
2. Key Companies (top 3)
3. Primary Skills (top 5)
4. Notable Achievements (top 3)
5. Education
6. Years of Experience Estimate

Keep each section to 1-2 lines. Be factual, no opinions.

Return the summary as plain text with clear section headers.`;
}

