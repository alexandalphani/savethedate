/**
 * Save the Date — Site Configuration
 * ------------------------------------------------------------
 * Edit the values below to personalize your Save the Date.
 * No build step is required; save and deploy directly to Cloudflare Pages.
 */
window.SAVE_THE_DATE_CONFIG = {
  // Couple & Hero Settings
  couple: {
    partnerOne: "Alex",
    partnerTwo: "Alphani",
    ampersand: "&",
    monogram: "A & A",
    tagline: "We’re getting married",
    // Poetic mid-transition quote (removed per couple preference)
    shallowsQuote: "",
  },

  // Opening reflection photograph (mobile-first)
  hero: {
    imageSrc: "./reflecting_picture.jpg",
    // Exact fraction from top of reflecting_picture.jpg where the stone ledge meets the water.
    waterLineRatio: 0.285,
    focalX: 0.5,
    rippleIntensity: 1.0,
  },

  // Multiplane Canvas Ayung River Canyon
  ayungRiver: {
    // Removable live wave-ripple texture bridging the opening photo into the river (set false to disable)
    transitionRipples: true,
    // Hook for adding extra custom floating river drifters
    customDrifters: [],
  },

  // Audio Soundscape (background mp3 throughout + ocean waves from video swelling on scroll)
  audio: {
    bgMusicSrc: "./Ardhito Pramono - cigarettes of ours (Official Audio).mp3",
    bgMusicVolume: 0.42,
    waveMaxVolume: 0.78,
  },

  // Terminal Bali Beach Video (where the Ayung River flows out to the Bali sunset coast)
  beachVideo: {
    src: "./TrimmedBeach.mov",
    // Desktop framing (balances left Bali cliff + right golden sun reflection)
    focalPosition: "52% 50%",
    // Mobile portrait framing (biased toward the left side of the footage)
    mobileFocalPosition: "22% 50%",
    playbackRate: 0.92,
  },

  // Event Details & Live Countdown
  event: {
    isoStart: "2028-08-12T16:30:00+08:00",
    isoEnd: "2028-08-12T23:00:00+08:00",
    dateDisplay: "12th of August, 2028",
    dayAndTimeDisplay: "Saturday · Sunset Ceremony",
    locationTitle: "the Surga Estate",
    locationSubtitle: "Uluwatu, Bali, Indonesia",
    formalNote: "Formal invitation & travel itinerary to follow.",
    calendar: {
      filename: "alex-and-alphani-save-the-date.ics",
      title: "Alex & Alphani's Wedding",
      location: "the Surga Estate, Uluwatu, Bali, Indonesia",
      description:
        "Save the Date for Alex & Alphani's wedding at the Surga Estate in Uluwatu, Bali, Indonesia. Formal invitation and full weekend schedule to follow.",
      allDay: false,
    },
  },

  // Guest Address & Email Form Backend
  // Providers: "demo" | "web3forms" | "google-sheets" | "custom"
  form: {
    provider: "demo",
    web3formsAccessKey: "",
    googleSheetsUrl: "",
    customEndpointUrl: "",
    subject: "Save the Date — Alex & Alphani Guest Address",
  },
};
