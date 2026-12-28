// The invented world: what ten years of projects are called in SAP, by profit centre.
// "name~budget in millions" with an optional "~25" (not before FY 24-25) or "~=21" (only in FY 20-21). SAP cuts a name at 40 letters.
export const CENTRES = {
  1010: { name: "Facilities Northbridge", site: "Northbridge", list: `
    Lecture Hall 1 seating~4.2|Lecture Hall 3 air conditioning~5.1|Lecture Hall 5 projectors~2.4|Main gate barriers and booth~1.3|Rain water drains, north side~3.7|Admin block roof waterproofing~2.9
    Block A lift replacement~8.6|Block B window replacement~6.4|Fire alarm, Blocks A and B~7.3|Water filter plant, main campus~3.2|Car park paving, phase 1~5.5|Car park paving, phase 2~4.8|Generator 250 kVA~11.5
    Street lights along the ring road~2.1|Prayer hall carpet and ablution area~1.9|Meeting rooms, second floor~1.6|Stair handrails and ramps~1.2|Toilets, Block A, all floors~4.4|LED lights, corridors~1.1|Staff room furniture~0.7
    Auditorium stage lights and curtains~3.6|Sewage pump, north side~1.8|Repainting of Block B~2.6|Garden wells and irrigation~1.5|Canteen kitchen ventilation~2.2|Power factor panel~1.4|Lightning protection, main campus~0.9|Signposts for visitors~0.5|Rooftop water tanks~1.7
    Block C entrance ramp~0.6|Lecture Hall 2 boards and lights~1.2|Transformer 630 kVA~8.8|Kitchen gas line, main canteen~0.8|Admin block meeting rooms~2.3|Main campus path lights~1.6|Block D, two seminar rooms~6.7|Lost and found, post room~0.4` },
  1015: { name: "School of Business, Northbridge", site: "Northbridge", list: `
    Trading room with market screens~6.9~22|Case study rooms, 2 tiers~5.8|Faculty offices, third floor~3.3|Seminar chairs, 120~1.4|Executive classroom~4.1|Student help desk~0.6|Video interview booths~1.1~22|Department printers~0.4|Discussion tables~0.8|Reception and waiting area~1.2|Statistics software, 80 seats~1.9~21|Air conditioning, 4 rooms~2.8|Alumni room~1.1` },
  1018: { name: "School of Law, Northbridge", site: "Northbridge", list: `
    Practice courtroom~4.9|Law reading room~2.7|Books and law reports 2023~1.6~=24|Legal aid clinic furniture~0.9|Recording system for the practice courtroom~1.3~22|Faculty desks~0.7` },
  1020: { name: "IT Services", site: "Northbridge", list: `
    Wi-Fi access points, phase 1~7.4~19|Wi-Fi access points, phase 2~6.8~22|Server racks and cooling~5.2|Backup storage 200 TB~4.6~21|Data centre fire suppression~3.9|Fibre ring between buildings~9.8|Student e-mail licences~2.2~19|Virtual desktop pilot~3.1~23
    UPS for the server room~2.8|Video meeting rooms, 6 sites~4.3~=21|Learning platform servers~3.4~=21|IP telephones, 180~2.7|Computer lab refresh, 60 seats~6.2|Laptops for lecturers, 90~11.9~21|Network monitoring tools~1.2~20|Portal security review~0.9~23
    Door access cards, server rooms~0.6|Switches for the admin block~1.8|Exam server cluster~2.6~22|Digital signage, 14 screens~1.7~23|Cabling, Blocks C and D~3.3|Helpdesk software~0.8~22|Thin clients for the registry~1.5|Wi-Fi in the hostels~5.9~20|Spare parts for the old core~1.1~24|Password and sign-in system~2.4~22|Printers on every floor, 30~2.6` },
  1030: { name: "University Library", site: "Northbridge", list: `
    Reading room chairs, 200~2.3|Book scanners~1.4~20|Compact shelving, basement~5.7|Air conditioning, reading hall~6.1|E-book collection 2024~3.8~=25|Journals archive, digitised~2.9~23|Security gates~1.6|Study lamps and sockets~0.7|Book lift~1.9|Rare books room, climate control~2.4
    Self-issue machines, pilot~1.8~22|Newspaper corner~0.3|Noise curtains~0.5|Returns box and trolley~0.2|Library catalogue software~2.1|Reading benches in the garden~0.4|Children of staff reading corner~0.3|Carpet, second floor~1.3|Thesis store~0.6` },
  1040: { name: "Lakeside Campus Administration", site: "Lakeside", list: `
    Campus road resurfacing~8.4|Boundary wall, east side~6.6|Bus shelter and parking~1.8|Water well and pump house~4.7|Solar panels on the library~9.2~22|Classroom furniture, Block 2~3.1|Classroom furniture, Block 3~3.4|Guard room and gate~1.1|Air conditioning, Blocks 1 and 2~7.5
    Faculty housing repairs~5.3|Volleyball and badminton courts~2.6|Dispensary, first aid room~0.8|Main hall sound system~1.9|Generator shed~1.3|Rain shelter walkways~2.8|Lab gas store~0.9|Septic tank and drains~2.4|Roof of the workshop~3.6
    Street lights, solar~2.2~22|Campus shop counters~0.5|Fire hydrants~3.9|Classroom projectors, 24~4.1|Tree planting and irrigation~0.7|Toilets, Block 1~2.9|Nursery for staff children~3.2
    Footbridge over the canal~4.9|Classroom fans, 110~0.8|Block 2 staircase repair~1.5|Lift for Block 3~7.6|Main switchboard~3.3|Teachers' room lockers~0.4|Water coolers, 9~0.6|Football goals and nets~0.3` },
  1045: { name: "School of Engineering, Lakeside", site: "Lakeside", list: `
    CNC milling machine~12.6|Materials testing lab~9.4|Concrete lab moulds and press~5.9|Electronics benches, 24~4.8|3D printers, 6~2.1~20|Wind tunnel repair~1.7|Robotics kits~1.9~22|Welding workshop extraction~3.3|Hydraulics channel~6.8|Surveying instruments~2.7
    Power systems trainer~7.7|Drawing hall tables~1.5|Thermal lab boiler~4.4|Oscilloscopes, 30~3.6|Solar test bench~1.4~22|Student project store~0.6|Workshop safety guards~0.5|Fuel cell trainer~3.8~23|Overhead crane, 2 t~4.2|Formula student garage~1.8~22` },
  1050: { name: "Eastgate Campus Administration", site: "Eastgate", list: `
    Block 1 roof repair~4.6|Block 2, two new classrooms~9.7|Student lounge~2.8|Air coolers, examination hall~1.6|Water filter plant~2.4|Library corner, ground floor~3.5|Main gate and fence~2.2|Computer Lab 1~8.1|Generator 150 kVA~7.2|Classroom paint and lights~1.9
    Parking lines and speed bumps~0.4|Fire escape stairs~5.4|Camera system, phase 1~3.8|Staff kitchen~0.6|Prayer room~1.7|Meeting room table and screen~0.9|Lawn and benches~0.7|Rain gutters~0.8|Classroom doors, 38~1.3|Records room shelving~1.1|Toilets, second floor~2.6|Notice boards and signs~0.3|Rooms for visiting faculty~3.4|Classroom projectors, 12~2.1|Solar street lights~1.4~22|Cafeteria chairs and tables~1.2|Lift for Block 2~7.9` },
  1055: { name: "School of Design, Eastgate", site: "Eastgate", list: `
    Design studio tables, 40~2.9|Colour printing press~6.3|Photo studio lights~1.4|Ceramics kiln~3.1|Sewing machines, 25~2.2|Fashion runway platform~0.9|Graphics workstations, 30~7.6~21|Exhibition walls~1.2|Dark room to print room~1.6|Laser cutter~4.5~22|Fabric store~0.5` },
  1060: { name: "Westfield School of Sciences", site: "Westfield", list: `
    Chemistry lab fume extraction~7.9|Biology lab microscopes, 20~5.6|Physics lab optics benches~4.3|Animal house renovation~6.7|Gas lines, second floor~2.8|Cold room 4 degrees~3.4|Genetics lab, PCR machines~8.8|Autoclaves, 2~3.7|Emergency showers and eye wash~0.9
    Chemical store ventilation~2.3|Deionised water plant~2.6|Greenhouse heating~1.3|Lecture hall seats, 160~3.2|Spectrophotometers, 3~4.9|Lab stools, 220~1.4|Roof insulation~3.8|Safety cabinets, 4~5.1|Field station vehicles~9.9
    Herbarium cupboards~1.1|Faculty offices, east wing~2.7|Sports pavilion repair~1.9|Water tank, 50,000 l~1.6|Waste acid neutraliser~1.2|Balance room tables~0.4|Generator 100 kVA~5.3|Weather station~0.8|Tissue culture room~4.1|Entrance hall and signs~1.3|Bird and insect cabinets~0.6` },
  1065: { name: "Language Centre, Lakeside and Eastgate", site: null, list: `
    Language lab headsets~0.9|Listening booths, 16~2.1|Test centre partitions~1.3|Recording room~1.7~21|Course books, three levels~0.6|Interactive boards, 4~2.8~20` },
  1070: { name: "Student Affairs", site: "Hostels", list: `
    Hostel A beds and lockers~5.2|Hostel A water heaters~2.9|Hostel B common room~1.8|Hostel B rewiring~6.4|Hostel C fire doors~2.7|Hostel D kitchen~4.1|Laundry machines, first set~2.3|Sports kit store~0.5|Indoor games hall~3.6|Study rooms, Hostel A~1.9
    Football ground levelling~4.8|Student clinic beds~0.8|Hostel fence and lights~2.4|Water coolers, 18~1.2|Mess hall tables~1.6|Hostel B roof~3.9|Bicycle stands~0.3|Career office~0.9|Student society rooms~1.4|Hostel C paint~1.5|Wardens' flats~5.7|Hostel A lift~7.8|Insect screens~0.6|Hostel D beds and lockers~4.4|Hostel B study tables~0.9|Hostel kitchen cold store~2.2|Night porter's rooms~0.7|Basketball court~2.7|Hostel C mattresses~1.1` },
  1090: { name: null, site: null, list: `
    Optical mark readers, 2~1.9|Printing of answer books~2.4|Strong room door~0.7|Exam centre partitions~1.1|Question bank software~1.6~22` },
  2010: { name: "Hillview Medical College", site: "Hillview", list: `
    Anatomy dissection tables, 12~8.3|Physiology lab recorders~5.4|Histology slides, 400 sets~1.7|Lecture theatre 1, seats~4.6|Lecture theatre 2, sound~1.8|Cadaver cooling unit~6.9|Student common room~1.4|Biochemistry analysers~7.1|Museum lights and jars~0.9
    College bus~12.4|Air conditioning, first floor~5.8|Water softener~1.3|Library furniture~2.5|Pharmacology lab benches~3.9|Skills training manikins, first set~4.2|Demo rooms, 4~3.3|Roof tanks and pipes~1.6|Forensic lab instruments~2.8
    Community medicine field kits~0.7|Generator 200 kVA~9.6|Fire alarm, college block~4.7|Girls' common room~1.2|Examination cubicles, 20~2.1|Teaching microscopes, 40~8.9|Lift for the college block~8.2|Record room racks~0.6|Lecture theatre 3, new build~18.4|Faculty offices, 14~4.4|Examination hall chairs~1.9|College canteen~3.6|Emergency lights~0.7|Parking for college buses~1.4` },
  2020: { name: "Hillview Dental College", site: "Hillview", list: `
    Phantom head simulators, 20~14.8|Dental chairs, first six~9.1|Prosthetics lab casting unit~3.5|Oral surgery instruments~2.7|Panoramic X-ray~7.4|Dental materials store~0.8|Curing lights and handpieces~1.6|Waiting area, dental clinic~1.3|Orthodontics cameras~1.1
    Suction line repair~0.9|Sterilisation trays~0.5|Lab air compressor~2.2|Endodontic microscopes~6.6~22|Teaching clinic partitions~1.9|Digital scanners for crowns~4.8~24|Dental records cupboards~0.4|Amalgam separators~0.9` },
  2030: { name: "Hillview School of Nursing", site: "Hillview", list: `
    Nursing arts lab~4.4|Ward beds for training, 8~2.6|Midwifery models~1.9|Classroom furniture~1.5|Uniform store~0.3|Patient lifting trainers~2.3|Nurses' hostel repairs~4.9|Lecture room screens~1.2|Training pharmacy trolley set~0.4|Library books 2022~0.8~=23` },
  3010: { name: "Riverside Teaching Hospital", site: "Riverside Hospital", list: `
    Operating table, theatre 3~9.7|Ventilators, 6~21.5~=21|Oxygen plant, 40 beds~28.4~=21|CT scanner, 32 slices~86.0|ICU beds, 10~13.2|Emergency ward partitions~3.7|Hospital lift, east wing~8.9|Ambulance~14.6|Laundry trolleys and bins~0.7|Ward toilets, floor 2~4.2
    Blood bank refrigerators~5.5|Anaesthesia machines, 2~17.8|Kitchen steam boilers~6.1|Mortuary cooling~4.6|Labour room beds~3.9|Neonatal incubators, 4~11.3|Dialysis machines, 5~24.7|Dialysis water plant~5.2|Hospital roof waterproofing~4.8|Nurse stations, floors 1 to 3~3.1
    Pharmacy shelving~1.8|Central sterile supply~19.6|OPD token system~1.4~20|Patient warming units~2.3|Fire pumps~5.9|Medical gas manifold~8.3|Hospital generator 500 kVA~32.0|Doctors' rest rooms~1.6|Staff lockers~0.6|Ward curtains, floor 1~0.8
    Endoscopy tower~22.3|Physiotherapy room~2.9|Infusion pumps, 40~6.8|Waste incinerator~9.4|Waiting hall fans and lights~0.9|Orthopaedic drill set~4.1|Wheelchairs and stretchers~1.3|Electronic patient records~12.8~23
    Operating table, theatre 5~10.4|Defibrillators, 8~5.7|Ward beds, 40~7.9|Children's ward play corner~0.4|Emergency ward trolleys~1.9|Hospital signs, two languages~0.8|Theatre changing rooms~2.1|Bedside lockers, 90~1.3|Heart ultrasound~14.2|Isolation rooms, 4~8.6~=21|Hospital kitchen floor~1.7` },
  3020: { name: "Riverside Diagnostics Centre", site: "Riverside Hospital", list: `
    Haematology analyser~7.9|Digital X-ray room~18.6|Mammography unit~23.5|Lab benches and sinks~2.8|Ultrasound, 2 machines~11.7|Sample collection booths~1.1|Image archive servers~5.6~22|Microbiology incubators~2.2|Report printers~0.4|Air handling, lab floor~6.3|Centrifuges, 4~2.6|Lead doors, X-ray rooms~1.2` },
  4010: { name: null, site: null, list: `
    Community health van~8.7|Rural clinic furniture~1.8|Vaccine refrigerators, 6~2.9~=22|Mobile dental unit~7.3|Water project, 3 villages~4.4` },
  "0010": { name: "Central Office Administration", site: "Central Office", list: `
    Board room table and screens~3.4|Finance records store~1.9|Office floor 4 partitions~4.8|Office floor 4 air conditioning~3.6|Central stores racking~5.1|Vehicle tracking units~1.1~21|Document scanning, 10 years~2.7~22|Reception desk~0.5|Lift repair, head office~2.3|SAP licences, 25 users~9.8
    Payroll printers~0.3|Safe and strong cupboard~0.4|Office chairs, 90~1.7|Fire drill equipment~0.6|Standby generator, head office~4.4|Office paint, floors 1 to 3~1.4|Meeting pods, 4~2.2~24|Archive dehumidifiers~0.7|Guard cabins, 3 sites~0.9|Audit software~1.6~23|Head office roof~2.6|Water dispensers~0.2|Project office screens~0.7~23` },
};
export const PROFIT_CENTRES = Object.fromEntries(Object.entries(CENTRES).filter(([, c]) => c.name).map(([code, c]) => [code, c.site ? { name: c.name, site: c.site } : { name: c.name }]));
export const NAMES = Object.entries(CENTRES).flatMap(([centre, c]) => c.list.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).map((s) => { const [name, m, y] = s.split("~"); return { centre, name, budget: Number(m) * 1e6, from: y && !y.startsWith("=") ? Number(y) : 0, only: y?.startsWith("=") ? Number(y.slice(1)) : 0 }; }));
