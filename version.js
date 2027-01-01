// The ONE file to change for every update: raise "version" and add a note at the TOP of the list.
// "main" is the one line people see when an update is ready. "items" is the full list, shown under What's new.
// Add the same version to the top of CHANGELOG.md. The checks fail if the two don't match.
// This file is also read by sw.js, so it must stay plain: no page code in here.
self.APP = {
  // Names the saved information on people's phones. Once an app is published, NEVER change it, or they lose sight of their data.
  id: 'one-in-twelve',
  name: 'One in Twelve',
  version: '1.3.0',
  // The template version this app was last matched with. The update-from-template skill changes it.
  template: '1.5.2',
  url: 'https://jimperry-panda2770.github.io/one-in-twelve/',

  // The address of the App Feedback script. It takes feedback and votes, and gives back only the ideas chosen for the voting list.
  // Blank would turn both off, and nothing would be sent or stored.
  inbox: 'https://script.google.com/macros/s/AKfycbxWFeZYZ_jLXmRfDBljal0DpfrA0Yle0DkfC4VlBH9cVe7kCep90bylw1IdiAhgvQhCvg/exec',
  // Every outside address this app may contact. It must match connect-src in index.html exactly.
  hosts: ['https://script.google.com', 'https://script.googleusercontent.com'],

  // The page that lists all our apps. Blank hides the link. Leave it blank for a private app.
  more: 'https://jimperry-panda2770.github.io/app-list/',
  // Shows the share button and QR code. Use false for a private app.
  share: true,
  invite: 'Try One in Twelve. One word is hiding in the grid. Can you find it?',
  // Thank outside sources here. Never say where information is stored.
  thanks: 'The game checks its grids with An Array Of English Words by Zeke Sikelianos, under the MIT License. The letters are Lexend, by The Lexend Project Authors, under the SIL Open Font License. QR codes are drawn with QR Code Generator by Kazuhiko Arase, under the MIT License. The read aloud icon is by Microsoft, from Fluent System Icons, under the MIT License.',

  // Settings for the shared kit. Every one is explained in docs/kit.md. Functions, such as context(), go in app.js instead,
  // because this file is also sent between sw.js and the page, and functions can't be sent.
  // Short messages stay above the hint buttons during a game.
  above: '#acts',
  // The color themes. The first is the standard one. styles.css has the colors, and the swatch as .sw-name
  looks: { lagoon: 'Lagoon', meadow: 'Meadow', sunset: 'Sunset', fantastic: 'Fantastic' },
  fixed: 'Green always means found, and red always means not the word.',
  icons: { pause: 'M8.5 5v14M15.5 5v14', home: 'M4 11.5l8-7 8 7V20h-5.500v-5.500h-5V20H4z', bulb: 'M9 17.5h6M10 21h4M8.7 14.500a6 6 0 1 1 6.600 0c-.5.4-.8 1-.8 1.700v1.300h-5v-1.300c0-.7-.3-1.300-.8-1.700z', book: 'M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20', eye: 'M2.500 12S6 5.500 12 5.500S21.500 12 21.500 12S18 18.500 12 18.500S2.500 12 2.500 12zM12 14.800a2.800 2.800 0 1 0 0-5.600a2.800 2.800 0 0 0 0 5.600', pair: 'M3.500 7h7v10h-7zM13.500 7h7v10h-7zM10.500 12h3' },
  contextLabel: 'Include what I was playing',
  // false: feedback carries no number that stays with a phone, so messages can't be tied together.
  lastingNumber: false,

  // Shows the tester checklist from checks.js. Use false when Jim says the app is ready.
  testing: true,

  notes: [
    { version: '1.3.0', date: 'January 1, 2027', main: 'An easier walkthrough, and messages that stay out of the way.', items: [
      'Show me around has a new look. Back and Next stay in one place, and an X closes it.',
      'Read aloud and Feedback are at the top of every step.',
      'Short messages sit above the hint buttons. Tap one to close it, or have it read aloud.',
      'A picture you add to feedback now shows the theme colors and checkboxes.'
    ] },
    { version: '1.2.0', date: 'December 31, 2026', main: 'Letters slide into place, and Back takes you home.', items: [
      'In Cascade and Round Cascade, the word you found shrinks away and the letters slide down. The clock starts when they land.',
      'If your phone has animations turned off, you can still choose to see letters slide, in Game settings.',
      'The grid stays still when a word or its meaning shows.',
      'During a game, your phone’s Back button pauses. Press it again to go to the main screen. Your place is kept.',
      'The speech bubble is now at the top during a game, so you can send feedback without pausing first. A picture you add shows the game.',
      'Feedback no longer shows you the hidden word.'
    ] },
    { version: '1.1.0', date: 'December 31, 2026', main: 'You can send feedback and vote on ideas.', items: [
      'Tap the speech bubble to rate the game, or to send an idea, a problem, a question or a comment. During a game, it’s on the Paused screen.',
      'You can add a picture of the screen. It goes only if you tick its box.',
      'Vote on ideas is in the menu. Give a thumbs up or down, and see what’s planned.',
      'An issue you mark in the Tester checklist is now sent.'
    ] },
    { version: '1.0.0', date: 'December 30, 2026', main: 'The first version.', items: [
      'Find the one hidden word in a grid of 25 letters. It can run across, down or diagonally.',
      'Five games: Round has ten words and up to five stars. In Round Cascade and Cascade, letters fall to hide the next word. Infinite gives a new grid each time, and Relaxed has no clock.',
      'Three levels. On Hard, words can also run backwards.',
      'Hints show one letter at a time, or what the word means. They can be offered after a time you choose.',
      'My words keeps the words you find, with their meanings. Word Match asks which word fits a meaning.',
      'Words and meanings can be read aloud.',
      'Four color themes with light, dark and high contrast, and four text sizes.'
    ] }
  ]
};
