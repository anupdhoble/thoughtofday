export interface CategoryGroup { name: string; blurb: string; categories: string[] }

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    name: 'Personal Growth',
    blurb: 'For the slow, unglamorous work of getting better.',
    categories: ['Motivation', 'Discipline', 'Self-Belief', 'Continuous Learning', 'Resilience', 'Patience', 'Courage', 'Focus', 'Consistency'],
  },
  {
    name: 'Professional Excellence',
    blurb: 'On doing good work, and doing it with other people.',
    categories: ['Leadership', 'Ownership', 'Teamwork', 'Collaboration', 'Innovation', 'Creativity', 'Problem Solving', 'Excellence', 'Quality', 'Accountability', 'Integrity', 'Professionalism'],
  },
  {
    name: 'Wisdom & Philosophy',
    blurb: 'Older ideas that keep turning out to be useful.',
    categories: ['Life Philosophy', 'Wisdom', 'Perspective', 'Happiness', 'Gratitude', 'Mindfulness', 'Humility', 'Success', 'Failure', 'Time', 'Human Nature'],
  },
  {
    name: 'Workplace & Social',
    blurb: 'For Mondays, meetings and the people in them.',
    categories: ['Positive Thinking', 'Communication', 'Empathy', 'Relationships', 'Decision Making', 'Change', 'Workplace Humor', 'Optimism'],
  },
];

export const CATEGORIES: string[] = CATEGORY_GROUPS.flatMap((g) => g.categories);
export const isCategory = (name: string): boolean => CATEGORIES.includes(name);
