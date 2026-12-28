# pkora

Portfolio website of **Prem Kumar K**, an Electronics and Communication Engineering undergraduate in Chennai, graduating in 2027.

The site is themed as a live radio transmission, under the headline **Making Waves**.

## What's inside

- **Loading screen:** tunes in like a radio, then the name flies into the menu
- **Home:** a two-way radio with a working dial that switches the wave between AM, FM and digital
- **The operator:** about Prem, with a carousel of experience and education
- **Projects:** a circuit board that powers up and lifts its parts off. Each part opens a project or course
- **Skills:** tools in orbit, and grouped lists
- **Focus areas:** four working instruments, including a radar and an oscilloscope
- **Contact:** slide to transmit, or copy the email address

It works on phones, tablets and desktops, can be used with only a keyboard, and has a calm version for people who turn animations off.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5183/

To make the finished version, which goes in the `dist` folder:

```
npm run build
```

## Change the content

| To change | Edit |
|---|---|
| Any wording on the site | `src/content.ts` |
| The resume | Replace `public/Prem-Kumar-K-Resume.pdf`, keeping the same file name |
| Colours, sizes and layout | `src/styles.css` |

The `art` folder holds the code and pictures for the 3D objects. It is not part of the published site.

## Built with

React, TypeScript, Vite, GSAP, Lenis and three.js. Fonts: Sarabun, Dosis and Barlow Condensed.
