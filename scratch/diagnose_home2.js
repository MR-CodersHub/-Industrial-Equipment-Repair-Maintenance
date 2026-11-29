const fs = require('fs');

const html = fs.readFileSync('home-2.html', 'utf8');

console.log('HTML length:', html.length);
console.log('Contains <!DOCTYPE html>:', html.includes('<!DOCTYPE html>'));

// Check where <main> and <section class="home2-hero"> start and end
const heroStart = html.indexOf('<section class="home2-hero');
const heroEnd = html.indexOf('</section>', heroStart);
console.log('Hero start index:', heroStart, 'end index:', heroEnd);
console.log('Hero block length:', heroEnd - heroStart);

// Let's check if there is an unclosed tag before or inside hero
const beforeHero = html.slice(0, heroStart);
const navMatchesOpen = (beforeHero.match(/<div/g) || []).length;
const navMatchesClose = (beforeHero.match(/<\/div/g) || []).length;
console.log('Divs before hero: open =', navMatchesOpen, 'close =', navMatchesClose);

// Let's check script tags in home-2.html
const scripts = html.match(/<script[\s\S]*?<\/script>/gi) || [];
console.log('Script count:', scripts.length);
scripts.forEach(s => console.log('Script:', s.slice(0, 100)));
