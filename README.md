# Diana Gula | Student Portfolio

This portfolio uses HTML, CSS, and vanilla JavaScript with a Fresh Mint Green and Sage White theme. It opens directly to the homepage and uses relative asset paths so you can host it at a domain root or under a repository name.

## Run it locally

1. In VS Code, choose **File → Open Folder** and select the folder containing `index.html`.
2. Install the [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer).
3. In the VS Code Explorer, right-click `index.html` and choose **Open with Live Server**. You can also select **Go Live** in the status bar.

If you have Python, you can run `python -m http.server 8000` from the project folder and open `http://localhost:8000/` in your browser.

## Project files

```text
.
├── index.html
├── diana profile.png
├── By Chapter AI Videos/        # Existing chapter videos
├── By Slide AI Videos/          # Existing slide videos
├── css/
│   └── style.css
├── js/
│   ├── portfolio-data.js
│   ├── ai-reports-data.js
│   ├── ai-reports.js
│   ├── certificates-data.js
│   ├── certificates.js
│   └── script.js
├── assets/
│   ├── favicon.svg
│   ├── fonts/
│   │   ├── dm-sans.ttf
│   │   ├── dm-sans-OFL.txt
│   │   ├── plus-jakarta-sans.ttf
│   │   └── plus-jakarta-sans-OFL.txt
│   ├── images/
│   │   ├── profile/
│   │   └── projects/
│   ├── certificates/
│   │   ├── dict/
│   │   ├── coursera/
│   │   └── thumbnails/
│   ├── documents/
│   └── reports/
│       ├── by-chapter/
│       ├── by-slide/
│       └── thumbnails/
├── README.md
└── .gitignore
```

## Add your information

Open `js/portfolio-data.js`. Replace the empty strings inside the quotation marks and add entries inside the arrays. Use forward slashes for paths and keep the capitalization consistent with your filenames.

- **Identity** — Set `person.name`, `role`, `intro`, and `email`. The navbar and footer take their initials from your name unless you set `monogram`.
- **Social links** — Add entries such as `{ label: "LinkedIn", url: "", icon: "linkedin" }` under `socials`, replacing the empty URL with a public profile link. Available icons are `github`, `linkedin`, `facebook`, and `link`.
- **Search and link previews** — Set `person.metaDescription`. Update the page title, meta description, and Open Graph tags in `index.html` too. Some search and sharing services read the initial HTML. You can replace `assets/favicon.svg` with your own favicon.

## Replace the profile photo

The hero uses the supplied transparent `diana profile.png`. To use a different official photo, place it in `assets/images/profile/` and update `person.photo` and `person.photoAlt`. A transparent PNG or WebP works well with the portrait layout.

## Add a certificate

1. Put the original PDF or image in `assets/certificates/dict/` or `assets/certificates/coursera/`, according to the issuer shown on the certificate.
2. Optionally export a full-size preview and a smaller thumbnail. Use the original proportions and colors. Put the thumbnail in `assets/certificates/thumbnails/`.
3. Add an entry to `js/certificates-data.js`. Paths start from `index.html`. Use a unique ID, the title and organization on the original, and a date in `YYYY-MM-DD` format if available.

```js
{
  id: "your-unique-certificate-id",
  title: "Your certificate title",
  category: "dict", // Use "coursera" for Coursera credentials.
  issuer: "Issuing organization",
  dateIssued: "",
  image: "",
  document: "assets/certificates/dict/your-certificate.pdf",
  thumbnail: "",
  credential: ""
}
```

Set `credential` to the official HTTPS verification link when available. Counts update from the available entries. A PDF-only entry can open in a new tab from the preview dialog. Use Live Server to check availability and downloads. For publishing, the gallery uses the curated files under `assets/certificates/`.

## Add an AI report

1. Put the file in `assets/reports/by-chapter/` or `assets/reports/by-slide/`. Put any cover image in `assets/reports/thumbnails/`.
2. Open `js/ai-reports-data.js` and add an object to the array. Set a unique `id`, the matching `category`, and a numeric `number` to control sorting. Leave `number` out for an unnumbered presentation. Use `numberLabel` if the source uses a different label, such as chapter numbers for a slide presentation.
3. Set `file` to the download path. Set `preview` if you have a separate preview file, such as a PDF export of a PowerPoint deck. Use paths relative to `index.html`.

```js
{
  id: "your-unique-report-id",
  category: "by-chapter", // Use "by-slide" for a presentation.
  number: 12,
  title: "Your actual report title",
  description: "Summarize the report in a sentence.",
  file: "assets/reports/by-chapter/your-report.pdf",
  preview: "",
  thumbnail: "",
  type: "PDF"
}
```

Select **Play video** on an MP4 or WebM card to start playback directly in the gallery. Images, PDF, and HTML open in the preview dialog. PDF support depends on the viewer’s browser. HTML previews use an isolated frame. Word and PowerPoint files have download links and can use a separate PDF preview. The original videos remain in the two top-level video folders, and the catalog points to those paths.

Use Live Server or another static server to test file availability, downloads, and previews. The navigation links `#reports-by-chapter` and `#reports-by-slide` open their respective categories directly.

## Add a résumé

Place your PDF in `assets/documents/`. Set `resume.file` to its relative path, such as `assets/documents/resume.pdf`, and fill in `resume.summary`. Set `resume.preview` to `true` to show a separate browser preview link. Test this with Live Server or another static web server so the browser can validate the file before showing the download buttons.

## Connect GitHub

Set `github.username` to your public GitHub username to show a GitHub profile link. You can also add the profile link manually under `socials`.

## Enable the contact form

Set `contact.endpoint` to a public HTTPS form service or server endpoint. It must accept a JSON POST containing `name`, `email`, `subject`, and `message`, allow requests from the portfolio’s origin through CORS, and send a successful 2xx response only after accepting the submission. Use a server or form provider to store secrets and handle message delivery. With the endpoint empty, the page explains that delivery is unavailable and disables the send button.

## Publish to GitHub Pages

1. Create a new GitHub repository for this portfolio.
2. Upload the project files to the repository root, keeping `index.html`, `diana profile.png`, and both existing video folders at their current relative paths.
3. Open the repository’s **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select the branch containing your files, choose **/(root)**, and save.
4. Open the published URL from the Pages settings and check the homepage, links, and any configured photo, certificate previews, résumé, and contact form.

See [GitHub’s Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
