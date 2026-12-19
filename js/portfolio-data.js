// Replace the empty values with confirmed information. Asset paths are relative to index.html.
window.portfolioData = {
  person: {
    name: "Diana Gula",
    monogram: "DG",
    role: "Student portfolio",
    intro: "Explore my academic reports and presentations on computer networking.",
    photo: "diana profile.png",
    photoAlt: "Portrait of Diana Gula",
    email: "",
    metaDescription: "Diana Gula’s student portfolio featuring academic reports, presentations, and course certificates."
  },
  // Each entry: { label, url, icon }. Supported icons: github, linkedin, facebook, link.
  socials: [],
  github: {
    username: ""
  },
  resume: {
    summary: "",
    file: "", // Example path: assets/documents/resume.pdf
    preview: false
  },
  contact: {
    intro: "",
    endpoint: "" // A public HTTPS form endpoint accepting JSON and returning a 2xx on acceptance.
  }
};
