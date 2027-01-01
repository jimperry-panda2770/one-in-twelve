'use strict';
// What testers should try in each version. Only used while "testing" is true in version.js.
// Every version in version.js needs a list here. Each line: a short id that never changes, what to do, and what should happen.
// Words in <b> are names on the screen, exactly as shown. This file is public: never put names or private details in it.
APP.tests = {
  '1.3.0': [
    ['walk-buttons', 'Tap the question mark, then <b>Show me around</b>. Tap <b>Next</b> to the end, then <b>Back</b>.', 'The buttons at the bottom never move. The last one says <b>Finish</b>.'],
    ['walk-top', 'Look at the top of <b>Show me around</b>. Try the letter A, the speech bubble and the X.', 'The title and buttons are on one line. The step is read aloud, Feedback opens on top, and the X closes it.'],
    ['walk-largest', 'Choose the largest text in <b>Colors and text size</b>, then open <b>Show me around</b> again.', 'Every button shows, and the words can be scrolled.'],
    ['message-place', 'During a game, tap the music note.', 'The message sits above the hint buttons and doesn’t cover them.'],
    ['message-close', 'Tap the music note again, then tap the message.', 'The message closes, and nothing behind it is tapped.']
  ],
  '1.2.0': [
    ['slide-in', 'Play <b>Round Cascade</b> and find a few words. Watch the letters after each one.', 'The word you found shrinks away. The letters above it slide down and new ones drop in, smoothly.'],
    ['slide-clock', 'Watch the clock as the letters fall.', 'It stays at 0:00 until they land.'],
    ['slide-off', 'During a game, tap the two lines at the top, then <b>Game settings</b>. Turn <b>Slide the letters down in Cascade</b> off, find a word, then turn it back on.', 'Letters change without sliding while it’s off, and slide again when it’s on.'],
    ['still', 'Find some words and watch the edges of the grid. Try <b>Meaning</b> too.', 'The grid doesn’t move up or down.'],
    ['back-home', 'During a game, press your phone’s Back button twice.', 'The first press pauses. The second goes to the main screen, where <b>Continue</b> has your place.'],
    ['back-leave', 'On the main screen, press Back twice.', 'It says to press again to leave, then the game closes.'],
    ['bubble-top', 'During a game, tap the speech bubble at the top. Tap the picture to see all of it, then close <b>Feedback</b>.', 'The picture shows the game, the hidden word isn’t named, and the clock didn’t run.'],
    ['bubble-paused', 'Tap the two lines, then the speech bubble there.', 'The picture shows the game, not the Paused screen.']
  ],
  '1.1.0': [
    ['bubble', 'Tap the speech bubble at the top. Choose stars, write a few words and tap <b>Send</b>.', 'It says it’s sending, then that it was sent.'],
    ['bubble-play', 'During a game, tap Pause, then the speech bubble. Look at the box for a picture, but don’t tick it.', 'It names the game and which word you’re on. The box for the picture isn’t ticked.'],
    ['bubble-back', 'Close <b>Feedback</b> without sending, then tap <b>Keep playing</b>.', 'You’re on the same word, and the clock didn’t run.'],
    ['vote', 'Tap <b>Menu</b>, then <b>Vote on ideas</b>.', 'Ideas to vote on show, or a message says there are none yet.']
  ],
  '1.0.0': [
    ['slide', 'Tap <b>Play</b>. Slide your finger across the hidden word.', 'It turns green, the game says the word, and the next one comes by itself.'],
    ['tap', 'On the next word, tap its first letter, then its last.', 'It’s found the same way.'],
    ['wrong', 'Slide across a line that isn’t the word.', 'It flashes red with a small shake and a soft buzz. You don’t lose any percent for it.'],
    ['letter', 'Tap <b>Letter</b> twice, then <b>Meaning</b>.', 'The first two letters show, then what the word means. The percent goes down each time.'],
    ['showme', 'Tap <b>Show me</b>.', 'The word lights up for 0%, and waits for you to tap <b>Next word</b>.'],
    ['glow', 'Tap the two lines at the top, then <b>Game settings</b>. Choose <b>10 sec</b>, go back, and wait.', 'The hint buttons glow. Nothing is used until you tap one.'],
    ['round', 'Finish a <b>Round</b>.', 'You see your stars and all ten words with their meanings.'],
    ['fair', 'Think about the stars you got.', 'They feel fair for how long you took and the hints you used. If they don’t, tap Issue and say why.'],
    ['words', 'Play a few words on <b>Easy</b>, <b>Medium</b> and <b>Hard</b>.', 'The words get harder. If one is wrong for its level, or its meaning is unclear, tap Issue and name it.'],
    ['backwards', 'Play a round on <b>Hard</b>.', 'Some of the words run backwards.'],
    ['infinite', 'Play <b>Infinite</b>, then pause and tap <b>End this game</b>.', 'It keeps going until then, and shows your best streak.'],
    ['drop', 'Finish a <b>Round Cascade</b>.', 'It has ten words and stars like a Round, but the letters fall after each word.'],
    ['cascade', 'Play <b>Cascade</b> and find at least ten words.', 'Each word leaves, the letters above it fall, and new ones drop in. There’s always one new word to find.'],
    ['cascade-back', 'In <b>Cascade</b>, pause and tap <b>Home, and keep my place</b>. Then tap <b>Continue</b>.', 'The letters are just as you left them.'],
    ['relaxed', 'Play <b>Relaxed</b>.', 'There’s no clock and no percent.'],
    ['resume', 'In the middle of a game, close the app completely. Open it again and tap <b>Continue</b>.', 'You’re on the same word.'],
    ['match', 'Find five words, then tap <b>Word Match</b>. Get one wrong on purpose.', 'You can try again, but it doesn’t earn a star. At the end it’s listed under Worth another look.'],
    ['aloud', 'In <b>My words</b>, tap the letter A with sound waves beside a word.', 'It says the word and what it means, clearly. If your phone has no voice of its own, the button isn’t there.'],
    ['quiet', 'Tap the music note, then find a word.', 'There’s no sound and no voice.'],
    ['back', 'During a game, press your phone’s Back button.', 'The game pauses. Pressing it again goes to the main screen and keeps your place.'],
    ['look', 'Tap <b>Menu</b>, then <b>Colors and text size</b>. Try each theme, <b>Dark</b>, <b>High contrast</b> and <b>Largest</b>, then play.', 'Everything is easy to read and nothing is cut off.'],
    ['offline', 'Turn on airplane mode and open the game from its icon.', 'It opens, and you can play.'],
    ['backup', 'Tap <b>Menu</b>, <b>Backup</b>, then <b>Save a backup file</b>. Then use <b>Bring back a backup file</b>.', 'Your words are the same as before.'],
    ['share', 'Tap <b>Menu</b>, then <b>Share</b>. Point another phone at the code.', 'The game opens on the other phone.']
  ]
};
