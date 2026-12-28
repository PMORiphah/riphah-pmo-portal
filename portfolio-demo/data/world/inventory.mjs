// The invented world: purchase-order lines as SAP's ME2J list has them. One block per project:
//   @code
//   #supplier, order date
//   SAP text | plain name | kind of item | material group | qty | unit | price in thousands | open quantity (empty = all delivered)
// The orders of a project follow its deliverables, its payments and its photos.
export const SUPPLIERS = { MED: ["104311", "MedSim Partners"], CRE: ["104211", "Crescent Medical Supplies"], HAR: ["104248", "Harbour Furniture Co."], SUM: ["104285", "Summit Electrical Works"], BRI: ["104470", "Brightline AV"],
  OAK: ["104470", "Oakridge Interiors"], CLE: ["104322", "Clearview AV Solutions"], SIL: ["104433", "Silverline Networks"], BLU: ["104174", "Bluegate Technologies"], GRE: ["104359", "Greenfield Solar Systems"],
  APE: ["104137", "Apex Engineering Services"], NOR: ["104100", "Northwind Builders"], PIN: ["104507", "Pinnacle Safety Systems"], MER: ["104396", "Meridian Lab Equipment"], KES: ["104544", "Kestrel Office Supplies"], LUM: ["104581", "Lumen Lighting House"] };
SUPPLIERS.BRI[0] = "104618";
// Material group → class of the Inventory page (setting inventory_asset_classes)
export const GROUPS = { "Medical equipment": "equipment", "Teaching models": "equipment", "Laboratory equipment": "equipment", "Audio visual": "equipment", "IT hardware": "equipment", "Network equipment": "equipment", Furniture: "equipment",
  "Security systems": "equipment", "Solar equipment": "equipment", "Air conditioning": "equipment", "Power equipment": "equipment", "Fire safety": "equipment", "Electrical materials": "building", "Sanitary ware": "building",
  "Civil materials": "building", Finishes: "building", "Doors and glazing": "building", Lighting: "building", "Small supplies": "consumable", "Lab consumables": "consumable", Stationery: "consumable" };
