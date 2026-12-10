import { emptyCV, uid, type CV, type CvLang } from "./types";

/** A fictional person, used to show how the templates look when filled. */
export function sampleCV(lang: CvLang = "en"): CV {
  if (lang === "tr") return sampleTR();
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

function sampleTR(): CV {
  const cv = emptyCV();
  cv.settings.lang = "tr";
  cv.personal = {
    fullName: "Deniz Yılmaz",
    title: "Kıdemli Ürün Mühendisi",
    email: "deniz.yilmaz@example.com",
    phone: "+90 555 010 20 30",
    location: "İzmir, Türkiye",
    website: "denizyilmaz.dev",
    linkedin: "linkedin.com/in/denizyilmaz-ornek",
    photo: "",
  };
  cv.summary =
    "Milyonlarca kişinin kullandığı web uygulamaları geliştirmede 8 yıllık deneyime sahip ürün mühendisi. Performans, erişilebilirlik ve sade arayüzler konusunda uzman. Küçük ekiplerle büyük yeniden yazım projelerini, yeni özellik geliştirmeyi durdurmadan yönetti.";
  cv.experience = [
    {
      id: uid(),
      role: "Kıdemli Ürün Mühendisi",
      company: "Ege Analitik A.Ş.",
      location: "İzmir",
      start: "2021-03",
      end: "",
      current: true,
      bullets:
        "Dört kişilik ekiple raporlama panelini yeniden yazarak yüklenme süresini 6,2 sn'den 1,4 sn'ye indirdi.\nUçtan uca testleri devreye alarak ilk yılda 30'dan fazla hatayı yayından önce yakaladı.\n1.200 kurumsal müşterinin kullandığı yetkilendirme modelini tasarladı.",
    },
    {
      id: uid(),
      role: "Yazılım Mühendisi",
      company: "Martı Ticaret",
      location: "İstanbul",
      start: "2018-01",
      end: "2021-02",
      current: false,
      bullets:
        "Günde 40.000 siparişi %99,95 erişilebilirlikle işleyen ödeme akışını geliştirdi.\nGörsel işlemeyi kuyruk sistemine taşıyarak altyapı maliyetini %35 azalttı.\nÜç yeni mühendise ilk canlı projelerinde mentorluk yaptı.",
    },
    {
      id: uid(),
      role: "Web Geliştirici",
      company: "Lüme Stüdyo",
      location: "Ankara",
      start: "2016-06",
      end: "2017-12",
      current: false,
      bullets: "15 müşteri web sitesini zamanında ve bütçe dahilinde teslim etti.\nTüm stüdyonun kullandığı ortak bileşen kütüphanesini oluşturdu.",
    },
  ];
  cv.education = [
    {
      id: uid(),
      degree: "Bilgisayar Mühendisliği (Lisans)",
      school: "Ege Üniversitesi",
      location: "İzmir",
      start: "2012-09",
      end: "2016-06",
      details: "Yüksek onur derecesiyle mezun oldu. Tez: çevrimdışı çalışan web uygulamaları.",
    },
  ];
  cv.skills = [
    { id: uid(), name: "Diller", items: "TypeScript, Python, Go, SQL" },
    { id: uid(), name: "Çatılar", items: "React, Node.js, Django, Playwright" },
    { id: uid(), name: "Araçlar", items: "PostgreSQL, Docker, AWS, GitHub Actions" },
  ];
  cv.languages = [
    { id: uid(), name: "Türkçe", level: "Ana dil" },
    { id: uid(), name: "İngilizce", level: "İleri (C1)" },
    { id: uid(), name: "Almanca", level: "Orta (B1)" },
  ];
  cv.certifications = [
    { id: uid(), name: "AWS Certified Developer – Associate", issuer: "Amazon Web Services", date: "2022-05" },
  ];
  cv.projects = [
    {
      id: uid(),
      name: "Düzenli Akış",
      link: "github.com/ornek/duzenli-akis",
      date: "2023",
      bullets: "2.000 GitHub yıldızına ve 40 katkıcıya ulaşan açık kaynak RSS okuyucu.",
    },
  ];
  return cv;
}
