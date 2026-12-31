// The ONE file to change for every update: raise "version" and add a note at the TOP of the list.
// "main" is the one line people see when an update is ready. "items" is the full list, shown under What's new.
// Add the same version to the top of CHANGELOG.md. The checks fail if the two don't match.
// This file is also read by sw.js, so it must stay plain: no page code in here.
self.APP = {
  // Names the saved information on people's phones. Once an app is published, NEVER change it, or they lose sight of their data.
  id: 'pwa-template',
  name: 'PWA Starter',
  version: '1.3.1',
  // The template version this app was last matched with. The update-from-template skill changes it.
  template: '1.3.1',
  url: 'https://jimperry-panda2770.github.io/PWA-Template/',

  // The address that receives feedback. Blank means feedback is off and nothing is sent or stored.
  // To turn it on, see "Feedback" in docs/architecture.md. It needs Jim's approval.
  inbox: '',
  // Every outside address this app may contact. It must match connect-src in index.html exactly.
  hosts: [],

  // The page that lists all our apps. Blank hides the link. Leave it blank for a private app.
  more: 'https://jimperry-panda2770.github.io/app-list/',
  // Shows the share button and QR code. Use false for a private app.
  share: true,
  invite: 'Try PWA Starter, a simple list that works without a signal.',
  // Thank outside sources here. Never say where information is stored.
  thanks: 'QR codes are drawn with QR Code Generator by Kazuhiko Arase, under the MIT License. The read aloud icon is by Microsoft, from Fluent System Icons, under the MIT License.',

  // Settings for the shared kit. Every one is explained in docs/kit.md. Functions, such as context(), go in app.js instead,
  // because this file is also sent between sw.js and the page, and functions can't be sent.
  // The color themes. The first is the standard one. styles.css has the colors, and the swatch as .sw-name
  looks: { indigo: 'Indigo', meadow: 'Meadow', sunset: 'Sunset', fantastic: 'Fantastic' },
  // false: feedback carries no number that stays with a phone, so messages can't be tied together.
  lastingNumber: false,

  // Shows the tester checklist from checks.js. Use false when Jim says the app is ready.
  testing: true,

  notes: [
    { version: '1.3.1', date: 'December 30, 2026', main: 'The small picture in Feedback is easier to tap.', items: [
      'The small picture in Feedback is wider on phones, so it’s easier to tap.',
      'Searching in Help finds words with signs in them, such as “&”.'
    ] },
    { version: '1.3.0', date: 'December 30, 2026', main: 'Add a picture of the screen to your feedback.', items: [
      'Feedback can include a picture of the screen you were on. It goes only if you tick its box, and tapping it shows all of it first.',
      'Your words and photos are covered in the picture.'
    ] },
    { version: '1.2.0', date: 'December 30, 2026', main: 'Your phone’s Back button works inside the app.', items: [
      'Back closes what’s open, and asks before you lose something you typed. On the main screen, press it twice to leave.',
      'Light and dark now shows three choices: System, Light and Dark. System follows your phone.',
      'When feedback is on, a speech bubble is on every screen. Feedback opens on top, so you don’t lose your place, and you can send another.',
      'The five rating stars always stay on one row.'
    ] },
    { version: '1.1.0', date: 'December 30, 2026', main: 'The app looks for updates sooner.', items: [
      'The app looks for an update when you come back after 10 minutes, not an hour.',
      'The app now uses the kit that all our apps will share.'
    ] },
    { version: '1.0.0', date: 'December 29, 2026', main: 'The first version.', items: [
      'Keep a simple list that works without a signal.',
      'Save a backup file, bring it back, or go back to an earlier copy.',
      'Choose from four color themes with light, dark and high contrast, and four text sizes.',
      'Help with a search box, a short walkthrough and read aloud.',
      'Share the app with a link or a QR code.',
      'Updates wait until you say yes.'
    ] }
  ]
};