export const NAME_RULES = [{ class: "consumable", pattern: "\\b(cable ties|connectors?|batter(y|ies)|labels?|patch cords?)\\b" }, { class: "equipment", pattern: "\\bwater heater|geyser|circulation pump\\b" }];
const LINES = `
@ET.272010-05
#MED,2026-09-11
SIMULATOR ADULT HI-FI WRLS|High-fidelity adult patient simulator|Patient simulator|Teaching models|2|NOS|9850|2
SIMULATOR PAED HI-FI|Paediatric patient simulator|Patient simulator|Teaching models|1|NOS|7400|1
#MED,2026-08-19
TRAINER IV/INJ ARM ADLT|IV and injection training arm|Skills trainer|Teaching models|12|NOS|185|
TRAINER AIRWAY MGMT HEAD|Airway management training head|Skills trainer|Teaching models|6|NOS|310|
SKIN+VEIN SET REPL F/ TRAINER|Replacement skins and veins for the training arms|Spare part|Lab consumables|24|SET|7.5|10
#HAR,2026-08-21
BED HOSP 3-FUNC ELEC|Electric hospital bed, three functions|Hospital bed|Medical equipment|10|NOS|365|
MATTRESS FOAM PU COVER|Hospital mattress with washable cover|Mattress|Medical equipment|10|NOS|55|
TROLLEY MEDICINE 5-DRWR|Medicine trolley, five drawers|Trolley|Furniture|5|NOS|148|
CABINET STRG GLASS 1.8M|Glass-door storage cabinet|Cabinet|Furniture|9|NOS|96|
TBL OVERBED H/ADJ|Overbed table, height adjustable|Table|Furniture|10|NOS|38|
WORKTOP SS 304 2.4M|Stainless steel worktop with sink|Worktop|Furniture|6|NOS|264|
#SUM,2026-08-28
GAS OUTLET O2/VAC/AIR 3-WAY|Bedhead gas outlet: oxygen, vacuum and air|Medical gas outlet|Medical equipment|10|NOS|142|4
PIPE CU 15MM MED GRD|Copper pipe for medical gas|Pipe|Civil materials|320|M|4.2|90
CBL FRLS 3C 4SQMM|Flame-retardant power cable|Cable|Electrical materials|850|M|1.1|
MED GAS INST+TEST|Installation and testing of the medical gas lines|Installation|Services|1|JOB|1450|1
#BRI,2026-09-18
CAM PTZ 4K CEIL|Ceiling camera, 4K, turns and zooms|Camera|Audio visual|6|NOS|385|6
REC SRV 48TB DEBRIEF|Recording server for the debriefing room|Server|IT hardware|1|NOS|1980|1
DISP 86IN 4K|86-inch wall display|Display|Audio visual|2|NOS|815|2
MIC CEIL ARRAY|Ceiling microphone|Microphone|Audio visual|4|NOS|172|4
@EU.271030-02
#OAK,2026-07-30
POD STUDY 4-SEAT ACST|Acoustic study pod for four people|Study pod|Furniture|12|NOS|1150|
PANEL ACST PET 24MM|Acoustic wall panel|Acoustic panel|Finishes|140|NOS|6.8|
SOFA MOD 3-ST FABRIC|Three-seat lounge sofa|Sofa|Furniture|8|NOS|145|
TBL READING OAK 2.4M|Reading table, oak, eight seats|Table|Furniture|9|NOS|118|
CHAIR READING UPH|Upholstered reading chair|Chair|Furniture|72|NOS|18.5|
#CLE,2026-08-06
DISP INTRACTV 75IN|75-inch interactive screen|Display|Audio visual|6|NOS|560|
MNT WALL HD 75IN|Wall mount for the 75-inch screens|Mount|Audio visual|6|NOS|38|
ADPTR WRLS PRES|Wireless presentation adapter|Adapter|Audio visual|6|NOS|42|
#BLU,2026-09-24
KIOSK SELF-SVC BOOK|Self-service book kiosk|Kiosk|IT hardware|1|NOS|2350|1
BOOTH ACST 1-PERS|Quiet booth for one person|Booth|Furniture|5|NOS|470|5
#SUM,2026-09-21
DB 3PH 48-WAY|Electrical distribution board|Distribution board|Electrical materials|1|SET|640|1
FLR BOX 4-MOD|Floor box with power and data sockets|Floor box|Electrical materials|84|NOS|14.5|84
CBL CAT6A F/UTP|Network cable, category 6A|Cable|Electrical materials|4200|M|0.21|1400
LED LIN DIM 40W|Dimmable ceiling light|Light|Lighting|110|NOS|11.5|60
TRAY CBL GI 300MM|Cable tray above the ceiling|Cable tray|Electrical materials|260|M|2|
@EU.271020-04
#SIL,2026-07-31
SW CORE 48P 100G|Core network switch|Network switch|Network equipment|2|NOS|5600|
SW DIST 48P 25G|Distribution switch|Network switch|Network equipment|10|NOS|600|
#SIL,2026-08-27
PATCH CORD OM4 LC-LC 3M|Fibre patch cord, 3 metres|Patch cord|Network equipment|120|NOS|2.4|
LABEL CBL WRAP|Cable labels|Labels|Small supplies|2000|NOS|0.02|
#SIL,2026-10-05
SVC MIGR+CUTOVER 10 BLDG|Installation and cut-over of ten buildings|Installation|Services|10|BLD|130|7
@ET.273010-05
#CRE,2026-09-04
MON PT BEDSIDE 12IN MOD|Bedside patient monitor|Patient monitor|Medical equipment|12|NOS|1450|10
STATION CNTRL 16-BED|Central monitoring station|Monitoring station|Medical equipment|1|SET|3850|1
MNT WALL MON ARM|Wall arm for the bedside monitors|Mount|Medical equipment|12|NOS|46|6
SENSOR SPO2 REUSE ADLT|Finger sensor for oxygen reading|Sensor|Lab consumables|24|NOS|18.5|12
CUFF NIBP ADLT/LRG|Blood pressure cuff|Cuff|Lab consumables|36|NOS|3.9|
#BLU,2026-09-22
SVC NTWK INTGR MON/EPR|Link between the monitors and the patient record|Integration|Services|1|JOB|2600|1
SW ACCESS 24P POE|Network switch for the ICU|Network switch|Network equipment|2|NOS|310|
@EU.271040-05
#GRE,2026-09-08
PV MOD 550WP MONO|Solar panel, 550 watts|Solar panel|Solar equipment|300|NOS|42|
INV STRING 50KW 3PH|Solar inverter, 50 kilowatts|Inverter|Solar equipment|2|NOS|2850|2
CONN MC4 PAIR|Solar panel connectors|Connector|Small supplies|320|SET|0.65|
CBL DC SOLAR 6SQMM|Solar power cable|Cable|Electrical materials|2600|M|0.38|1300
#APE,2026-09-16
STRUCT MTG GI ELEV|Raised steel frame for the panels|Mounting frame|Solar equipment|150|SET|15.5|60
BALLAST BLK CONC 40KG|Concrete ballast block|Ballast|Civil materials|420|NOS|0.95|180
@EU.271070-05
#OAK,2026-07-21
WC WALL HUNG C/W CIST|Wall-hung toilet with cistern|Toilet|Sanitary ware|24|NOS|46|
BASIN C/TOP 500MM|Countertop wash basin|Basin|Sanitary ware|24|NOS|21.5|
SHOWER SET THERMO|Shower set with temperature control|Shower|Sanitary ware|24|NOS|38|
MIXER BASIN SENSOR|Touch-free basin tap|Tap|Sanitary ware|24|NOS|26.6|
#NOR,2026-07-24
TILE PORC 600X600 R11|Non-slip floor tile|Floor tile|Finishes|420|SQM|2.4|60
TILE WALL 300X600|Wall tile|Wall tile|Finishes|380|SQM|1.95|40
PIPE PPR PN20 32MM|Hot and cold water pipe|Pipe|Civil materials|740|M|0.62|
WATERPROOF MEMBR LIQ|Liquid waterproofing for wet rooms|Waterproofing|Civil materials|90|PAIL|9.8|
WKS PLUMB+DRAIN BLK C|Plumbing and drainage works, block C|Plumbing works|Services|1|JOB|980|
#NOR,2026-08-19
GEYSER ELEC 80L|Electric water heater, 80 litres|Water heater|Sanitary ware|12|NOS|130|
FAN EXH 12IN DUCT|Extractor fan|Fan|Electrical materials|18|NOS|9.5|
PART PHENOLIC CUB|Cubicle partition|Partition|Doors and glazing|24|NOS|34|4
@EU.271050-05
#HAR,2026-08-14
DESK EXAM 600X450 FLD|Folding examination desk|Desk|Furniture|240|NOS|17.5|60
CHAIR EXAM STACK|Stacking examination chair|Chair|Furniture|240|NOS|6.5|
PODIUM INVIG|Invigilator's podium|Podium|Furniture|4|NOS|85|
#KES,2026-09-15
SVC DEL+ASSY EXAM HALL|Delivery and assembly|Assembly|Services|1|JOB|140|1
@ET.272020-02
#CRE,2026-09-01
CHAIR DENTAL UNIT ELEC|Dental chair with instrument unit|Dental chair|Medical equipment|8|NOS|1450|7
STOOL OPRTR SADDLE|Dentist's stool|Stool|Furniture|16|NOS|18|
#APE,2026-10-06
CMPRSR OILFREE 8-CHR|Oil-free compressor for eight chairs|Compressor|Medical equipment|1|SET|980|1
SUCTION CNTRL WET|Central suction plant|Suction plant|Medical equipment|1|SET|670|1
SVC INST DENTAL PLUMB|Removal of the old chairs, plumbing and installation|Installation|Services|1|JOB|812|1
@ET.270010-03
#HAR,2026-09-16
SEAT WAITING 4-ST BEAM|Waiting area seat|Seating|Furniture|40|NOS|32|
#OAK,2026-09-18
CNTR FRONT 6.5M CORIAN|Admissions counter, 6.5 metres|Counter|Furniture|1|NOS|1240|1
WKSTN 4-PERS 1200|Workstation for four|Workstation|Furniture|2|SET|430|2
SCRN GLASS CNTR|Glass screen for the counter|Glass screen|Doors and glazing|5|NOS|50|5
#OAK,2026-10-08
VINYL FLR LVT 5MM|Vinyl plank floor|Flooring|Finishes|210|SQM|3.4|210
LED PNL 60X60 40W|Ceiling light panel|Light|Lighting|42|NOS|6.2|42
@EU.271040-06
#PIN,2026-08-12
CAM IP DOME 4MP|Dome camera, indoors|Security camera|Security systems|30|NOS|32|
CAM IP BULLET 8MP IR|Outdoor camera with night vision|Security camera|Security systems|16|NOS|56|
NVR 64CH 80TB|Video recorder for 64 cameras|Recorder|Security systems|1|NOS|690|
MAST GI 6M C/W BASE|Camera mast, 6 metres|Mast|Security systems|4|NOS|118|2
#PIN,2026-09-23
SW POE 24P OUTDR|Outdoor network switch|Network switch|Network equipment|3|NOS|185|1
CBL FO 12C ARMRD|Armoured fibre cable|Cable|Electrical materials|1400|M|0.29|500
@ET.273010-06
#CRE,2026-07-27
LIGHT OT LED 2-DOME|Operating theatre light, two domes|Theatre light|Medical equipment|5|SET|690|1
LIGHT OT MOBILE BATT|Mobile theatre light with battery|Theatre light|Medical equipment|1|NOS|290|
#APE,2026-08-25
PLATE CEIL ANCHOR OT|Ceiling anchor plate|Anchor plate|Civil materials|2|NOS|64|
SVC INST OT LIGHTS|Installation and light measurement|Installation|Services|1|JOB|240|1
@EU.271060-06
#HAR,2026-07-14
SOFA LOUNGE 2-ST|Two-seat lounge sofa|Sofa|Furniture|8|NOS|112|
CHAIR LOUNGE H/BK|High-back lounge chair|Chair|Furniture|12|NOS|58|
TBL COFFEE ROUND 800|Round coffee table|Table|Furniture|7|NOS|26|
TBL MTG 8-SEAT|Meeting table for eight|Table|Furniture|2|NOS|164|
CHAIR MTG MESH|Mesh meeting chair|Chair|Furniture|16|NOS|24.5|
#KES,2026-07-20
KITCHENETTE UNIT 2.4M|Kitchenette with sink|Kitchen unit|Furniture|1|NOS|410|
LOCKER STAFF 12-DR|Staff lockers, twelve doors|Lockers|Furniture|2|NOS|96|
@ET.270010-04
#BLU,2026-07-08
KIOSK TCH 32IN FLR|Touch kiosk, 32 inches|Kiosk|IT hardware|2|NOS|435|
PRNTR THERMAL TICKET|Ticket printer|Printer|IT hardware|2|NOS|48|
ROLL THERMAL 80MM|Ticket paper rolls|Paper|Stationery|60|NOS|0.45|
SVC SW KIOSK CONFIG|Setting up the visitor software|Software set-up|Services|1|JOB|120|
@EU.271060-05
#MER,2026-10-13
HOOD FUME 1500MM VAV|Fume hood, 1.5 metres|Fume hood|Laboratory equipment|8|NOS|1090|7
FAN EXH PP CORR-RES|Corrosion-proof extractor fan|Fan|Laboratory equipment|8|NOS|165|7
@ET.273010-03
#CRE,2026-10-14
CAB DISP AUTO 6-DRWR|Automatic medicine cabinet|Medicine cabinet|Medical equipment|2|NOS|2850|2
@ET.270020-01
#APE,2026-07-13
CONC READYMIX 4000PSI|Ready-mixed concrete|Concrete|Civil materials|410|CUM|21.5|60
REBAR DEF GR60|Steel reinforcement|Steel|Civil materials|32|TON|268|4
WATERPROOF MEMBR HDPE|Waterproofing sheet for the basement|Waterproofing|Civil materials|1650|SQM|1.4|
WKS EXCAV+SHORING|Excavation and shoring|Civil works|Services|1|JOB|5200|
#APE,2026-09-02
PUMP SUMP 7.5HP DUTY/STBY|Drainage pump pair for the basement|Pump|Power equipment|2|SET|410|1
FAN JET CAR PARK|Ventilation fan for the car park|Fan|Air conditioning|8|NOS|245|8
WKS FITOUT BSMT RA-3|Basement works, third running bill|Civil works|Services|1|JOB|4650|1
@ET.270020-02
#SUM,2026-08-10
DB MAIN 200A|Main electrical board|Distribution board|Electrical materials|2|NOS|315|
#OAK,2026-08-24
DOOR FLUSH LAM 900|Laminated door|Door|Doors and glazing|22|NOS|28|6
PAINT EMUL INT 20L|Interior wall paint|Paint|Finishes|64|PAIL|11.5|
WKS PAINT UNIT 1-6|Painting of six units|Painting|Services|1|JOB|380|1
@EU.261040-01
#NOR,2025-11-24
FENCE MESH PVC H=2.4|Fence panel, 2.4 metres high|Fence|Civil materials|96|NOS|19.5|
POST FENCE GI 3M|Galvanised fence post|Fence post|Civil materials|98|NOS|5.4|
GATE SLDG 5M|Sliding gate, 5 metres|Gate|Doors and glazing|1|NOS|285|1
CLOSER GATE HD|Closer for the pedestrian gate|Gate closer|Doors and glazing|2|NOS|34|2
@EU.261050-02
#BLU,2026-01-12
PC AIO I5 16GB 512SSD|All-in-one computer|Computer|IT hardware|40|NOS|152|
SW ACCESS 48P 1G|Network switch for the lab|Network switch|Network equipment|2|NOS|225|
PRJCTR LASER 5000LM|Laser projector|Projector|Audio visual|1|NOS|540|
#HAR,2026-01-20
DESK COMP 2-ST|Computer desk for two|Desk|Furniture|20|NOS|46|
CHAIR STUDENT MESH|Student chair|Chair|Furniture|40|NOS|14.5|
#APE,2026-02-09
AC SPLIT 2T INV|Air conditioner, 2 tons|Air conditioner|Air conditioning|4|NOS|265|
UPS 20KVA 3PH|Battery backup, 20 kVA|Battery backup|Power equipment|1|NOS|940|
BATT SMF 12V 100AH|Battery for the backup unit|Battery|Power equipment|20|NOS|31|8
LED PNL 60X60 40W|Ceiling light panel|Light|Lighting|24|NOS|5.1|
SVC WIRING LAB 2|Power and data wiring|Electrical works|Services|1|JOB|410|
@EU.261050-05
#PIN,2026-03-02
TURNSTILE TRIPOD SS|Entrance turnstile|Turnstile|Security systems|3|NOS|520|1
READER RFID WALL|Card reader|Card reader|Security systems|10|NOS|38|2
CTRL ACCESS 4-DOOR|Door controller|Controller|Security systems|3|NOS|112|
CARD RFID PRNTBL|Printable access card|Access card|Small supplies|3000|NOS|0.18|
SVC SW ACCESS LIC 3Y|Access software, three years|Licence|Services|1|JOB|390|
@EU.261060-01
#MER,2025-09-18
BENCH LAB PHENOLIC 3M|Laboratory bench, 3 metres|Lab bench|Laboratory equipment|12|NOS|248|12
SINK LAB PP|Laboratory sink|Sink|Laboratory equipment|8|NOS|36|8
TAP LAB 3-WAY|Three-way laboratory tap|Tap|Laboratory equipment|8|NOS|21|8
STOOL LAB H/ADJ|Laboratory stool|Stool|Furniture|60|NOS|9.8|12
RACK REAGENT 2-TIER|Reagent shelf|Shelf|Laboratory equipment|12|NOS|27|12
@EU.261070-02
#APE,2026-05-22
HOOD KITCHEN SS 4M|Kitchen hood, 4 metres|Kitchen hood|Air conditioning|2|NOS|480|
FAN CENTRIF 15HP|Extraction fan|Fan|Air conditioning|1|NOS|620|
DUCT GI 22G|Air duct|Duct|Civil materials|140|SQM|4.6|
FILTER GREASE BAFFLE|Grease filter|Filter|Small supplies|16|NOS|6.5|
SUPPR KITCHEN FIRE|Fire suppression for the cooking line|Fire suppression|Fire safety|1|SET|385|1
@ET.263010-03
#CRE,2026-04-20
PNL NURSE CALL MASTER|Nurse call master panel|Nurse call|Medical equipment|4|NOS|365|2
UNIT BEDSIDE CALL|Bedside call unit|Nurse call|Medical equipment|96|NOS|21|48
LAMP CORR 3-COL|Corridor signal lamp|Signal lamp|Lighting|32|NOS|9.4|14
CBL SIGNAL 8C SHLD|Signal cable|Cable|Electrical materials|3800|M|0.14|
@ET.260010-01
#GRE,2026-06-10
INV HYB 30KW|Hybrid inverter, 30 kilowatts|Inverter|Solar equipment|1|NOS|1480|
BATT LIFEPO4 15KWH|Storage battery, 15 kWh|Battery|Solar equipment|2|NOS|690|1
PV MOD 550WP MONO|Solar panel, 550 watts|Solar panel|Solar equipment|14|NOS|41.5|
@EU.261050-04
#LUM,2025-10-29
LIGHT HIBAY LED 200W|Sports hall light|Light|Lighting|28|NOS|48|
GUARD WIRE HIBAY|Protective cage for the lights|Guard|Lighting|28|NOS|4.5|
SVC LIFT+INST HIBAY|Installation at height|Installation|Services|1|JOB|320|
@ET.262020-02
#CRE,2026-06-25
SENSOR X-RAY INTRAORAL SZ2|Digital X-ray sensor|X-ray sensor|Medical equipment|16|NOS|238|8
PC WKSTN IMAGING|Imaging workstation|Computer|IT hardware|1|NOS|210|
SLEEVE SENSOR DISP|Disposable sensor sleeves|Sleeves|Lab consumables|20|BOX|3.6|
=ET.262010-41,Teaching microscopes, second set
#MER,2025-12-03
MICROSC BINOC LED 1000X|Student microscope|Microscope|Laboratory equipment|24|NOS|126|
MICROSC TEACH 5-HEAD|Five-head teaching microscope|Microscope|Laboratory equipment|1|NOS|1120|
SLIDES GLASS 76X26|Microscope slides|Glass slides|Lab consumables|200|BOX|1.1|
OIL IMMERSION 100ML|Immersion oil|Oil|Lab consumables|30|BTL|1.9|
@=EU.261010-42,Lecture theatre seating
#HAR,2025-08-26
SEAT AUDIT TIP-UP|Tip-up lecture seat|Seating|Furniture|180|NOS|19.5|
TABLET WRITING FLD|Folding writing tablet|Writing tablet|Furniture|180|NOS|4.2|
CARPET TILE 500X500|Carpet tile|Carpet|Finishes|320|SQM|2.9|
LIGHT STEP LED|Step light|Light|Lighting|44|NOS|3.6|
SVC FLR LVL SCREED|Levelling the floor|Civil works|Services|1|JOB|260|
@=EU.261070-43,Laundry equipment, hostels
#APE,2025-10-08
WASHER IND 25KG|Industrial washing machine|Washing machine|Power equipment|4|NOS|685|
DRYER IND 25KG|Industrial tumble dryer|Dryer|Power equipment|3|NOS|590|
TBL FOLDING SS|Folding table|Table|Furniture|4|NOS|44|
PIPE GI 2IN|Water supply pipe|Pipe|Civil materials|85|M|2.1|
@=ET.263010-44,Ward beds and lockers, second floor
#CRE,2025-11-05
BED HOSP 2-FUNC MAN|Hospital bed, two functions|Hospital bed|Medical equipment|36|NOS|142|
BED HOSP 3-FUNC ELEC|Electric hospital bed, three functions|Hospital bed|Medical equipment|4|NOS|318|
LOCKER BEDSIDE ABS|Bedside locker|Locker|Furniture|36|NOS|16.5|
STAND IV SS 5-HK|Drip stand|Drip stand|Medical equipment|36|NOS|7.8|
CURTAIN TRACK+FAB|Bed curtain with track|Curtain|Finishes|36|SET|19|
@=EU.261020-45,Wi-Fi access points, two campuses
#SIL,2025-09-29
AP WIFI6E INDOOR|Wi-Fi access point|Access point|Network equipment|86|NOS|64|
CTRL WLAN VIRT LIC|Licence for the Wi-Fi controller|Licence|Network equipment|86|NOS|11.5|
CONNECTORS RJ45 CAT6|Network plugs|Connector|Small supplies|500|NOS|0.06|
BRKT CEIL AP|Ceiling bracket for the access points|Bracket|Small supplies|86|NOS|1.2|
SW ACCESS 24P POE|Network switch with power for the access points|Network switch|Network equipment|10|NOS|262|
SVC SURVEY+INST WIFI|Survey and installation|Installation|Services|1|JOB|720|
@=EU.261050-46,Generator 150 kVA, Eastgate
#SUM,2026-01-28
GENSET 150KVA CANOPY|Generator, 150 kVA|Generator|Power equipment|1|NOS|6450|
ATS PNL 250A|Automatic changeover switch|Changeover switch|Power equipment|1|NOS|585|
CBL XLPE 4C 95SQMM|Heavy power cable|Cable|Electrical materials|120|M|11.8|
TANK FUEL DAY 500L|Fuel tank, 500 litres|Fuel tank|Power equipment|1|NOS|165|
WKS FNDN GENSET|Foundation for the generator|Civil works|Services|1|JOB|240|
@=EU.261040-47,Meeting room screens, Lakeside
#CLE,2026-03-16
DISP 65IN 4K|65-inch display|Display|Audio visual|5|NOS|345|
DISP 86IN 4K|86-inch wall display|Display|Audio visual|1|NOS|698|
CHAIR MTG MESH|Mesh meeting chair|Chair|Furniture|20|NOS|19.9|
CAM CONF USB 4K|Conference camera|Camera|Audio visual|5|NOS|138|
SPKRPHONE CONF|Conference speaker and microphone|Speakerphone|Audio visual|5|NOS|74|
@=ET.260010-48,Records room, shelving and fire safety
#KES,2025-12-17
SHELV MOBILE 6-BAY|Mobile shelving, six bays|Shelving|Furniture|3|SET|420|
EXTNG CO2 5KG|Fire extinguisher, CO2|Fire extinguisher|Fire safety|8|NOS|19.5|
AC SPLIT 2T INV|Air conditioner, 2 tons|Air conditioner|Air conditioning|2|NOS|298|
DET SMOKE ADDR|Smoke detector|Smoke detector|Fire safety|14|NOS|8.2|
BOX ARCHIVE A4|Archive box|Archive box|Stationery|600|NOS|0.32|
`;
const PLANT = { 1: "2100", 2: "1100", 3: "1100", 0: "1200" };
const NOTE = {   // where the assistant's reading differs from the class the rules give
  "FAN EXH 12IN DUCT": ["equipment", "A fan is a movable asset; the rules put the whole group under building works."],
  "GATE SLDG 5M": ["equipment", "A motorised gate is usually tagged as an asset."],
  "BATT SMF 12V 100AH": ["equipment", "A backup battery is an asset with a warranty, not a small supply."],
  "SKIN+VEIN SET REPL F/ TRAINER": ["consumable", "Wear part, replaced every term."],
  "LAMP CORR 3-COL": ["equipment", "Part of the nurse call system, not room lighting."],
  "MNT WALL HD 75IN": ["equipment", "Small part of the screens; count it with them."],
};
export function buildInventory(t, { uid }) {
  const items = [], readings = [], mat = new Map(); let head = null, sup = null, date = null, po = 4500098300, pos = 0;
  const known = new Map([...t.projects.map((p) => [p.code, { p }]), ...t.past_projects.map((p) => [p.code, { past: p }])]);
  const body = LINES.trim().split("\n").map((l) => l.replace(/^@=/, "="));
  const orders = []; for (const l of body) { if (/^[@=]/.test(l)) { const [code, ...n] = l.slice(1).split(","); head = { code, name: n.join(",") }; } else if (l[0] === "#") { [sup, date] = l.slice(1).split(","); orders.push({ ...head, sup, date, lines: [] }); } else orders.at(-1).lines.push(l.split("|")); }
  orders.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  orders.forEach((o, i) => { po += 7 + (i * 13) % 29; pos = 0;
    const k = known.get(o.code) || {}, name = k.p?.name || k.past?.name || o.name, yy = o.code.slice(3, 5), centre = o.code.slice(5, 9), plant = PLANT[centre[0] === "0" ? 0 : centre[0]], store = `${plant.slice(0, 2)}0${1 + (Number(centre) % 4 || 0)}`, S = SUPPLIERS[o.sup];
    for (const [text, plain, kind, group, q, unit, price, open] of o.lines) { pos += 10; const qty = Number(q), net_price = Math.round(Number(price) * 1000), open_qty = Number(open || 0), svc = group === "Services", total = qty * net_price, id = uid("1a7e0001"), n = items.length;
      const toInv = open_qty || (o.date >= "2026-09-20" ? Math.ceil(qty / 4) : 0);
      items.push({ id, po_number: String(po), po_item: String(pos), fiscal_year: `FY ${yy - 1}-${yy}`, sap_project_code: o.code, sap_project_name: name, sap_network: String(5000300 + orders.findIndex((x) => x.code === o.code) * 3), project_id: k.p?.id || null, past_project_id: k.past?.id || null,
        po_date: o.date, po_type: svc ? "ZSRV" : "ZPRJ", purchasing_group: svc ? "P05" : "P02", supplier_code: S[0], supplier_name: S[1], material: svc ? null : mat.get(text) || (mat.set(text, `MAT-${String(210400 + n * 37)}`), mat.get(text)), description: text, material_group: group, is_service: svc, plant, profit_center: store,
        qty, unit, net_price, total, currency: "PKR", open_qty, open_value: open_qty * net_price, to_invoice_qty: toInv, to_invoice_value: toInv * net_price, delivery_status: !open_qty ? "delivered" : open_qty < qty ? "partly" : "not_delivered", sap_deleted: false, not_in_sheet_since: null,
        raw: { "Purchasing Document": String(po), "Short Text": text, "Order Quantity": qty, "Still to be delivered": open_qty, "WBS Element": o.code }, source: `ME2J_15-Oct-2026.xlsx, row ${n + 2}`, imported_at: "2026-10-15T05:25:00Z", updated_at: "2026-10-15T05:25:00Z" });
      const base = svc ? "service" : NAME_RULES.find((r) => r.class !== GROUPS[group] && new RegExp(r.pattern, "i").test(text))?.class || GROUPS[group], [cls, note] = NOTE[text] || [base, null];
      if (!GROUPS[group] && !svc) throw new Error("inventory: group " + group);
      readings.push({ id: uid("1a7ead01"), inventory_item_id: id, plain_name: plain, item_kind: kind, suggested_class: cls, note, created_at: "2026-10-09T03:05:00Z" }); } });
  return { items, readings };
}
