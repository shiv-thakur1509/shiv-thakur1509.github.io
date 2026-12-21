/* Site settings used by every page. No secrets here: anyone can read this file.
   After changing apiBase, also set API_BASE in tools/harden.py and run: python3 tools/harden.py */
window.SITE_CONFIG = {
  brand: 'The Transcendence',
  email: 'mshiv4977@gmail.com',
  phone: '+91 74248 58412',
  whatsapp: '917424858412',          // digits only, with country code
  city: 'Jaipur, India',
  leadEndpoint: 'https://script.google.com/macros/s/AKfycbw76Wcv0Kq5dRcFpe1ywIM1ZzFa84uJsxRV8xlNhptS6QIF78LJl2GGLfkcb_zeYCI/exec',
  apiBase: '',                        // your backend, e.g. 'https://api.example.com' (empty = not live yet)
  portalUrl: '',                      // client portal login page (empty = "coming soon")
  social: {                           // TODO: add your real profile links; empty ones stay hidden
    instagram: '', facebook: '', linkedin: '', youtube: '', google: ''
  },
  /* TODO: real proof only. Leave empty and the block stays hidden. */
  proofLine: '',                      // e.g. '4.9 on Google from 60 reviews'
  stats: [],                          // e.g. [['120+','websites launched'],['₹2 Cr','ad spend managed']]
  partners: [],                       // e.g. [['Google Partner','work/badge-google.svg']]
  caseStudies: []                     // e.g. [{n:'Client name',ind:'Clinic',num:'3x',what:'more bookings in 90 days',story:'...'}]
};
