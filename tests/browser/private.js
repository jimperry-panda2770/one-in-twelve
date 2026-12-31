'use strict';
/* Shows what a picture for feedback really painted, so a test can look for private details in it.
   Copy this file to any app that offers the picture. Call watch(page) before opening the app. */
async function watch(page) {
  await page.addInitScript(() => {
    self.painted = { words: [], photos: 0 };
    const pen = CanvasRenderingContext2D.prototype, { fillText, strokeText, drawImage } = pen;
    pen.fillText = function (text, ...at) { self.painted.words.push(String(text)); return fillText.call(this, text, ...at); };
    pen.strokeText = function (text, ...at) { self.painted.words.push(String(text)); return strokeText.call(this, text, ...at); };
    pen.drawImage = function (from, ...at) { if (from.isConnected) self.painted.photos++; return drawImage.call(this, from, ...at); }; // its own copies aren't on the page
  });
}
// Takes the picture exactly as Feedback would, and gives back the words and photos in it.
const picture = page => page.evaluate(() => {
  self.painted = { words: [], photos: 0 }; Kit.ACTIONS.feedback(); const shot = document.querySelector('#kfeed .thumb img')?.src || ''; document.querySelector('#kfeed').close();
  return { ...self.painted, words: self.painted.words.join(' '), shot };
});
module.exports = { watch, picture };
