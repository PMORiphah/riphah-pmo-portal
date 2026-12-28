// The invented world: the people behind the projects who have no account in the portal (heads of unit, campus directors,
// the PMO team) and the titles of those who have one. Every name is made up.
export const TEAM = {
  head_pmo: { name: "Dr. Ayesha Hartley", title: "Head PMO", mail: "a.hartley" },
  manager_pmo: { name: "Usman Clarke", title: "Manager PMO", mail: "u.clarke" },
  exec_pmo: { name: "Haris Penrose", title: "Executive PMO", mail: "h.penrose" },
  po1: { name: "Sadia Merriman", title: "Projects Officer", mail: "s.merriman" },
  po2: { name: "Talha Ainsworth", title: "Projects Officer", mail: "t.ainsworth" },
  mto1: { name: "Mina Ashworth", title: "MTO PMO", mail: "m.ashworth" },
  mto2: { name: "Noor Kendall", title: "MTO PMO", mail: "n.kendall" },
};
// Head of the unit that owns the cost centre, and the director who signs for the site.
export const UNIT_HEAD = {
  "1010000": ["Engr. Saleem Thornbury", "Head of Facilities"], "1020000": ["Danish Prescott", "Head of IT Services"], "1030000": ["Amina Holbrook", "University Librarian"],
  "1040000": ["Dr. Farah Kingswell", "Campus Director, Lakeside"], "1050000": ["Dr. Waqar Millbrook", "Campus Director, Eastgate"], "1060000": ["Dr. Nighat Ravenswood", "Director, School of Sciences"],
  "1070000": ["Bilquis Harcourt", "Dean of Students"], "2010000": ["Prof. Rehan Alderton", "Dean, Hillview Medical College"], "2020000": ["Dr. Mahnoor Selwyn", "Dean, Hillview Dental College"],
  "3010000": ["Dr. Basil Fenwick", "Hospital Director"], "0010000": ["Jamil Stanhope", "Registrar"], "0020000": ["Rashid Kenworth", "Head of Investments"],
};
export const DIRECTOR = {
  Northbridge: ["Prof. Laila Winterbourne", "Campus Director, Northbridge"], Lakeside: ["Dr. Farah Kingswell", "Campus Director, Lakeside"], Hillview: ["Prof. Rehan Alderton", "Campus Director, Hillview"],
  "Riverside Hospital": ["Dr. Basil Fenwick", "Hospital Director"], Eastgate: ["Dr. Waqar Millbrook", "Campus Director, Eastgate"], Westfield: ["Dr. Nighat Ravenswood", "Campus Director, Westfield"],
  "Central Office": ["Jamil Stanhope", "Registrar"], Hostels: ["Bilquis Harcourt", "Dean of Students"],
};
// Titles shown under the name (user_profiles.designation and the Google sign-in list).
export const DESIGNATION = {
  "pmo.admin": "PMO Administrator", nfairweather: "Manager Projects, Hillview", olinfield: "Manager Projects, Northbridge", hbrookes: "Manager Projects, Riverside Hospital",
  fstonebridge: "Manager Projects, Lakeside and Hostels", zkingsley: "Manager Projects, Eastgate", iashdown: "Manager Projects, IT and Central Office", mholloway: "Manager Projects, Westfield",
  bwestbrook: "Former Projects Officer", amarlowe: "Vice Chancellor", rthornton: "Director Finance", kellery: "Executive Director", swhitcombe: "Director, Planning and Development",
};
