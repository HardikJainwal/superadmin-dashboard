export const SECTIONS = {
  CORPORATE: 'corporate',
  SCHOOL: 'school',
  WEBSITE: 'website',
};

export const SECTION_CONFIG = {
  [SECTIONS.CORPORATE]: {
    key: SECTIONS.CORPORATE,
    label: 'Corporate',
    description: 'Manage organizations, onboarding, configurations, surveys, events & more',
    icon: '🏢',
    color: '#6366f1',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    bgLight: '#f0f0ff',
    badge: 'Enterprise',
  },
  [SECTIONS.SCHOOL]: {
    key: SECTIONS.SCHOOL,
    label: 'School Management',
    description: 'Manage school groups, posts, challenges, coaches, programs & quiz modules',
    icon: '🎓',
    color: '#0ea5e9',
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',
    bgLight: '#f0f9ff',
    badge: 'Education',
  },
  [SECTIONS.WEBSITE]: {
    key: SECTIONS.WEBSITE,
    label: 'Website',
    description: 'Manage blog posts, coaches listings and public-facing website content',
    icon: '🌐',
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)',
    bgLight: '#f0fdf4',
    badge: 'Content',
  },
};

export const SectionManager = {
  setSection: (section) => {
    localStorage.setItem('active_section', section);
  },

  getSection: () => {
    return localStorage.getItem('active_section');
  },

  clearSection: () => {
    localStorage.removeItem('active_section');
  },

  hasSection: () => {
    return !!localStorage.getItem('active_section');
  },
};
