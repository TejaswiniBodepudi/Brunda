export const en = {
  brand: {
    name: 'TEJSTITCH',
    tagline: 'Trusted Local Tailoring & Indian Fashion Marketplace',
    launchCity: 'Now launching in Guntur, Andhra Pradesh',
  },
  nav: {
    home: 'Home',
    login: 'Sign In',
    register: 'Register',
    dashboard: 'My Dashboard',
    logout: 'Sign Out',
    languageLabel: 'తెలుగు / EN',
  },
  hero: {
    badge: 'Guntur Launch • Women Empowerment & SHG Tailors',
    title: 'Perfectly stitched outfits from trusted tailors near you.',
    subtitle:
      'Connect directly with verified home-based women tailors, Self-Help Groups (SHGs), and local boutiques in Guntur. Simple ordering, doorstep pickup, and transparent pricing.',
    ctaStitch: 'Stitch Your Outfit',
    ctaFindTailor: 'Find a Tailor',
    ctaShopBoutique: 'Shop Boutique',
  },
  auth: {
    loginTitle: 'Sign in to TEJSTITCH',
    loginSubtitle: 'Enter your phone number or email and password.',
    registerTitle: 'Create your TEJSTITCH account',
    registerSubtitle: 'Join as a customer, tailor/SHG member, boutique, or delivery partner.',
    identifierLabel: 'Phone Number or Email',
    phoneLabel: 'Mobile Number (with +91)',
    emailLabel: 'Email (Optional)',
    fullNameLabel: 'Full Name',
    passwordLabel: 'Password (min 8 characters)',
    cityLabel: 'City',
    roleLabel: 'I want to join as',
    businessNameLabel: 'Tailoring Shop / Boutique Name (Optional)',
    submitLogin: 'Sign In',
    submitRegister: 'Create Account',
    roles: {
      customer: 'Customer (Stitch & Shop)',
      tailor: 'Tailor / SHG Member',
      boutique: 'Boutique Partner',
      delivery_agent: 'Delivery Partner',
    },
  },
  tailorDashboard: {
    title: 'Tailor & SHG Studio',
    subtitle: 'Simple daily workspace in Telugu & English',
    newOrders: 'New Orders',
    myWork: 'My Work',
    myEarnings: 'My Earnings',
    myProfile: 'My Profile',
    help: 'Need Help?',
  },
  network: {
    offline: 'You are offline. Saved form drafts are safe and will not be submitted until connection returns.',
    backendConnected: 'Django API Connected',
    backendUnavailable: 'Backend API not reachable — start Django on port 8000',
  },
} as const;

export type TranslationDict = typeof en;
