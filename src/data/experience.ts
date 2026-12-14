/**
 * Employment history from the 2026 CV.
 * Do not add dates, metrics, awards, or responsibilities that are not in that document.
 */

export type Experience = {
  id: string
  company: string
  client?: string
  role: string
  start: string
  end: string
  industry: string
  summary: string
  highlights: string[]
  technologies: string[]
}

export const featuredExperience: readonly Experience[] = [
  {
    id: 'orbit-3',
    company: 'Orbit-3 Japan (ACN and Prama Plus)',
    role: 'Front End Developer',
    start: 'Oct 2024',
    end: 'Jul 2026',
    industry: 'Retail · mobile and web',
    summary:
      'Built reusable components for Japan and Indonesia products, including a Next.js dashboard with code splitting.',
    highlights: [
      'Made reusable components and functions, and wrote documentation in Notion.',
      'Maintained and developed Japan and Indonesia projects.',
      'Collaborated with the Japanese internal team on integration.',
      'Used Agile, Git, TypeScript, and Sass, and sliced mockups in Figma.',
      'Implemented Next.js for a dashboard with split code components.',
    ],
    technologies: ['Next.js', 'TypeScript', 'React.js', 'Sass', 'Figma', 'Git'],
  },
  {
    id: 'klema',
    company: 'Klema Tech',
    role: 'Front End Developer integrated with AI',
    start: 'Apr 2024',
    end: 'Sep 2024',
    industry: 'Food and beverage',
    summary:
      'Built interface components and maintained web applications for Saudi Arabia operations, including a realtime dashboard.',
    highlights: [
      'Made reusable components and functions.',
      'Collaborated with the in-house AI team on OCR and Vision AI in the factory.',
      'Maintained and developed Saudi Arabia projects with the local internal team.',
      'Implemented an Anaconda framework realtime dashboard, with FastAPI at 7 FPS live.',
      'Used Agile, Git, JavaScript, and Sass, and sliced mockups in Photoshop.',
    ],
    technologies: ['JavaScript', 'Sass', 'Git', 'FastAPI'],
  },
  {
    id: 'ats',
    company: 'PT ATS',
    client: 'Bank BTPN Syariah Indonesia',
    role: 'Front End Developer',
    start: 'Nov 2020',
    end: 'Dec 2023',
    industry: 'Banking and finance',
    summary:
      'Developed React.js tools for internal banking operations and the React Native Warung Tepat app.',
    highlights: [
      'Wrote documentation in Confluence and delivered with Scrum.',
      'Implemented a React.js OTP mobile website with split code components.',
      'Implemented the React Native Warung Tepat app, available on the Play Store.',
      'Built an eForm website, a joiner reporting and approval dashboard, and a test site for prospective agents.',
      'Built a dashboard for transactions through agents or outlets, including Alfamart and Indomaret.',
      'Used Git, Sass, and JavaScript, and sliced mockups in Zeplin and Photoshop.',
    ],
    technologies: ['React.js', 'React Native', 'JavaScript', 'Sass', 'Git', 'Zeplin'],
  },
  {
    id: 'bluebird',
    company: 'PT Blue Bird Group Indonesia',
    role: 'Senior Front End Developer',
    start: 'May 2019',
    end: 'Sep 2020',
    industry: 'Transportation',
    summary:
      'Created reusable frontend templates for internal and vendor teams, and documented an atomic component set.',
    highlights: [
      'Built a reusable code template as a Node module for internal and vendor teams.',
      'Documented atomic component templates with Docz.',
      'Chose frameworks that matched business requirements, and maintained new projects.',
      'Reported daily standups to the GM, helped frontend members, and trained them on a shared code pattern.',
      'Made a boilerplate for single sign-on authentication.',
      'Implemented React.js websites with split code components and a React Native Android digital outlet.',
      'Designed and coded responsive landing pages with Sass, Bootstrap, and JavaScript.',
    ],
    technologies: ['React.js', 'React Native', 'JavaScript', 'Sass', 'Bootstrap', 'Git'],
  },
]

export const earlierExperience: readonly Experience[] = [
  {
    id: 'blanja',
    company: 'PT Blanja.com',
    role: 'Senior Front End Developer',
    start: 'Jul 2018',
    end: 'Apr 2019',
    industry: 'E-commerce',
    summary: 'Implemented the e-commerce website with Vue.js and Vuex, including responsive landing pages.',
    highlights: [
      'Made coding templates and design, and delivered with Scrum.',
      'Implemented Vue.js and Vuex for the e-commerce website.',
      'Designed and coded responsive landing pages.',
      'Used CSS, Sass, Bootstrap, JavaScript, and Zeplin.',
    ],
    technologies: ['Vue.js', 'Vuex', 'Sass', 'Bootstrap'],
  },
  {
    id: 'docart',
    company: 'PT Docart Indonesia',
    role: 'Web Designer / Senior Front End Developer',
    start: 'Aug 2017',
    end: 'Jun 2018',
    industry: 'Technical service / web development',
    summary: 'Built an Angular admin, a React.js B2C website, and a React Native app, alongside interface design.',
    highlights: [
      'Implemented Angular 6 for the web admin and React.js for the B2C website.',
      'Implemented a React Native app for Android and iOS. The iOS app was not published.',
      'Designed and coded responsive landing pages.',
      'Designed in Photoshop and Illustrator, and sliced mockups in Photoshop.',
    ],
    technologies: ['Angular', 'React.js', 'React Native', 'Sass'],
  },
  {
    id: 'homecredit',
    company: 'PT Home Credit Indonesia',
    role: 'Web Designer / Front End Developer',
    start: 'Nov 2016',
    end: 'Jul 2017',
    industry: 'Technical service / web development',
    summary: 'Built an Angular admin and responsive landing pages, with interface design and front-end implementation.',
    highlights: [
      'Implemented Angular 4 for the web admin and worked with JSP templates.',
      'Designed and coded responsive landing pages.',
      'Used CSS, Bootstrap, JavaScript, and jQuery.',
      'Designed in Photoshop and Illustrator, and sliced mockups in Photoshop.',
    ],
    technologies: ['Angular', 'JavaScript', 'jQuery', 'CSS'],
  },
  {
    id: 'klikeat',
    company: 'PT Klik Eat Indonesia',
    role: 'Front End Developer',
    start: 'Apr 2015',
    end: 'Oct 2016',
    industry: '',
    summary: 'Built responsive web templates on Laravel Blade, with JavaScript, jQuery, and CSS.',
    highlights: [
      'Made coding templates and design, and delivered with Waterfall.',
      'Implemented Laravel 4 Blade templates for the web admin.',
      'Used SVN, CSS, Bootstrap, JavaScript, and jQuery.',
      'Designed in Photoshop and Illustrator, and sliced mockups in Photoshop.',
    ],
    technologies: ['Laravel Blade', 'JavaScript', 'jQuery', 'CSS'],
  },
]

export const allExperience: readonly Experience[] = [...featuredExperience, ...earlierExperience]
