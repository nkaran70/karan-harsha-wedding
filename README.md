# Karan & Harsha · Wedding invitation

A mobile-first Indian wedding invitation for **24–25 February 2027**. Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves this folder as it is.

## Preview

```sh
python3 -m http.server 8001
```

Then open http://localhost:8001.

## The experience

1. **The entrance.**
   - **Look:** a carved arch and a rose-draped glass pavilion (`assets/entrance.webp`). The couple walks up the steps into the pavilion, and the HK seal sits at the top, framed by two crescents of roses.
   - **Opening:** tapping makes the seal pop, then the view dives into it. Its white melts into the invitation. "Return to the entrance", at the end of the page, plays this in reverse.
2. **The opening page.**
   - **Look:** gold leaf on cotton paper.
   - **Arrivals:** a mango-leaf thoranam drops in, and strings of beads and bells fall and sway. The Balaji symbols and names fade in, and the gold Tirumala vimana rises. Petals fall.
3. **Scrolling.** Each section reveals as it arrives.
   - **Two traditions:** inside a flowering arch, with camels walking in.
   - **The celebrations:** a timeline with a pearl that travels down the thread. Each event has its own illustration in a gilt roundel; the Haldi, Sangeet and wedding couples, and the Baraat horse's hooves, step out past the ring.
   - **The venue:** on a velvet panel, with Save the dates, Get directions and We'll be there (the RSVP; see `rsvp-setup.md`).
   - **The countdown,** the blessings, and a closing on velvet.

Reduced-motion settings are respected. Without JavaScript the entrance is skipped and everything stays readable.

## Smoothness

The page sorts devices into three rendering tiers (see the script in `index.html` and the `.t-mid` / `.t-base` rules in `styles.css`). A slow first few frames step a device down a tier. Reveals and the opening move only by transform and opacity. The embroidered pieces ship as images of their SVG drawing. Wheel and trackpad scroll natively. On touch the scroll is deliberately slower than the phone's own, so guests take in each scene: the page follows the finger at 0.82 of its travel, a flick coasts a short way and slows to a gentle stop, and a hard flick is braked smoothly back to a calm pace (the `GLIDE`, `CRUISE` and `BRAKE` values in `app.js`). It eases to rest at the top and bottom.

## Files

- `index.html`: content and structure
- `styles.css`: paper, velvet panels, layout and motion
- `art.js`: the drawn artwork and the entrance layers
- `app.js`: the entrance, reveals, timeline pearl, countdown and petals
- `rsvp.js`: the RSVP pop-up and its queue

## Credits

The entrance painting and the event illustrations come from friends of the couple; the music is a bansuri cover of "Perfect", used with clearance. The fonts are Cormorant Garamond, Pinyon Script, and Tiro Telugu / Tiro Devanagari (subset to the two greetings), all under the SIL Open Font License.

The earlier curtain version is in the git history (commit `6ec929e`).

## Still to check

Smoothness has been measured in headless Chrome with phone emulation and a slowed CPU, not on a real iPhone or Android phone.
