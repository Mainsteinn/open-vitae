import { emptyCV, uid, type CV } from "./types";

/** A fictional person, used to show how the templates look when filled. */
export function sampleCV(): CV {
  const cv = emptyCV();
  cv.personal = {
    fullName: "Alex Morgan",
    title: "Senior Product Engineer",
    email: "alex.morgan@example.com",
    phone: "+1 555 010 2030",
    location: "Berlin, Germany",
    website: "alexmorgan.dev",
    linkedin: "linkedin.com/in/alexmorgan-example",
    photo: "",
  };
  cv.summary =
    "Product engineer with 8 years of experience building web applications used by millions. Comfortable across the stack, with a focus on performance, accessibility and clear interfaces. Has led small teams through rewrites without stopping feature work.";
  cv.experience = [
    {
      id: uid(),
      role: "Senior Product Engineer",
      company: "Northwind Analytics",
      location: "Berlin",
      start: "2021-03",
      end: "",
      current: true,
      bullets:
        "Led a team of four to rebuild the reporting dashboard, cutting load time from 6.2 s to 1.4 s.\nIntroduced end-to-end tests that caught 30+ regressions before release in the first year.\nDesigned a permissions model now used by 1,200 enterprise customers.",
    },
    {
      id: uid(),
      role: "Software Engineer",
      company: "Bluebird Commerce",
      location: "Amsterdam",
      start: "2018-01",
      end: "2021-02",
      current: false,
      bullets:
        "Built the checkout flow serving 40,000 orders a day with 99.95% availability.\nMoved image processing to a queue, saving 35% on infrastructure costs.\nMentored three junior engineers through their first production launches.",
    },
    {
      id: uid(),
      role: "Junior Web Developer",
      company: "Studio Lumen",
      location: "Lisbon",
      start: "2016-06",
      end: "2017-12",
      current: false,
      bullets: "Delivered 15 client websites on time and within budget.\nCreated a shared component library adopted by the whole studio.",
    },
  ];
  cv.education = [
    {
      id: uid(),
      degree: "B.Sc. Computer Science",
      school: "University of Lisbon",
      location: "Lisbon",
      start: "2012-09",
      end: "2016-06",
      details: "Graduated with honours. Thesis on offline-first web applications.",
    },
  ];
  cv.skills = [
    { id: uid(), name: "Languages", items: "TypeScript, Python, Go, SQL" },
    { id: uid(), name: "Frameworks", items: "React, Node.js, Django, Playwright" },
    { id: uid(), name: "Tools", items: "PostgreSQL, Docker, AWS, GitHub Actions" },
  ];
  cv.languages = [
    { id: uid(), name: "English", level: "Native" },
    { id: uid(), name: "German", level: "Professional (C1)" },
    { id: uid(), name: "Portuguese", level: "Conversational (B1)" },
  ];
  cv.certifications = [
    { id: uid(), name: "AWS Certified Developer – Associate", issuer: "Amazon Web Services", date: "2022-05" },
  ];
  cv.projects = [
    {
      id: uid(),
      name: "Tidy Feeds",
      link: "github.com/example/tidy-feeds",
      date: "2023",
      bullets: "Open-source RSS reader with 2,000 GitHub stars and 40 contributors.",
    },
  ];
  return cv;
}
