// ─────────────────────────────────────────────────────────────────────────────
//  SITE CONFIG — the only file you need to edit to fill in your details.
//  Each line is a one-line swap. Leave a value as '' to hide what it powers.
//  After editing:  node src/build.mjs  (then copy site/ to docs/ and push)
// ─────────────────────────────────────────────────────────────────────────────
export const config = {
  // Your email. Turns on "Email me" buttons and the form's "Send by email" option.
  email: '',                       // e.g. 'andrew@yourdomain.com'

  // Your booking link (Cal.com, Calendly, SavvyCal…). Turns on "Book a scoping call" buttons.
  bookingUrl: '',                  // e.g. 'https://cal.com/andrew/intro'

  // Your personal X profile. Until set, contact goes to @SntryFun (DMs must be open there).
  personalX: '',                   // e.g. 'https://x.com/yourhandle'
  personalXUserId: '',             // numeric id of that account (for the prefilled DM link); ask me to look it up

  // Fallback X account used for DMs while personalX is empty.
  fallbackX: 'https://x.com/SntryFun',
  fallbackXHandle: 'SntryFun',
  fallbackXUserId: '2027531262886580224',   // @SntryFun's public account id

  // One line under the hero and in the contact section.
  availability: 'Taking on freelance and consulting projects',

  // Your photo for the About block. Drop a square image at src/static/photo.jpg and set:
  photo: '',                       // e.g. 'assets/photo.jpg'   (empty = tasteful AG monogram)

  // Prices. Shown on every offer card. Replace any line with a real price when you have one.
  prices: {
    default: 'Fixed quote after a scoping call',
    'business-app': '',            // e.g. 'From $X'   ('' = use default)
    'ai-agent': '',
    'mvp': '',
    'web3-launch': '',
    'hackathon': '',
  },

  // Custom domain later? Change this and the share images/canonical links follow.
  baseUrl: 'https://bigbenny1231.github.io/portfolio',
};
