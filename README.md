# Alex & Alphani — Interactive "Scroll into the Water" Save the Date

A lightweight, zero-dependency static Save the Date website designed for **Cloudflare Pages** (free tier) and smooth 60fps performance on desktop, mobile Safari, and mobile Chrome.

## Visual Flow
1. **Opening Reflection (`./reflecting_picture.jpg`):** Preserves the full portrait composition on both mobile and desktop (with soft dark ambient side edges on widescreen monitors so the stone ledge above and your reflection below never get cropped). The top ~28.5% stays crisp and static while the lower ~71.5% shimmers with subtle live water ripples.
2. **Scroll Into a Flowing River:** Scrolling down accelerates the reflection ripples into directional river currents and flowing stream ribbons.
3. **Stock Video Hand-Off (`./river.mp4`):** Drop a muted looping `.mp4` clip into this folder named `river.mp4` and the river current will seamlessly crossfade into your video (until `river.mp4` is added, the animated sunlit teal river-to-ocean canvas plays cleanly with no errors).
4. **Deep-Water Details Reveal:** Transitions softly into your Save the Date details, live countdown, client-side **Add to Calendar (`.ics`)** download, and guest email/mailing-address form.

---

## Adding Your River Stock Video (`river.mp4`)

- **Cloudflare Pages free tier limit:** **25 MiB** per single file (unlimited bandwidth).
- **Recommended target:** **3–8 MB**, 720p or 1080p, 8–15s seamless loop, muted H.264 `.mp4`.
- Drop the file into this folder as `river.mp4` (no code changes needed — or customize the filename/speed in `config.js` under `riverVideo`).
- If your stock clip is larger than 8–10 MB, compress it with `ffmpeg`:
  ```bash
  ffmpeg -i raw-clip.mp4 -an -vf "scale='min(1280,iw)':-2" -c:v libx264 -crf 26 -preset slow -movflags +faststart river.mp4
  ```

---

## Quick Customization

Open `config.js` to update:
- **Date, time & location** (`event.isoStart`, `event.isoEnd`, display strings, and `.ics` calendar info)
- **Waterline split** (`hero.waterLineRatio`, calibrated to `0.285` for `reflecting_picture.jpg`)
- **Guest form backend** (`form.provider`: `"web3forms"`, `"google-sheets"`, or `"custom"`)

---

## Wiring the Guest Address Form (Free Options)

### Option A: Web3Forms (Email Notifications)
1. Get a free access key at [web3forms.com](https://web3forms.com).
2. In `config.js`, set:
   ```js
   form: {
     provider: "web3forms",
     web3formsAccessKey: "YOUR-ACCESS-KEY-HERE",
     subject: "Save the Date — Alex & Alphani Guest Address",
   }
   ```

### Option B: Google Sheets Apps Script (Saves Directly to a Sheet)
1. Create a Google Sheet with Row 1 headers:
   `Submitted At | Name | Email | Street | Apt | City | State | Postal | Country | Full Address | Note`
2. Open **Extensions → Apps Script**, paste the code below, and click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*):
   ```javascript
   function doPost(e) {
     const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
     const data = JSON.parse(e.postData.contents);
     sheet.appendRow([
       data.submittedAt || new Date().toISOString(),
       data.name || "",
       data.email || "",
       data.street || "",
       data.apt || "",
       data.city || "",
       data.state || "",
       data.postal || "",
       data.country || "",
       data.fullAddress || "",
       data.note || "",
     ]);
     return ContentService.createTextOutput(
       JSON.stringify({ status: "ok" })
     ).setMimeType(ContentService.MimeType.JSON);
   }
   ```
3. Paste the deployed Web App URL into `config.js` with `provider: "google-sheets"`.

---

## Preview Locally & Deploy to Cloudflare Pages

**Local preview:**
```bash
python3 -m http.server 8765 --directory /Users/alexanderng/.gemini/antigravity/scratch/ocean-save-the-date
```
Then open `http://localhost:8765`.

**Cloudflare Pages (Free Tier):**
- **Direct Upload:** Cloudflare Dashboard → **Workers & Pages → Create → Pages → Upload assets** → drag and drop this entire folder.
- **Git Integration:** Push to GitHub/GitLab, leave **Build command** blank, and set **Build output directory** to `/`.
