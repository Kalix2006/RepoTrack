/**
 * Official master log book roster.
 *
 * Source: "1. MASTER FILE - MOST MOBILE APPLICATIONS DEVELOPED WITH ARTIFICIAL INTELLIGENCE (AI) ASSISTANCE
 * BY A TEAM IN 12 HOURS - FINAL.xlsx", sheet "Master File", Excel rows 7–1144.
 * 285 teams (Team 1–Team 285) and 1,138 participants. Merged team number, venue and adjudication
 * cells were forward-filled per team when this file was generated.
 *
 * Value normalisation:
 *   - Certificate column: YES / Yes → 1, NO → 0, blank → null (not recorded).
 *   - Paid column: PAID / YES → 1, NOT PAID / NO → 0 (the two anomalous YES/NO cells are treated as
 *     paid / not paid), blank → null.
 *   - Whitespace was collapsed to single spaces; text is otherwise verbatim.
 */

export const MASTER_EVENT = {
  attempt: "AN OFFICIAL WORLD RECORD ATTEMPT",
  organiser: "School of Computing Sciences",
  recordTitle: "MOST MOBILE APPLICATIONS DEVELOPED WITH ARTIFICIAL INTELLIGENCE (AI) ASSISTANCE BY A TEAM IN 12 HOURS",
  logBook: "MASTER FILE LOG BOOK - (ADDITIONAL EVIDENCE - SUPPORTING DOCUMENTS FOR THE WORLD RECORD ATTEMPT)",
} as const;

/** 1 = yes, 0 = no, null = not recorded in the master log book. */
export type MasterFlag = 0 | 1 | null;

/** [slNo, name, enrollmentNumber, department, chestNumber, appTitle, appDescription, certificateRequired, paid] */
export type MasterMemberTuple = [
  number,
  string,
  string,
  string,
  string,
  string,
  string,
  MasterFlag,
  MasterFlag,
];

export interface MasterTeamEntry {
  number: number;
  venue: string;
  members: MasterMemberTuple[];
}

export const MASTER_DEPARTMENTS = [
  "Computer Technology",
  "CyberSecurity",
  "CS",
  "IT",
  "BCA",
] as const;

export const MASTER_VENUES = [
  "CG115",
  "CG111/(Lab 1)",
  "CF113",
  "CG107(Lab3)",
  "CG110(Lab 2)",
  "CG107(Lab 3)",
  "CG114",
  "CG112",
  "CG113",
  "CF115",
  "CG106(Lab 4)",
  "CF112",
  "CG105(Lab 5)",
  "CF114",
  "CF106(Lab 6)",
  "CF108(Lab 8)",
  "CF107(Lab 7)",
  "CF103",
  "CF111(Lab 10)",
  "CF109(Lab 9)",
  "CF104",
] as const;

export const MASTER_TOTALS = {
  teams: 285,
  participants: 1138,
  certificatesRequired: 882,
  certificatesNotRequired: 255,
  certificatesUnrecorded: 1,
  paid: 884,
  unpaid: 254,
  venues: 21,
} as const;

export const MASTER_TEAMS: MasterTeamEntry[] = [
  {
    number: 1,
    venue: "CG115",
    members: [
      [1, "RITESH KUMAR R", "2426K0207", "Computer Technology", "001", "Utilitytrack", "Track senior utility bill due dates", 1, 1],
      [2, "SARMATHA S", "2526K0074", "Computer Technology", "002", "Lowspark", "Suggest low salt meals for seniors", 1, 1],
      [3, "PRATHIUKSHA E", "2626K0041", "Computer Technology", "003", "Hostelpro", "Log late hostel student arrival times", 1, 1],
      [4, "KAVINESH S", "2628N0024", "CyberSecurity", "004", "Urlly", "Inspect unsafe links before opening them", 1, 1],
    ],
  },
  {
    number: 2,
    venue: "CG111/(Lab 1)",
    members: [
      [5, "SNEKA D", "2426K0216", "Computer Technology", "005", "Communitylink", "Estimate community kitchen meal quantities accurately", 1, 1],
      [6, "SHREE M", "2526K0077", "Computer Technology", "006", "Relieftrack", "Track disaster relief supply donations accurately", 1, 1],
      [7, "SRI DHARSHAN M", "2626K0056", "Computer Technology", "007", "Waterpulse", "Share municipal water supply timing updates", 1, 1],
      [8, "NALAVARSHINI G K", "2628N0036", "CyberSecurity", "008", "Bookly", "Search library book availability online easily", 1, 1],
    ],
  },
  {
    number: 3,
    venue: "CG111/(Lab 1)",
    members: [
      [9, "ANTONY XAVIER ERUTHAYARAJ V", "2426K0170", "Computer Technology", "009", "Transitbase", "Track print shop jobs and deadlines", 1, 1],
      [10, "JANANI M", "2526K0041", "Computer Technology", "010", "Plasticbox", "Measure daily reusable shopping bag usage", 1, 1],
      [11, "DEVA CHANDIRAN P", "2626K0011", "Computer Technology", "011", "Festivalflow", "Plan festival budgets for family members", 1, 1],
      [12, "MEGAVARSHINI P", "2626K0032", "Computer Technology", "012", "Cookinglab", "Prevent home gas leaks with checklists", 1, 1],
    ],
  },
  {
    number: 4,
    venue: "CG111/(Lab 1)",
    members: [
      [13, "RESHMA S", "2426K0206", "Computer Technology", "013", "Seniorbox", "Create travel checklists for elderly travellers", 1, 1],
      [14, "ATHIBA SHREEN RIYAZUDEEN", "2526K0030", "Computer Technology", "014", "Routeloop", "Share shop opening hours and holidays", 1, 1],
      [15, "MANIVARMA K J", "2626K0031", "Computer Technology", "015", "Firegrid", "Track fire extinguisher checks and refills", 1, 1],
      [16, "KEERTHIKHAASREE R", "2628N0025", "CyberSecurity", "016", "Dataly", "Check emails for known data breaches", 1, 1],
    ],
  },
  {
    number: 5,
    venue: "CG115",
    members: [
      [17, "DHARANEESH B N", "2426K0177", "Computer Technology", "017", "Pantrymate", "Manage home pantry inventory and meals", 1, 1],
      [18, "RAMANESH S", "2426K0203", "Computer Technology", "018", "Playgroundlens", "Inspect playground equipment for child safety", 1, 1],
      [19, "KARTHIKA E", "2526K0042", "Computer Technology", "019", "Tyretrack", "Schedule vehicle tyre pressure and rotations", 1, 1],
      [20, "KAVINA M", "2628N0023", "CyberSecurity", "020", "Phishingly", "Spot phishing emails using interactive quizzes", 1, 1],
    ],
  },
  {
    number: 6,
    venue: "CG111/(Lab 1)",
    members: [
      [21, "RITHANYA L", "2426K0208", "Computer Technology", "021", "Seniorsync", "Inform seniors about club meeting events", 0, 0],
      [22, "RAGUL Y", "2526K0064", "Computer Technology", "022", "Childcore", "Plan balanced meals for growing children", 1, 1],
      [23, "NITHYASRI D", "2626K0040", "Computer Technology", "023", "Childmate", "Track child growth and development milestones", 1, 1],
      [24, "GOKUL A", "2628N0018", "CyberSecurity", "024", "Aiforge", "Compose polite email replies using AI", 1, 1],
    ],
  },
  {
    number: 7,
    venue: "CG115",
    members: [
      [25, "KANIHA V S", "2426K0187", "Computer Technology", "025", "Tripdesk", "Track tolls fuel and parking expenses", 1, 1],
      [26, "ITHANYA K", "2526K0040", "Computer Technology", "026", "Onlinebyte", "Log promised and actual delivery dates", 1, 1],
      [27, "SARAVANAKUMAR S", "2526K0073", "Computer Technology", "027", "Talentsync", "Guide seniors through digital payment steps", 1, 1],
      [28, "MANIKANDAN M", "2628N0030", "CyberSecurity", "028", "Campuswise", "Report lost and found campus items", 1, 1],
    ],
  },
  {
    number: 8,
    venue: "CG115",
    members: [
      [29, "SWETHA S N", "2426K0219", "Computer Technology", "029", "Nightsync", "Find homeless shelters with free beds", 1, 1],
      [30, "DASAMALIKA S", "2526K0033", "Computer Technology", "030", "Transitpro", "Calculate break even units for products", 1, 1],
      [31, "KAVIYAA N S", "2526K0043", "Computer Technology", "031", "Sharedzone", "Split shared cab fares by distance", 1, 1],
      [32, "HASMITHA K", "2626K0020", "Computer Technology", "032", "Schoolpulse", "Track school van arrival at stops", 1, 1],
    ],
  },
  {
    number: 9,
    venue: "CG115",
    members: [
      [33, "ANKIT SATAPATHY", "2426K0169", "Computer Technology", "033", "Transitzone", "Plan delivery stops by area efficiently", 0, 0],
      [34, "NIVEDHA M", "2526K0058", "Computer Technology", "034", "Localscope", "Find local emergency numbers quickly", 1, 1],
      [35, "MOHAMMED AATHIL S", "2626K0034", "Computer Technology", "035", "Accidently", "Record road accident details and photos", 1, 1],
      [36, "CHANDRU S S", "2628N0015", "CyberSecurity", "036", "Aipulse", "Generate study flashcards using AI", 1, 1],
    ],
  },
  {
    number: 10,
    venue: "CG111/(Lab 1)",
    members: [
      [37, "KANISHK M", "2522K1728", "CS", "037", "Career Specific Applications", "Track professional certifications and renewal dates", 1, 1],
      [38, "Y NANDHANA", "2526K0090", "Computer Technology", "038", "Skillflow", "Find affordable local skill training centres", 1, 1],
      [39, "RAKSHANA S K", "2626K0044", "Computer Technology", "039", "Homebase", "Audit home rooms for fall hazards", 0, 0],
      [40, "THARUN P K", "2626K0060", "Computer Technology", "040", "Exambeam", "Track government job and exam deadlines", 1, 1],
    ],
  },
  {
    number: 11,
    venue: "CG111/(Lab 1)",
    members: [
      [41, "GANASHRI V K", "2526K0037", "Computer Technology", "041", "Familygrid", "Save family clothing sizes by brand", 1, 1],
      [42, "YOGITH S", "2422K0114", "CS", "042", "Idiomly", "Learn everyday idioms with simple examples", 1, 1],
      [43, "MADHUMITHAA A", "2626K0030", "Computer Technology", "043", "Cprmate", "Practice CPR compression rhythm with timer", 1, 1],
      [44, "SIRADEEP K G", "2626K0055", "Computer Technology", "044", "Rainwatersync", "Estimate roof rainwater collection and storage", 1, 1],
    ],
  },
  {
    number: 12,
    venue: "CG111/(Lab 1)",
    members: [
      [45, "NAZRINA S", "2426K0198", "Computer Technology", "045", "Daycaretrack", "Log daycare child drop and pickup", 1, 1],
      [46, "VIVEK R", "2526K0088", "Computer Technology", "046", "Interviewzone", "Prepare documents and plans for interviews", 1, 1],
      [47, "NANTHITHA S", "2626K0037", "Computer Technology", "047", "Cabpilot", "Record cab driver and vehicle details", 1, 1],
      [48, "BRINDA VISWANATH", "2628N0014", "CyberSecurity", "048", "Smartly", "Rephrase sentences clearly using AI", 1, 1],
    ],
  },
  {
    number: 13,
    venue: "CF113",
    members: [
      [49, "SREYADEEPPYKADHEVIKA PM", "2426K0217", "Computer Technology", "049", "Plasticpro", "Find local clean plastic recycling points", 1, 1],
      [50, "DHEASYA S", "2526K0035", "Computer Technology", "050", "Weeklybyte", "Locate stalls in large weekly markets", 1, 1],
      [51, "MOHAN RAJA P", "2626K0035", "Computer Technology", "051", "Childloop", "Track child vaccination schedules and dates", 1, 1],
      [52, "HARSHINI A", "2628N0020", "CyberSecurity", "052", "Aiwise", "Generate practice quizzes using AI", 1, 1],
    ],
  },
  {
    number: 14,
    venue: "CF113",
    members: [
      [53, "GOWRISH K S", "2426K0181", "Computer Technology", "053", "Weddingvault", "Track wedding purchases and category budgets", 1, 1],
      [54, "SUREKA K", "2526K0080", "Computer Technology", "054", "Publicpulse", "Write effective complaints to local authorities", 1, 1],
      [55, "SANJEEV J", "2626K0050", "Computer Technology", "055", "Gentlescope", "Guide seniors through safe simple exercises", 1, 1],
      [56, "HASINEE V P", "2628N0021", "CyberSecurity", "056", "Passwordly", "Evaluate password strength and security locally", 1, 1],
    ],
  },
  {
    number: 15,
    venue: "CG111/(Lab 1)",
    members: [
      [57, "HARIHARAN A", "2426K0183", "Computer Technology", "057", "Travelforge", "Estimate luggage weight against carrier limits", 1, 1],
      [58, "MITHUN S", "2526K0053", "Computer Technology", "058", "Nightcore", "Schedule community watch patrol duties fairly", 1, 1],
      [59, "IRFAN M", "2626K0022", "Computer Technology", "059", "Roadzone", "Report road damage with location photos", 1, 1],
      [60, "MADHUPRAVEEN K", "2526K0050", "Computer Technology", "060", "Usedcraft", "Track second hand vehicle transfer paperwork", 1, 1],
    ],
  },
  {
    number: 16,
    venue: "CG111/(Lab 1)",
    members: [
      [61, "NAVEEN KUMAR S", "2426K0197", "Computer Technology", "061", "Signalsync", "Report broken traffic signals with photos", 1, 1],
      [62, "YOGARAJ", "2426K0226", "Computer Technology", "062", "Publicpro", "Count filler words during speech practice", 1, 1],
      [63, "SELVAKUMAR V", "2526K0076", "Computer Technology", "063", "Strayspark", "Coordinate volunteer stray animal feeding schedules", 1, 1],
      [64, "SHOBINI P", "2626K0054", "Computer Technology", "064", "Freeflow", "Match volunteer tutors with needy students", 1, 1],
    ],
  },
  {
    number: 17,
    venue: "CG111/(Lab 1)",
    members: [
      [65, "MASANIAPPAN RAHUL G", "2426K0193", "Computer Technology", "065", "Workplacelink", "Track daily factory safety briefing attendance", 1, 1],
      [66, "RAJEEV P", "2426K0202", "Computer Technology", "066", "Nightbox", "Plan safe commutes for night shifts", 1, 1],
      [67, "PRIYASHANTHINI G", "2526K0063", "Computer Technology", "067", "Routepilot", "Inspect school bus safety features easily", 1, 1],
      [68, "KEERTHI S", "2626K0028", "Computer Technology", "068", "Lightningbox", "Provide thunderstorm safety tips and checklists", 1, 1],
    ],
  },
  {
    number: 18,
    venue: "CG111/(Lab 1)",
    members: [
      [69, "SAVITHA S", "2426K0213", "Computer Technology", "069", "Specialpro", "Find local support for disabled children", 1, 1],
      [70, "THANESH V", "2526K0084", "Computer Technology", "070", "Onlinezone", "Schedule online course lessons to complete", 1, 1],
      [71, "J VAISNAV", "2626K0023", "Computer Technology", "071", "Salarybase", "Prepare freshers for salary negotiation confidently", 1, 1],
      [72, "BAVYA SHREE K T", "2628N0011", "CyberSecurity", "072", "Publicly", "Practice timed speeches for beginners", 1, 1],
    ],
  },
  {
    number: 19,
    venue: "CG111/(Lab 1)",
    members: [
      [73, "MATHIYARASU G", "2426K0194", "Computer Technology", "073", "Straysync", "Track dog bite incidents and care", 1, 1],
      [74, "EALLEN A", "2526K0036", "Computer Technology", "074", "Couponpulse", "Organize discount coupons before they expire", 1, 1],
      [75, "PRANEETH R", "2526K0061", "Computer Technology", "075", "Tracelab", "Create shareable profiles for lost children", 1, 1],
      [76, "KEERTHANA S", "2626K0027", "Computer Technology", "076", "Flooddesk", "Report local water levels during floods", 1, 1],
    ],
  },
  {
    number: 20,
    venue: "CG111/(Lab 1)",
    members: [
      [77, "THARANISH", "2426K0220", "Computer Technology", "077", "Professionalmate", "Track professional licence and registration renewals", 1, 1],
      [78, "VINITHA B", "2526K0086", "Computer Technology", "078", "Campusmate", "Track campus placement drives and eligibility", 1, 1],
      [79, "SANJANA C", "2626K0049", "Computer Technology", "079", "Onedesk", "Provide large emergency button for seniors", 1, 1],
      [80, "DIVAKAR S S", "2628N0016", "CyberSecurity", "080", "Imagely", "Generate descriptive photo captions using AI", 1, 1],
    ],
  },
  {
    number: 21,
    venue: "CF113",
    members: [
      [81, "PRASANTH S", "2426K0201", "Computer Technology", "081", "Quizly", "Teach teenagers online privacy risks safely", 1, 1],
      [82, "THAMARAINAYAGI SURESHKUMAR", "2526K0083", "Computer Technology", "082", "Freelanceio", "Calculate fair hourly rates for freelancers", 1, 1],
      [83, "NASREEN A", "2626K0038", "Computer Technology", "083", "Workplacebox", "Guide employees through filing harassment complaints", 1, 1],
      [84, "ARUL SELVAM D", "2628N0010", "CyberSecurity", "084", "Mentally", "Practice timed mental math exercises daily", 1, 1],
    ],
  },
  {
    number: 22,
    venue: "CG115",
    members: [
      [85, "DEVAPRIYAN J", "2426K0175", "Computer Technology", "085", "Econest", "Find sustainable substitutes for everyday products", 1, 1],
      [86, "BASKAR S E", "2526K0032", "Computer Technology", "086", "Transitmint", "Log food refrigerator temperatures for safety", 1, 1],
      [87, "SHIVA DARSHINI C", "2626K0053", "Computer Technology", "087", "Saplingbox", "Assign caretakers to track planted saplings", 1, 1],
      [88, "MIRUDULAA R S", "2628N0033", "CyberSecurity", "088", "Cyberly", "Define cyber project title and scope", 1, 1],
    ],
  },
  {
    number: 23,
    venue: "CG111/(Lab 1)",
    members: [
      [89, "SUBI CHRISTI B", "2426K0218", "Computer Technology", "089", "Volunteercraft", "Log and verify volunteer service hours", 1, 1],
      [90, "RITHISH N", "2526K0068", "Computer Technology", "090", "Memoryscope", "Provide memory games for active seniors", 1, 1],
      [91, "SANJAY R", "2526K0071", "Computer Technology", "091", "Scribespark", "Share elder care notes between caregivers", 1, 1],
      [92, "VIJAY S K", "2626K0062", "Computer Technology", "092", "Practicesync", "Practice daily timed aptitude test questions", 1, 1],
    ],
  },
  {
    number: 24,
    venue: "CG111/(Lab 1)",
    members: [
      [93, "KARTHIKEYAN G", "2426K0190", "Computer Technology", "093", "Disasterio", "Prepare disaster supply checklists with expiry", 1, 1],
      [94, "MITHRA M", "2526K0052", "Computer Technology", "094", "Tracecraft", "Post local lost items and pets", 1, 1],
      [95, "GAJALAKSHMI P", "2626K0015", "Computer Technology", "095", "Rationwise", "Check ration shop item stock availability", 1, 1],
      [96, "VISHNU SHREE S B", "2626K0064", "Computer Technology", "096", "Jobgrid", "Compare job offers beyond salary alone", 1, 1],
    ],
  },
  {
    number: 25,
    venue: "CF113",
    members: [
      [97, "DARSHAN R M", "2426K0174", "Computer Technology", "097", "Studyio", "Track festival season top selling products", 1, 1],
      [98, "KAVYA T", "2526K0044", "Computer Technology", "098", "Trafficflow", "Look up common traffic violation penalties", 1, 1],
      [99, "TANIYA K B", "2526K0082", "Computer Technology", "099", "Organspark", "Clarify organ donation facts and pledging", 1, 1],
      [100, "YAZHINI M", "2626K0065", "Computer Technology", "100", "Replyforge", "Provide workplace email templates for freshers", 1, 1],
    ],
  },
  {
    number: 26,
    venue: "CG111/(Lab 1)",
    members: [
      [101, "RAMSAKTHI R", "2426K0204", "Computer Technology", "101", "Childbase", "Track documents needed for school admissions", 1, 1],
      [102, "SANJAI RAMASWAMY R", "2526K0070", "Computer Technology", "102", "Notifydesk", "Remind seniors of family birthdays easily", 1, 1],
      [103, "HARI PRASATH S", "2626K0019", "Computer Technology", "103", "Autodesk", "Estimate fair auto rickshaw trip fares", 1, 1],
      [104, "SUBANA K", "2626K0058", "Computer Technology", "104", "Healthvault", "Share free village health camp schedules", 1, 1],
    ],
  },
  {
    number: 27,
    venue: "CG107(Lab3)",
    members: [
      [105, "JANARTHAN M C", "2426K0185", "Computer Technology", "105", "Ridecore", "Rate private bus operators on punctuality", 1, 1],
      [106, "ADRIEL JOAN A", "2526K0028", "Computer Technology", "106", "Routebase", "Track home tutor batches and fees", 1, 1],
      [107, "ANAND A", "2626K0001", "Computer Technology", "107", "Ridepro", "Limit home food orders by capacity", 1, 1],
      [108, "SANJITH L", "2626K0051", "Computer Technology", "108", "Emergencywise", "Connect blood donors with urgent requests", 1, 1],
    ],
  },
  {
    number: 28,
    venue: "CF113",
    members: [
      [109, "VAISHNAVI N", "2426K0223", "Computer Technology", "109", "Resumenest", "Prepare confident explanations for career breaks", 1, 1],
      [110, "MADHU SUDANAN B M", "2526K0049", "Computer Technology", "110", "Longwise", "Remind tired drivers to take breaks", 1, 1],
      [111, "VAISALI J", "2526K0051", "Computer Technology", "111", "Evacuationflow", "Create building emergency evacuation exit plans", 1, 1],
      [112, "ANU SRI S", "2628N0007", "CyberSecurity", "112", "Skillly", "Build structured roadmaps for new skills", 1, 1],
    ],
  },
  {
    number: 29,
    venue: "CG110(Lab 2)",
    members: [
      [113, "KEERTHANA S", "2626K0026", "Computer Technology", "113", "Projectloop", "Organize student project tasks and deadlines", 1, 1],
      [114, "SIBINANDHAN S", "2526K0078", "Computer Technology", "114", "Adultpulse", "Track adult literacy attendance and progress", 1, 1],
      [115, "SADURTHIYA N", "2626K0047", "Computer Technology", "115", "Notebeam", "Prepare senior questions for doctor visits", 1, 1],
      [116, "SUJITHA R", "2626K0059", "Computer Technology", "116", "Resumezone", "Match resume keywords against job descriptions", 1, 1],
    ],
  },
  {
    number: 30,
    venue: "CG110(Lab 2)",
    members: [
      [117, "SIBIKSHA A", "2426K0214", "Computer Technology", "117", "Villagerzone", "Check eligibility for government benefit schemes", 1, 1],
      [118, "MATHI RAKSHAN R K", "2628N0032", "CyberSecurity", "118", "Waterspark", "Mark dangerous ponds and quarries locally", 1, 1],
      [119, "BHARANIDHARAN S S", "2626K0005", "Computer Technology", "119", "Ridezone", "Connect small farmers with local buyers", 1, 1],
      [120, "BHARANIDHARAN A P", "2628N0012", "CyberSecurity", "120", "Vocabularyly", "Review new vocabulary with spaced flashcards", 1, 1],
    ],
  },
  {
    number: 31,
    venue: "CG110(Lab 2)",
    members: [
      [121, "PADMAPRIYA K R", "2426K0200", "Computer Technology", "121", "Childdesk", "Log child symptoms before doctor visits", 1, 1],
      [122, "RAMYA T", "2526K0065", "Computer Technology", "122", "Medicinecraft", "Check medicine availability at nearby pharmacies", 1, 1],
      [123, "THANIESHA S", "2526K0085", "Computer Technology", "123", "Referencedesk", "Track job referee requests and deadlines", 1, 1],
      [124, "DEVENDRAKUMAR S", "2626K0012", "Computer Technology", "124", "Householdbox", "Predict household grocery and gas reorders", 1, 1],
    ],
  },
  {
    number: 32,
    venue: "CF113",
    members: [
      [125, "DHARANI R", "2426K0178", "Computer Technology", "125", "Neighbourhoodio", "Find local shops offering home delivery", 1, 1],
      [126, "ABINAYA A", "2526K0026", "Computer Technology", "126", "Routesync", "Track regular customer credit and repayments", 1, 1],
      [127, "MITHRA G R", "2626K0033", "Computer Technology", "127", "Snakescope", "Provide snake bite first aid steps", 1, 1],
      [128, "SANJITH S", "2626K0052", "Computer Technology", "128", "Clothesbyte", "Organize clothes donation drives and distribution", 1, 1],
    ],
  },
  {
    number: 33,
    venue: "CG110(Lab 2)",
    members: [
      [129, "THARUN K", "2426K0221", "Computer Technology", "129", "Memozone", "Revise core programming concepts before interviews", 1, 1],
      [130, "RATHISH R", "2526K0066", "Computer Technology", "130", "Womenscope", "Explain women legal rights in plain language", 1, 1],
      [131, "NANDIKAA SRINIVASAN", "2626K0036", "Computer Technology", "131", "Safezone", "Teach young children personal safety stories", 1, 1],
      [132, "YOGESH R P", "2626K0066", "Computer Technology", "132", "Groupscope", "Prepare students for group discussion topics", 1, 1],
    ],
  },
  {
    number: 34,
    venue: "CG115",
    members: [
      [133, "VIGNESH KUMAR S", "2426K0224", "Computer Technology", "133", "Mentorio", "Record mentor meeting agendas and actions", 1, 1],
      [134, "AKSHARA M", "2628N0006", "CyberSecurity", "134", "Dailyly", "Break skill goals into daily tasks", 1, 1],
      [135, "RICHARD FELIX J", "2526K0067", "Computer Technology", "135", "Seniorhub", "Inform seniors about government concession schemes", 1, 1],
      [136, "HEMA SHREE S P", "2626K0021", "Computer Technology", "136", "Vehiclebase", "Track vehicle insurance and licence expiries", 1, 1],
    ],
  },
  {
    number: 35,
    venue: "CG110(Lab 2)",
    members: [
      [137, "HARINESH V", "2426K0184", "Computer Technology", "137", "Electrictrack", "Find compatible electric vehicle charging stations", 1, 1],
      [138, "KRISHNA PRAKASH V", "2526K0047", "Computer Technology", "138", "Festivalwise", "Check travel crowd levels during festivals", 1, 1],
      [139, "SATHYAPRIYA S", "2526K0075", "Computer Technology", "139", "Wastebox", "Teach household waste separation by item", 0, 0],
      [140, "DEEPIKA G", "2626K0008", "Computer Technology", "140", "Transitly", "Verify repair warranty periods at shops", 1, 1],
    ],
  },
  {
    number: 36,
    venue: "CF113",
    members: [
      [141, "KATHIRVEL K", "2426K0191", "Computer Technology", "141", "Heatwaveio", "Send heatwave hydration and rest reminders", 1, 1],
      [142, "GURUSARAN K", "2526K0038", "Computer Technology", "142", "Groupsync", "Pool online orders for free delivery", 1, 1],
      [143, "GANESH ARUMUGAM N", "2626K0016", "Computer Technology", "143", "Billloop", "Check billed prices against tag prices", 1, 1],
      [144, "UDHAYANITHI S", "2626K0061", "Computer Technology", "144", "Internshiply", "Track internship applications across interview stages", 1, 1],
    ],
  },
  {
    number: 37,
    venue: "CG110(Lab 2)",
    members: [
      [145, "SINDHOORA B", "2426K0215", "Computer Technology", "145", "Dropoutspark", "Track student absences to prevent dropouts", 1, 1],
      [146, "YUVEDHASRI C", "2526K0091", "Computer Technology", "146", "Studypulse", "Balance student classes and part time shifts", 1, 1],
      [147, "CIBI AKASH P", "2626K0007", "Computer Technology", "147", "Transitforge", "Estimate daily perishable stock for vendors", 1, 1],
      [148, "DENISON E", "2626K0010", "Computer Technology", "148", "Applianceloop", "Store appliance bills and warranty dates", 1, 1],
    ],
  },
  {
    number: 38,
    venue: "CG110(Lab 2)",
    members: [
      [149, "RK SANJAY", "2526K0069", "Computer Technology", "149", "Elderscope", "Schedule friendly volunteer calls for seniors", 1, 1],
      [150, "RUTHRANARAYANI C", "2426K0210", "Computer Technology", "150", "Sleeppilot", "Track senior sleep patterns and habits", 1, 1],
      [151, "ANFAS A", "2626K0002", "Computer Technology", "151", "Ridegrid", "Store tailor measurements and delivery dates", 1, 1],
      [152, "ARCHANA R M", "2628N0009", "CyberSecurity", "152", "Taplens", "Practice timed typing for speed accuracy", 1, 1],
    ],
  },
  {
    number: 39,
    venue: "CG110(Lab 2)",
    members: [
      [153, "RANJITH V P", "2426K0205", "Computer Technology", "153", "Campuscore", "Report campus safety concerns confidentially", 1, 1],
      [154, "SUDHARSHAN J", "2526K0079", "Computer Technology", "154", "Libraryscope", "Record neighbourhood library book lending", 1, 1],
      [155, "KISHORE KUMAR B", "2626K0029", "Computer Technology", "155", "Firstspark", "Show step by step first aid", 1, 1],
      [156, "DIVYA M", "2628N0017", "CyberSecurity", "156", "Handwritingly", "Convert handwritten notes using OCR", 1, 1],
    ],
  },
  {
    number: 40,
    venue: "CF113",
    members: [
      [157, "CHANDRU P", "2426K0173", "Computer Technology", "157", "Transitpulse", "Track workshop machine servicing schedules", 1, 1],
      [158, "KEERTHANA B", "2526K0045", "Computer Technology", "158", "Bikebeam", "Find available rental bikes for tourists", 1, 1],
      [159, "GOKUL K", "2626K0017", "Computer Technology", "159", "Seasonalbase", "Check seasonal fruits and fair prices", 1, 1],
      [160, "KIRTHNA D", "2628N0026", "CyberSecurity", "160", "Twoly", "Guide users through two factor setup", 1, 1],
    ],
  },
  {
    number: 41,
    venue: "CG110(Lab 2)",
    members: [
      [161, "K THARUN KARTHIK", "2426K0186", "Computer Technology", "161", "Drivergrid", "Complete vehicle safety checks before trips", 1, 1],
      [162, "ABINAYA R", "2526K0027", "Computer Technology", "162", "Transitlens", "Link freelance project milestones to invoices", 1, 1],
      [163, "BHUVANESH A V", "2626K0006", "Computer Technology", "163", "Ridemint", "Maintain digital self help group ledgers", 1, 1],
      [164, "NETHRA M S", "2626K0039", "Computer Technology", "164", "Domesticscope", "Find victim helplines and shelter directories", 1, 1],
    ],
  },
  {
    number: 42,
    venue: "CG110(Lab 2)",
    members: [
      [165, "SANTHOSH M", "2426K0212", "Computer Technology", "165", "Grandparentbox", "Record elder family stories as audio", 0, 0],
      [166, "SWATHI G", "2526K0081", "Computer Technology", "166", "Charitysync", "Show small charity donation spending clearly", 1, 1],
      [167, "ASHINA PARVEEN G S", "2626K0003", "Computer Technology", "167", "Transitloop", "Prevent double booking of rental items", 1, 1],
      [168, "RAJASHREE M", "2626K0043", "Computer Technology", "168", "Pensionwise", "Remind pensioners of life certificate submissions", 1, 1],
    ],
  },
  {
    number: 43,
    venue: "CG110(Lab 2)",
    members: [
      [169, "NEHRU KARTHICK S", "2426K0199", "Computer Technology", "169", "Safemate", "Find safe public places for women", 1, 1],
      [170, "ANUSHKA K", "2526K0029", "Computer Technology", "170", "Transitio", "Calculate wholesale bulk discount quotes automatically", 1, 1],
      [171, "SRI RAGUNANDHAN A", "2626K0057", "Computer Technology", "171", "Orphanagecraft", "Match donor pledges to institutional needs", 1, 1],
      [172, "APARNA A", "2628N0008", "CyberSecurity", "172", "Practicely", "Track daily practice streaks and goals", 1, 1],
    ],
  },
  {
    number: 44,
    venue: "CG110(Lab 2)",
    members: [
      [173, "MOKEESHWARAN S", "2426K0195", "Computer Technology", "173", "Neighbourhoodzone", "Register private street security camera locations", 1, 1],
      [174, "VISHVAA L", "2526K0087", "Computer Technology", "174", "Workmate", "Log daily work lessons and skills", 1, 1],
      [175, "SACHITA A", "2626K0046", "Computer Technology", "175", "Noteio", "Record voice reminders for senior tasks", 1, 1],
      [176, "MADHANIKA V", "2628N0028", "CyberSecurity", "176", "Qrly", "Mark class attendance using QR codes", 1, 1],
    ],
  },
  {
    number: 45,
    venue: "CG110(Lab 2)",
    members: [
      [177, "BOOMISH V", "2426K0172", "Computer Technology", "177", "Notifyloop", "Track event booking advances and balances", 1, 1],
      [178, "LAVANYA T", "2526K0048", "Computer Technology", "178", "Highwaymint", "Find highway mechanics and towing services", 1, 1],
      [179, "BAVISHYA M", "2626K0004", "Computer Technology", "179", "Ridelink", "Track returnable crates held by shops", 1, 1],
      [180, "DHANWIN RAJ R", "2626K0014", "Computer Technology", "180", "Shortcore", "Record and report suspected short weighing", 1, 1],
    ],
  },
  {
    number: 46,
    venue: "CG110(Lab 2)",
    members: [
      [181, "RUPESH S", "2426K0209", "Computer Technology", "181", "Medically", "Create chronological medical history for seniors", 1, 1],
      [182, "PAVITHRA SHREE S", "2526K0059", "Computer Technology", "182", "Practicecore", "Schedule weekly self defense technique practice", 1, 1],
      [183, "PRETIKSH V N", "2526K0062", "Computer Technology", "183", "Menstrualzone", "Track menstrual cycles with hygiene tips", 1, 1],
      [184, "REEHANA M", "2626K0045", "Computer Technology", "184", "Bloodgrid", "Chart senior health readings over time", 1, 1],
    ],
  },
  {
    number: 47,
    venue: "CG110(Lab 2)",
    members: [
      [185, "HARI HARESH G", "2426K0182", "Computer Technology", "185", "Shelfloop", "Exchange outgrown school uniforms and books", 1, 1],
      [186, "KARTHIK L", "2426K0189", "Computer Technology", "186", "Driverwise", "Record transport staff duty and rest", 1, 1],
      [187, "PRADEEP A", "2526K0060", "Computer Technology", "187", "Antenatalvault", "Schedule pregnancy checkups and tests weekly", 1, 1],
      [188, "MUTHUSELVI S", "2628N0035", "CyberSecurity", "188", "Campusforge", "Check campus bus routes and timings", 1, 1],
    ],
  },
  {
    number: 48,
    venue: "CF113",
    members: [
      [189, "GOKUL M", "2426K0180", "Computer Technology", "189", "Giftcraft", "Track gift card balances and expiries", 1, 1],
      [190, "DHARANEESH K S", "2526K0034", "Computer Technology", "190", "Localforge", "Showcase local artisan handmade products online", 1, 1],
      [191, "DHAKSHAN J", "2626K0013", "Computer Technology", "191", "Apartmentbox", "Share usable household items with neighbours", 1, 1],
      [192, "KAMALINI K", "2628N0022", "CyberSecurity", "192", "Securely", "Generate strong random passwords with rules", 1, 1],
    ],
  },
  {
    number: 49,
    venue: "CF113",
    members: [
      [193, "ASWATH KUMAR R", "2426K0171", "Computer Technology", "193", "Rideforge", "Track daily worker attendance and wages", 1, 1],
      [194, "NANDHINI D", "2526K0055", "Computer Technology", "194", "Festivallab", "Provide festival crowd safety and exits", 1, 1],
      [195, "GURUVEL K", "2626K0018", "Computer Technology", "195", "Classtrack", "View village bus timetables offline anytime", 1, 1],
      [196, "LAKSHMI BRINDHA S", "2628N0027", "CyberSecurity", "196", "Apply", "Review risky mobile app permissions safely", 1, 1],
    ],
  },
  {
    number: 50,
    venue: "CG110(Lab 2)",
    members: [
      [197, "KARTHICK S", "2426K0188", "Computer Technology", "197", "Tracebeam", "Match lost transit items with found", 1, 1],
      [198, "NETHRA K", "2526K0056", "Computer Technology", "198", "Quizbox", "Spot online fraud tricks via quizzes", 1, 1],
      [199, "DEEPTHI SRI R", "2626K0009", "Computer Technology", "199", "Neighbourmint", "Share bulk household purchases among neighbours", 1, 1],
      [200, "MANIKANDAN V", "2628N0031", "CyberSecurity", "200", "Campusly", "Check faculty cabin availability before visiting", 1, 1],
    ],
  },
  {
    number: 51,
    venue: "CF113",
    members: [
      [201, "MOUNIDHARAN T", "2426K0196", "Computer Technology", "201", "Liftio", "Log apartment lift faults and servicing", 1, 1],
      [202, "NISHA P", "2526K0057", "Computer Technology", "202", "Librarybyte", "Identify fake offers and scam patterns", 1, 1],
      [203, "PREM AYYAPPA S S", "2626K0042", "Computer Technology", "203", "Screenloop", "Set family device screen time rules", 1, 1],
      [204, "MAGASHREE M", "2628N0029", "CyberSecurity", "204", "Classly", "Alert students on class schedule changes", 1, 1],
    ],
  },
  {
    number: 52,
    venue: "CF113",
    members: [
      [205, "DHARNISH K", "2426K0179", "Computer Technology", "205", "Reviewlens", "Spot fake product reviews with checklists", 1, 1],
      [206, "SARANYA S", "2526K0072", "Computer Technology", "206", "Hearingvault", "Schedule regular eye and hearing checks", 1, 1],
      [207, "VIKASHINI S", "2626K0063", "Computer Technology", "207", "Brainbox", "Suggest student courses from interest quizzes", 1, 1],
      [208, "BHARATH K", "2628N0013", "CyberSecurity", "208", "Aily", "Summarize long study notes using AI", 1, 1],
    ],
  },
  {
    number: 53,
    venue: "CG107(Lab 3)",
    members: [
      [209, "A C NISHANTH", "2426K02167", "Computer Technology", "209", "Transittrack", "Track wasted restaurant dishes and reasons", 1, 1],
      [210, "KISHOR M", "2526K0046", "Computer Technology", "210", "Lastbyte", "Find local transport from transit hubs", 1, 1],
      [211, "JEEVA R", "2626K0024", "Computer Technology", "211", "Railwaytrack", "Check train coach positions before boarding", 1, 1],
      [212, "HARSHAAVARDINI S", "2628N0019", "CyberSecurity", "212", "Plantly", "Identify leaf diseases from uploaded photos", 1, 1],
    ],
  },
  {
    number: 54,
    venue: "CG115",
    members: [
      [213, "MITHRA R", "2426J1522", "IT", "213", "MarabuBridge", "Connect traditional artisans with interested learners", 1, 1],
      [214, "DEVENDRA PRABU G", "2626J0633", "IT", "214", "Arteva", "Explore folk arts and local culture", 1, 1],
      [215, "BATHRI PRASATH TK", "2526J0821", "IT", "215", "Festivo", "Explore Tamil festivals and cultural traditions", 1, 1],
      [216, "HARITHRA.M", "2426J1490", "IT", "216", "Rasora", "Explore traditional food beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 55,
    venue: "CG115",
    members: [
      [217, "MONISHA S", "2426J1524", "IT", "217", "Movira", "Explore folk dance in one app", 1, 1],
      [218, "ABINAYA G", "2626J0610", "IT", "218", "Melora", "Explore folk music and local culture", 1, 1],
      [219, "SRI SANTH M", "2526J0900", "IT", "219", "Travena", "Discover and preserve local heritage places", 1, 1],
      [220, "HITHICKKRISHNA V", "2426J1491", "IT", "220", "Veyla", "Explore traditional dress beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 56,
    venue: "CG115",
    members: [
      [221, "NANDHINI K", "2426J1528", "IT", "221", "Suvia", "Explore local proverbs in one app", 1, 1],
      [222, "AKSHAYA B", "2626J0611", "IT", "222", "Chroniva", "Explore heritage timeline and local culture", 1, 1],
      [223, "DIVAKAR K", "2526J0838", "IT", "223", "Melvia", "Discover traditional instruments and their heritage", 0, 0],
      [224, "KARPAGAVALLI K", "2426J1500", "IT", "224", "Persona", "Explore historical personalities beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 57,
    venue: "CG114",
    members: [
      [225, "NAVEEN KUMAR S", "2426J1529", "IT", "225", "Craftora", "Explore traditional crafts in one app", 0, 0],
      [226, "SABARISH C P", "2626J0706", "IT", "226", "Archiva", "Explore ancient architecture and local culture", 1, 1],
      [227, "GOWSIKA B", "2526J0839", "IT", "227", "Gramora", "Discover village traditions and preserve heritage", 1, 1],
      [228, "JANANI.T.M", "2426J1495", "IT", "228", "Vivaha", "Explore wedding customs beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 58,
    venue: "CG115",
    members: [
      [229, "NISHA P", "2426J1533", "IT", "229", "Orniva", "Explore traditional jewellery in one app", 1, 1],
      [230, "ARTHI S", "2626J0617", "IT", "230", "Agrova", "Explore farming traditions and local culture", 1, 1],
      [231, "ILAKKUVAN C S", "2526J0844", "IT", "231", "Kadhora", "Discover folk stories and preserve heritage", 1, 1],
      [232, "JANARTHANAN S", "2426J1496", "IT", "232", "Ilvara", "Explore Tamil literature beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 59,
    venue: "CG114",
    members: [
      [233, "POOJA SRI S", "2426J1534", "IT", "233", "Quizora", "Explore cultural facts via interactive quiz", 1, 1],
      [234, "BHAVANA R", "2626J0621", "IT", "234", "Picora", "Explore heritage photos and local culture", 1, 1],
      [235, "JAMUNA DEVI S", "2526J0845", "IT", "235", "Scorely", "Track scores for traditional local games", 1, 1],
      [236, "PRIYADHARSHINI G", "2626J0699", "IT", "236", "Planiva", "Explore festival planner beyond textbook notes", 1, 1],
    ],
  },
  {
    number: 60,
    venue: "CG115",
    members: [
      [237, "POOJANA M S", "2426J1535", "IT", "237", "Cardora", "Learn cultural facts using digital flashcards", 1, 1],
      [238, "CATHERINE BLESSY MARY J", "2626J0622", "IT", "238", "Questiva", "Explore heritage treasure hunt and culture", 1, 1],
      [239, "MAHANT T", "2526J0859", "IT", "239", "Cookiva", "Discover traditional recipes and preserve heritage", 0, 0],
      [240, "KABILAN A S", "2426J1501", "IT", "240", "Lexora", "Explore cultural vocabulary beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 61,
    venue: "CG114",
    members: [
      [241, "VAISHNAVI R K", "2426J1576", "IT", "241", "Objora", "Explore heritage objects in one app", 0, 0],
      [242, "DEEPIKA V", "2626J0628", "IT", "242", "Vasora", "Explore traditional houses and local culture", 1, 1],
      [243, "HARIPRASATH S", "2526J0841", "IT", "243", "Caliva", "Discover cultural calendar and preserve heritage", 1, 1],
      [244, "PARTHIBAN S", "2626J0697", "IT", "244", "Dresora", "Explore folk costume beyond textbook notes", 1, 1],
    ],
  },
  {
    number: 62,
    venue: "CG115",
    members: [
      [245, "PRADAKSHINA S K", "2426J1537", "IT", "245", "Mindora", "Learn heritage facts via quiz game", 0, 0],
      [246, "DEERESHWAR V V", "2626J0631", "IT", "246", "Storiva", "Explore cultural stories and local culture", 1, 1],
      [247, "LOGESHWARAN B", "2526J0855", "IT", "247", "Colora", "Discover art coloring and preserve heritage", 1, 1],
      [248, "POOJA S", "2626J0698", "IT", "248", "Markiva", "Explore heritage bookmarks beyond textbook notes", 1, 1],
    ],
  },
  {
    number: 63,
    venue: "CG112",
    members: [
      [249, "PRADEEPA S", "2426J1538", "IT", "249", "Toolora", "Explore traditional tools in one app", 1, 1],
      [250, "AAGASH S K", "2626J0609", "IT", "250", "Matchiva", "Learn culture through matching card games", 1, 1],
      [251, "HARINIKA H", "2526J0840", "IT", "251", "Learnova", "Discover heritage learning and preserve culture", 1, 1],
      [252, "VIVITHKUMAR S", "2526J0935", "IT", "252", "Memora", "Explore cultural memory beyond textbook notes", 0, 0],
    ],
  },
  {
    number: 64,
    venue: "CG112",
    members: [
      [253, "PRAKASH K", "2426J1539", "IT", "253", "Notiva", "Coordinate neighbourhood notice board details easily", 1, 1],
      [254, "DHARANI N", "2626J0639", "IT", "254", "Talenta", "Organize community skill sharing requests efficiently", 1, 1],
      [255, "VENDHAN K", "2526J0928", "IT", "255", "Volenta", "Manage community volunteer matching and updates", 0, 0],
      [256, "RAKSHANA R", "2626J0700", "IT", "256", "Donora", "Organize community donation coordination fairly", 1, 1],
    ],
  },
  {
    number: 65,
    venue: "CG114",
    members: [
      [257, "RAGUL E", "2426J1544", "IT", "257", "Findora", "Coordinate neighbourhood lost and found items", 1, 1],
      [258, "SANJU RASHMIGAA S K", "2626J0710", "IT", "258", "Helpria", "Organize community help requests and updates", 1, 1],
      [259, "DHARSHANA S", "2526J0835", "IT", "259", "Eventra", "Manage community event planning and updates", 1, 1],
      [260, "MAYILANANDHAN B", "2426J1518", "IT", "260", "Fixora", "Manage apartment complaints fairly and promptly", 0, 0],
    ],
  },
  {
    number: 66,
    venue: "CG114",
    members: [
      [261, "HARINI V", "2426J1488", "IT", "261", "Visora", "Coordinate neighbourhood visitor log details easily", 0, 0],
      [262, "DHARSHIKA K", "2626J0644", "IT", "262", "Splitra", "Organize community shared expenses and updates", 1, 1],
      [263, "SUDHARSAN S", "2526J0906", "IT", "263", "IdeaNest", "Manage community suggestion box and updates", 0, 0],
      [264, "DHARSHINI T", "2626J0645", "IT", "264", "Polliva", "Manage community polls fairly and promptly", 1, 1],
    ],
  },
  {
    number: 67,
    venue: "CG114",
    members: [
      [265, "SADHANA C", "2426J1556", "IT", "265", "Doniva", "Coordinate neighbourhood blood donation reminders easily", 1, 1],
      [266, "DHARSHAN S", "2626J0640", "IT", "266", "Bookora", "Organize community book exchange requests efficiently", 1, 1],
      [267, "KAVIGAYATHRI M", "2526J0849", "IT", "267", "Shareva", "Manage community tool sharing and updates", 0, 0],
      [268, "S G PRASANNAVEL", "2626J0704", "IT", "268", "Rydora", "Manage carpool planning fairly and promptly", 1, 1],
    ],
  },
  {
    number: 68,
    venue: "CG114",
    members: [
      [269, "SAI VARSHINI K", "2426J1558", "IT", "269", "Greenora", "Coordinate neighbourhood community garden details easily", 1, 1],
      [270, "GAYATHRI V", "2626J0647", "IT", "270", "Cleana", "Organize cleanup campaign requests and updates", 1, 1],
      [271, "VIWIN M", "2526J0936", "IT", "271", "Trevia", "Manage community tree planting and updates", 0, 0],
      [272, "JEEVA P", "2426J1498", "IT", "272", "Celebra", "Manage community birthday calendar fairly", 0, 0],
    ],
  },
  {
    number: 69,
    venue: "CG114",
    members: [
      [273, "SASMITHA P", "2426J1560", "IT", "273", "Tevora", "Coordinate neighbourhood sports team details easily", 1, 1],
      [274, "HASHINI K", "2626J0653", "IT", "274", "Tourna", "Organize tournament planner requests and updates", 1, 1],
      [275, "SOWBHARNICA C S", "2526J0899", "IT", "275", "Callora", "Manage community emergency contacts and updates", 0, 0],
      [276, "JOSHIKA K", "2426J1499", "IT", "276", "Mentora", "Manage community tutor board fairly", 0, 0],
    ],
  },
  {
    number: 70,
    venue: "CG114",
    members: [
      [277, "SATHISH G", "2426J1561", "IT", "277", "Workiva", "Coordinate neighbourhood workshop organizer details easily", 1, 1],
      [278, "HEMANSI U", "2626J0654", "IT", "278", "Jobora", "Organize local jobs requests and updates", 1, 1],
      [279, "RITHIKA G", "2526J0877", "IT", "279", "Mealiva", "Manage community meal sharing and updates", 0, 0],
      [280, "JAYA SURYA R", "2426J1497", "IT", "280", "Petiva", "Manage community pet assistance fairly", 0, 0],
    ],
  },
  {
    number: 71,
    venue: "CG114",
    members: [
      [281, "SELVA KASTHURI S", "2426J1562", "IT", "281", "Coordina", "Coordinate neighbourhood festival coordination details easily", 1, 1],
      [282, "KANIKA V", "2626J0660", "IT", "282", "Maintena", "Organize maintenance scheduler requests and updates", 1, 1],
      [283, "SAKTHIVELU S", "2526J0885", "IT", "283", "Resoura", "Manage community resource sharing and updates", 0, 0],
      [284, "TARUN KUMAR R A", "2526J0914", "IT", "284", "Guidora", "Manage community mentorship fairly and promptly", 0, 0],
    ],
  },
  {
    number: 72,
    venue: "CG114",
    members: [
      [285, "SOWNDHARYA SRI J", "2426J1564", "IT", "285", "Walkiva", "Coordinate neighbourhood walking group details easily", 0, 0],
      [286, "KANISKA V", "2626J0661", "IT", "286", "Feedora", "Organize community feedback requests and updates", 1, 1],
      [287, "MANOJKUMAR P", "2526J0861", "IT", "287", "Progressa", "Manage community initiative tracker and updates", 1, 1],
      [288, "YASWANTH M", "2526J0937", "IT", "288", "Libora", "Manage community library fairly and promptly", 0, 0],
    ],
  },
  {
    number: 73,
    venue: "CG114",
    members: [
      [289, "SRIHARSHINI M", "2426J1567", "IT", "289", "Servixa", "Coordinate local service requests in neighbourhoods", 1, 1],
      [290, "KAVIN VIYAS P S", "2626J0663", "IT", "290", "Dativa", "Organize community calendar requests and updates", 1, 1],
      [291, "VIKAS B", "2526J0929", "IT", "291", "Surveyra", "Manage neighbourhood survey and keep informed", 1, 1],
      [292, "AKSHAYA T", "2626J0612", "IT", "292", "Connecta", "Manage community directory fairly and promptly", 1, 1],
    ],
  },
  {
    number: 74,
    venue: "CG114",
    members: [
      [293, "SRIVARSHNI M", "2426J1568", "IT", "293", "Benivo", "Organize government scheme information into steps", 1, 1],
      [294, "KAVYA R", "2626J0667", "IT", "294", "Eligia", "Present scholarship eligibility details in one place", 1, 1],
      [295, "SAHANA S", "2526J0883", "IT", "295", "Docura", "Provide accurate details for document checklists", 1, 1],
      [296, "JANAGANANTHINI P", "2426J1493", "IT", "296", "Civora", "Explain public service planner in steps", 0, 0],
    ],
  },
  {
    number: 75,
    venue: "CG107(Lab 3)",
    members: [
      [297, "ANAND D", "2426J1457", "IT", "297", "Visitra", "Organize office visit planner into steps", 0, 0],
      [298, "MOHAMMED ASFAAQ M", "2626J0677", "IT", "298", "Askiva", "Present public service FAQs in one place", 0, 0],
      [299, "SWETHA RAJENDRAN", "2526J0912", "IT", "299", "Comparex", "Provide accurate details for scheme comparison", 0, 0],
      [300, "SADHURMITHAA G J", "2626J0707", "IT", "300", "Pensiona", "Explain public pension guide in steps", 1, 1],
    ],
  },
  {
    number: 76,
    venue: "CG112",
    members: [
      [301, "SWATHIKA M", "2426J1570", "IT", "301", "Kisora", "Organize farmer benefits guidance into steps", 1, 1],
      [302, "MENAKA R", "2626J0675", "IT", "302", "Eduvia", "Present student benefits details in one place", 1, 1],
      [303, "V R DEVA DARSHAN", "2526J0919", "IT", "303", "Formly", "Provide accurate details for form guides", 0, 0],
      [304, "SAMPACKIYASEELAN I", "2626J0708", "IT", "304", "Certiva", "Explain certificate guide in accessible steps", 1, 1],
    ],
  },
  {
    number: 77,
    venue: "CG112",
    members: [
      [305, "SUWETHA K", "2426J1569", "IT", "305", "Duevia", "Organize public deadline tracker into steps", 1, 1],
      [306, "LIYANA K", "2626J0670", "IT", "306", "Resolvea", "Present grievance preparation details in one place", 1, 1],
      [307, "MADHAN P", "2526J0857", "IT", "307", "Compla", "Provide accurate details for civic complaints", 0, 0],
      [308, "KIRUTHIC M M", "2426J1508", "IT", "308", "Callvia", "Explain helpline organizer in accessible steps", 0, 0],
    ],
  },
  {
    number: 78,
    venue: "CG112",
    members: [
      [309, "YOKESH K", "2426J1579", "IT", "309", "Calendo", "Organize public holiday calendar into steps", 1, 1],
      [310, "SHALINI M", "2626J0711", "IT", "310", "Dayora", "Present working day calculator in one place", 1, 1],
      [311, "SRILEGA S", "2526J0902", "IT", "311", "Electra", "Provide accurate details for voter awareness", 0, 0],
      [312, "LALITHA N", "2426J1512", "IT", "312", "Gramvia", "Explain panchayat guide in accessible steps", 0, 0],
    ],
  },
  {
    number: 79,
    venue: "CG113",
    members: [
      [313, "DHARANI P", "2426J1475", "IT", "313", "Urbania", "Organize municipality guide into clear steps", 0, 0],
      [314, "HARINI SHREE K", "2626J0651", "IT", "314", "Vaulta", "Present document storage details in one place", 1, 1],
      [315, "YAZHINI B", "2526J0938", "IT", "315", "Savevia", "Provide accurate details for scheme bookmarks", 1, 1],
      [316, "RITHIKA S", "2626J0703", "IT", "316", "Alertia", "Explain notification organizer in accessible steps", 1, 1],
    ],
  },
  {
    number: 80,
    venue: "CG112",
    members: [
      [317, "GURU PRASANTH S", "2426J1485", "IT", "317", "Civquiz", "Organize civic quiz guidance into steps", 0, 0],
      [318, "HARIKA S", "2626J0650", "IT", "318", "Stepora", "Present process tracker details in one place", 1, 1],
      [319, "MEENAKSHI KIRUTHIKA M", "2526J0863", "IT", "319", "Calciva", "Provide accurate details for service costs", 0, 0],
      [320, "ANUKESH M", "2426J1458", "IT", "320", "Prepora", "Explain appointment checklist in accessible steps", 0, 0],
    ],
  },
  {
    number: 81,
    venue: "CG107(Lab 3)",
    members: [
      [321, "GURUVISHNU S", "2426J1486", "IT", "321", "Expirea", "Organize document expiry guidance into steps", 0, 0],
      [322, "MOHNISH M", "2626J0679", "IT", "322", "Termiva", "Present civic glossary details in one place", 1, 1],
      [323, "DHARSAN P", "2526J0832", "IT", "323", "Knowvia", "Provide accurate details for government learning", 0, 0],
      [324, "ASWIK H", "2426J1464", "IT", "324", "Querya", "Explain service questions in accessible steps", 0, 0],
    ],
  },
  {
    number: 82,
    venue: "CG107(Lab 3)",
    members: [
      [325, "DHANYA M S", "2426J1474", "IT", "325", "Scheduva", "Organize public scheme calendar into steps", 0, 0],
      [326, "NIRESH KUMAR K", "2626J0687", "IT", "326", "Cardvia", "Present civic flashcards in one place", 1, 1],
      [327, "DEEPANA M", "2526J0826", "IT", "327", "Applya", "Provide accurate details for application organizer", 1, 1],
      [328, "ATHITH.T", "2426J1466", "IT", "328", "Citora", "Explain citizen checklist in accessible steps", 0, 0],
    ],
  },
  {
    number: 83,
    venue: "CG113",
    members: [
      [329, "LOKITHA T", "2426J1513", "IT", "329", "Servora", "Organize service categories into clear steps", 1, 1],
      [330, "NIVEDHARSHANA R", "2626J0695", "IT", "330", "Infovia", "Present public information cards in one place", 1, 1],
      [331, "MANIKANDAN R", "2526J0860", "IT", "331", "Playvia", "Provide accurate details for civic games", 1, 1],
      [332, "CHARU DESNA S", "2426J1469", "IT", "332", "Guidiva", "Explain citizen guide in accessible steps", 0, 0],
    ],
  },
  {
    number: 84,
    venue: "CG112",
    members: [
      [333, "MANASA M", "2426J1516", "IT", "333", "Fairly", "Explain consumer rights in plain language", 0, 0],
      [334, "GOKUL G", "2626J0649", "IT", "334", "Roadiva", "Simplify legal traffic rules for learners", 1, 1],
      [335, "DHARSHAN M G", "2526J0833", "IT", "335", "Shielda", "Offer clear cyber safety educational content", 1, 1],
      [336, "NIVETHA V", "2526J0868", "IT", "336", "Scamora", "Provide structured scam awareness learning resources", 0, 0],
    ],
  },
  {
    number: 85,
    venue: "CG112",
    members: [
      [337, "KANISRITHAN P", "2426J1504", "IT", "337", "Phishly", "Explain phishing detection in plain language", 0, 0],
      [338, "RAMESH S", "2626J0701", "IT", "338", "Privora", "Simplify digital privacy concepts for learners", 1, 1],
      [339, "PRANAVEEGA M", "2526J0869", "IT", "339", "Buywise", "Offer clear online shopping safety content", 1, 1],
      [340, "DHANISHA.S", "2426J1472", "IT", "340", "Warranta", "Provide structured warranty awareness learning resources", 0, 0],
    ],
  },
  {
    number: 86,
    venue: "CG112",
    members: [
      [341, "Diksha C", "2426J1479", "IT", "341", "Refundia", "Explain refund awareness in plain language", 0, 0],
      [342, "SANDHIYA V R", "2626J0709", "IT", "342", "Rentora", "Simplify tenant awareness rights for learners", 1, 1],
      [343, "PRANEETH T", "2526J0870", "IT", "343", "Workora", "Offer clear employee rights educational content", 0, 0],
      [344, "DHANUSHIYA.C", "2426J1473", "IT", "344", "Learna", "Provide structured student rights learning resources", 0, 0],
    ],
  },
  {
    number: 87,
    venue: "CG112",
    members: [
      [345, "LAKSHITHA M", "2426J1511", "IT", "345", "Childa", "Explain child rights in plain language", 0, 0],
      [346, "NIVIKSHA R", "2626J0696", "IT", "346", "Carevia", "Simplify senior rights concepts for learners", 1, 1],
      [347, "AJAY R", "2526J0809", "IT", "347", "Safely", "Offer clear safety rights educational content", 1, 1],
      [348, "GOKUL.J", "2426J1482", "IT", "348", "Freedia", "Provide structured fundamental rights learning resources", 0, 0],
    ],
  },
  {
    number: 88,
    venue: "CG107(Lab 3)",
    members: [
      [349, "CHITRA. S", "2426J1470", "IT", "349", "Dutyra", "Explain fundamental duties in plain language", 0, 0],
      [350, "SRIDEVI S", "2626J0716", "IT", "350", "Constita", "Simplify constitution basics for everyday learners", 1, 1],
      [351, "ABISHEKRAJ P V", "2526J0808", "IT", "351", "Lexiva", "Offer clear legal dictionary educational content", 0, 0],
      [352, "GOWTHAM Y", "2426J1483", "IT", "352", "Courta", "Provide structured court terms learning resources", 0, 0],
    ],
  },
  {
    number: 89,
    venue: "CG113",
    members: [
      [353, "KEERTHANA S", "2426J1506", "IT", "353", "Signora", "Explain traffic signs in plain language", 0, 0],
      [354, "VEERAKUMAR S", "2626J0731", "IT", "354", "Responda", "Simplify accident response steps for learners", 1, 1],
      [355, "AJEETH K", "2526J0810", "IT", "355", "Reporta", "Offer clear cybercrime reporting educational content", 0, 0],
      [356, "JESIMA J", "2526J0847", "IT", "356", "Claimora", "Provide structured complaint preparation learning resources", 0, 0],
    ],
  },
  {
    number: 90,
    venue: "CG107(Lab 3)",
    members: [
      [357, "KIPSONSAMUVEL A", "2426J1507", "IT", "357", "Evidora", "Explain fraud evidence in plain language", 0, 0],
      [358, "VISHNU PRANAV S", "2626J0735", "IT", "358", "Sociala", "Simplify social media safety for learners", 1, 1],
      [359, "AKASH S", "2526J0811", "IT", "359", "Passora", "Offer clear password safety educational content", 0, 0],
      [360, "SURUTHIKA L", "2526J0909", "IT", "360", "PaySafe", "Provide structured UPI safety learning resources", 0, 0],
    ],
  },
  {
    number: 91,
    venue: "CF115",
    members: [
      [361, "MEGHA VARSHINI B", "2426J1519", "IT", "361", "Cashora", "Explain ATM safety in plain language", 0, 0],
      [362, "YUGAVIKASINI A", "2626J0740", "IT", "362", "JobShield", "Simplify fake job detection for learners", 0, 0],
      [363, "AKSHAYA CHELLADURAI", "2526J0812", "IT", "363", "Webora", "Offer clear fake website detection content", 0, 0],
      [364, "DHARANEESH S S", "2526J0830", "IT", "364", "Loanwise", "Provide structured fake loan awareness resources", 0, 0],
    ],
  },
  {
    number: 92,
    venue: "CG107(Lab 3)",
    members: [
      [365, "ABINIVESH.S", "2426J1452", "IT", "365", "Traceva", "Explain digital footprint in plain language", 0, 0],
      [366, "AKSHAYA V", "2626J0613", "IT", "366", "Casevia", "Simplify legal scenarios for everyday learners", 0, 0],
      [367, "ARUN BHARATHI B A", "2526J0816", "IT", "367", "Lawcards", "Offer clear legal flashcards educational content", 0, 0],
      [368, "SUBIKSHA R", "2526J0903", "IT", "368", "Lawquiz", "Provide structured legal quiz learning resources", 0, 0],
    ],
  },
  {
    number: 93,
    venue: "CG112",
    members: [
      [369, "AKSHAYA J", "2426J1456", "IT", "369", "Guardia", "Explain online safety checklist in plain language", 0, 0],
      [370, "ANGALA EASWARI M", "2626J0614", "IT", "370", "Rightly", "Simplify rights comparison concepts for learners", 1, 1],
      [371, "B DHANANJAY", "2526J0817", "IT", "371", "Awareva", "Offer clear safety learning educational content", 0, 0],
      [372, "SUDHAKARAN C", "2526J0904", "IT", "372", "Trackiva", "Provide structured awareness tracker learning resources", 1, 1],
    ],
  },
  {
    number: 94,
    venue: "CF115",
    members: [
      [373, "JANANI E", "2426J1494", "IT", "373", "ReadyBox", "Organize emergency kit preparedness and actions", 0, 0],
      [374, "ANISH V", "2626J0615", "IT", "374", "FamPlan", "Explain family emergency plan safety steps", 1, 1],
      [375, "BALAGOWTHAM G", "2526J0818", "IT", "375", "Flooda", "Organize flood preparation safety and steps", 0, 0],
      [376, "SUDHAKSHINA V", "2526J0905", "IT", "376", "Quakely", "Provide earthquake safety readiness and actions", 1, 1],
    ],
  },
  {
    number: 95,
    venue: "CG107(Lab 3)",
    members: [
      [377, "DHARSHINI R", "2426J1477", "IT", "377", "Stormia", "Organize cyclone preparation guidance and actions", 0, 0],
      [378, "ANUGRAHA S", "2626J0616", "IT", "378", "Exitra", "Explain fire escape safety preparation steps", 1, 1],
      [379, "BARANITHARAN L", "2526J0819", "IT", "379", "Voltiva", "Organize lightning safety information and steps", 0, 0],
      [380, "SUJAN S", "2526J0907", "IT", "380", "Cooliva", "Provide heatwave safety readiness and actions", 0, 0],
    ],
  },
  {
    number: 96,
    venue: "CG107(Lab 3)",
    members: [
      [381, "GUGAN R", "2426J1484", "IT", "381", "SlopeSafe", "Organize landslide safety guidance and actions", 0, 0],
      [382, "SHRUTI M K", "2626J0714", "IT", "382", "Waveguard", "Explain tsunami safety preparation and steps", 1, 1],
      [383, "BARATHKUMAR R", "2526J0820", "IT", "383", "AlertBook", "Organize emergency contact directory and steps", 0, 0],
      [384, "DHANALAXSHMI M S", "2626J0635", "IT", "384", "Evacora", "Provide home evacuation readiness and actions", 1, 1],
    ],
  },
  {
    number: 97,
    venue: "CF115",
    members: [
      [385, "GEERTHANA. K", "2426J1481", "IT", "385", "SchoolSafe", "Organize school evacuation guidance and actions", 0, 0],
      [386, "ASWATH R", "2626J0619", "IT", "386", "OfficeExit", "Explain office evacuation safety preparation steps", 1, 1],
      [387, "BRINDHA DEVI M", "2526J0822", "IT", "387", "Sheltera", "Organize shelter information and safety steps", 0, 0],
      [388, "NAVEEN KRISHNAA D", "2626J0684", "IT", "388", "Aidora", "Provide first aid readiness and actions", 1, 1],
    ],
  },
  {
    number: 98,
    venue: "CG107(Lab 3)",
    members: [
      [389, "DINESH K", "2426J1480", "IT", "389", "Aidquiz", "Organize first aid quiz and preparedness", 0, 0],
      [390, "AVINESHWARAN N", "2626J0620", "IT", "390", "Firewise", "Explain fire extinguisher safety preparation steps", 1, 1],
      [391, "CHARUNETHRA A R", "2526J0823", "IT", "391", "Bagora", "Organize emergency bag safety and steps", 1, 1],
      [392, "THARANYA R", "2426J1572", "IT", "392", "FoodPrep", "Provide emergency food readiness and actions", 0, 0],
    ],
  },
  {
    number: 99,
    venue: "CG112",
    members: [
      [393, "HARISH SARAVANAN S", "2426J1489", "IT", "393", "Hydra", "Organize emergency water guidance and actions", 0, 0],
      [394, "JANAVARSHAN E", "2626J0657", "IT", "394", "Meetora", "Explain family meeting point safety steps", 1, 1],
      [395, "ANISHA S", "2526J0815", "IT", "395", "Drillora", "Organize disaster drill safety and steps", 1, 1],
      [396, "DAANYA R", "2526J0824", "IT", "396", "DrillEdu", "Provide school safety drill readiness actions", 1, 1],
    ],
  },
  {
    number: 100,
    venue: "CG107(Lab 3)",
    members: [
      [397, "DHIYANESH S", "2426J1478", "IT", "397", "CheckSafe", "Organize workplace inspection guidance and actions", 0, 0],
      [398, "DEEPAK SURVESH N.J", "2626J0625", "IT", "398", "Riskora", "Explain home risk check safety steps", 1, 1],
      [399, "LEKHASRI B", "2526J0854", "IT", "399", "Stocka", "Organize supply inventory safety and steps", 0, 0],
      [400, "HARSAVARDHINI M", "2526J0842", "IT", "400", "Volentra", "Provide volunteer registration readiness and actions", 0, 0],
    ],
  },
  {
    number: 101,
    venue: "CF115",
    members: [
      [401, "BUVANESHWARAN K", "2426J1468", "IT", "401", "Relieva", "Organize relief materials guidance and actions", 0, 0],
      [402, "VIGNESHWARAN K", "2626J0732", "IT", "402", "Distriba", "Explain relief distribution safety preparation steps", 1, 1],
      [403, "SWATHIKA P K", "2526J0911", "IT", "403", "Capora", "Organize shelter capacity information and steps", 0, 0],
      [404, "HARSHITHA G C", "2526J0843", "IT", "404", "Readya", "Provide preparedness score readiness and actions", 0, 0],
    ],
  },
  {
    number: 102,
    venue: "CG107(Lab 3)",
    members: [
      [405, "HARIDEEPAK.S", "2426J1487", "IT", "405", "RescuePlay", "Organize emergency decision game and preparedness", 0, 0],
      [406, "KAVYA M", "2626J0664", "IT", "406", "Disastera", "Explain disaster encyclopedia safety preparation steps", 1, 1],
      [407, "PRASANNA M S", "2526J0871", "IT", "407", "Posterly", "Organize safety posters information and steps", 0, 0],
      [408, "RAM VARSHINI G S", "2526J0876", "IT", "408", "Checkora", "Provide emergency checklist readiness and actions", 0, 0],
    ],
  },
  {
    number: 103,
    venue: "CG106(Lab 4)",
    members: [
      [409, "HRITHIK D", "2426J1492", "IT", "409", "Safecal", "Organize emergency calendar guidance and actions", 0, 0],
      [410, "THILAKAVATHI T", "2426J1574", "IT", "410", "Discard", "Explain disaster flashcards safety preparation steps", 0, 0],
      [411, "DEEPAN P", "2526J0825", "IT", "411", "Rescuva", "Organize rescue learning information and steps", 0, 0],
      [412, "THARUNIKA J", "2526J0915", "IT", "412", "Safora", "Provide safety progress readiness and actions", 1, 1],
    ],
  },
  {
    number: 104,
    venue: "CF115",
    members: [
      [413, "ARUN PRASATH S", "2426J1460", "IT", "413", "Lexivo", "Practice vocabulary builder with clear examples", 0, 0],
      [414, "CHARU HASINI M", "2626J0623", "IT", "414", "Translia", "Learn Tamil English dictionary in one place", 1, 1],
      [415, "DEEPASRI V", "2526J0827", "IT", "415", "Wordiva", "Improve daily word knowledge with practice", 0, 0],
      [416, "KEERTHIVASAN K", "2526J0852", "IT", "416", "Picword", "Explore picture vocabulary with interactive practice", 0, 0],
    ],
  },
  {
    number: 105,
    venue: "CG106(Lab 4)",
    members: [
      [417, "KAVIN KUMAR S", "2426J1505", "IT", "417", "Spellora", "Practice spelling with clear guided examples", 0, 0],
      [418, "DEEPIKA P", "2626J0627", "IT", "418", "Speakora", "Learn pronunciation with organized practice resources", 1, 1],
      [419, "DEEPIKA S", "2526J0828", "IT", "419", "Sentora", "Improve sentence builder skills with practice", 1, 1],
      [420, "RITHANYA S", "2626J0702", "IT", "420", "Matchora", "Explore word matching with interactive practice", 1, 1],
    ],
  },
  {
    number: 106,
    venue: "CG106(Lab 4)",
    members: [
      [421, "ARICHANDRAN.S", "2426J1459", "IT", "421", "Oppora", "Practice opposite words with clear examples", 0, 0],
      [422, "DEEPIKA LAKSHMI M", "2626J0629", "IT", "422", "Synora", "Learn synonyms with organized practice resources", 1, 1],
      [423, "DHANYASRI P U", "2526J0829", "IT", "423", "Antora", "Improve antonyms knowledge with everyday practice", 0, 0],
      [424, "TAMILANBU S", "2526J0913", "IT", "424", "Scramvia", "Explore word scramble with interactive practice", 0, 0],
    ],
  },
  {
    number: 107,
    venue: "CG106(Lab 4)",
    members: [
      [425, "MEHAVARTHINI S K", "2426J1520", "IT", "425", "Letterly", "Practice missing letters with clear examples", 1, 1],
      [426, "DEEPIKA K", "2626J0626", "IT", "426", "Grammora", "Learn grammar practice in one place", 1, 1],
      [427, "DHARANISH S", "2526J0831", "IT", "427", "Tensiva", "Improve tense learning with everyday practice", 0, 0],
      [428, "THIRUKARTHIKEYAN K", "2526J0916", "IT", "428", "Lingua", "Explore translation challenge with interactive practice", 0, 0],
    ],
  },
  {
    number: 108,
    venue: "CG106(Lab 4)",
    members: [
      [429, "MITHIL KUMAR K", "2426J1521", "IT", "429", "Talkora", "Practice conversation skills with clear examples", 1, 1],
      [430, "THARIKA J", "2626J0727", "IT", "430", "Vervia", "Learn interview practice in one place", 1, 1],
      [431, "RITHIKAA R", "2526J0879", "IT", "431", "Flasha", "Improve vocabulary flashcards with everyday practice", 1, 1],
      [432, "THIRUNAGESHWARAN M", "2526J0917", "IT", "432", "Lingora", "Explore language progress with interactive practice", 0, 0],
    ],
  },
  {
    number: 109,
    venue: "CG106(Lab 4)",
    members: [
      [433, "MITHUN RAJ S", "2426J1523", "IT", "433", "Handiva", "Explore regional handicraft marketplace in app", 1, 1],
      [434, "DEEPAK K", "2626J0624", "IT", "434", "Measora", "Explore traditional measurement systems and culture", 1, 1],
      [435, "DHARSHAN T", "2526J0834", "IT", "435", "Etiqora", "Discover cultural etiquette and preserve heritage", 0, 0],
      [436, "UDHAYA JEETH KUMAR J V", "2526J0918", "IT", "436", "Dialora", "Explore regional dialects archive beyond notes", 0, 0],
    ],
  },
  {
    number: 110,
    venue: "CF115",
    members: [
      [437, "MUTHU MANIKANDAN S", "2426J1525", "IT", "437", "Voicera", "Explore oral history recorder in app", 1, 1],
      [438, "DEEPTHI A P", "2626J0630", "IT", "438", "Symbola", "Explore cultural symbol encyclopedia and heritage", 1, 1],
      [439, "DHARSHINI S", "2526J0836", "IT", "439", "Weavora", "Discover traditional textile patterns and heritage", 0, 0],
      [440, "SHANJAI A", "2626J0712", "IT", "440", "Seasonia", "Explore seasonal customs beyond textbook notes", 1, 1],
    ],
  },
  {
    number: 111,
    venue: "CG106(Lab 4)",
    members: [
      [441, "NIKITHA N", "2426J1526", "IT", "441", "Routevia", "Explore historic trade routes in app", 1, 1],
      [442, "DEVA SHRE A A", "2626J0632", "IT", "442", "Sportiva", "Explore traditional sports origins and culture", 1, 1],
      [443, "DINESH B", "2526J0837", "IT", "443", "Museora", "Discover cultural museum activity book heritage", 0, 0],
      [444, "SHIVASREE N", "2626J0713", "IT", "444", "Conserva", "Explore heritage conservation basics beyond notes", 1, 1],
    ],
  },
  {
    number: 112,
    venue: "CF112",
    members: [
      [445, "NAVEEN PRAKASH K", "2426J1530", "IT", "445", "Dyeora", "Explore traditional dyeing methods in app", 1, 1],
      [446, "DHANABAL R", "2626J0634", "IT", "446", "Motifly", "Explore cultural motif designer and culture", 1, 1],
      [447, "JESIGA SHRI P", "2526J0846", "IT", "447", "Preserva", "Discover historic food preservation and heritage", 0, 0],
      [448, "AMIRTHA V", "2526J0814", "IT", "448", "Attirra", "Explore cultural wedding attire planner notes", 0, 0],
    ],
  },
  {
    number: 113,
    venue: "CG106(Lab 4)",
    members: [
      [449, "NAVEENYA S", "2426J1531", "IT", "449", "Stageva", "Explore folk performance planner in app", 1, 1],
      [450, "DHANYA R", "2626J0636", "IT", "450", "Sitewise", "Explore heritage site etiquette and culture", 1, 1],
      [451, "SUPRATHIK B", "2526J0908", "IT", "451", "Rhymera", "Discover traditional children rhymes and heritage", 0, 0],
      [452, "ASVATTHAN G P", "2626J0618", "IT", "452", "Giftora", "Explore cultural gift customs beyond notes", 1, 1],
    ],
  },
  {
    number: 114,
    venue: "CF112",
    members: [
      [453, "NIDHARSHANA M", "2426J1532", "IT", "453", "Worktale", "Explore historic occupations in one app", 1, 1],
      [454, "KIRUBANATH P", "2626J0668", "IT", "454", "Matera", "Explore regional art materials and culture", 1, 1],
      [455, "KAMALESHWARAN G", "2526J0848", "IT", "455", "Heritex", "Discover cultural heritage glossary and heritage", 0, 0],
      [456, "SIVAVARSHINI R", "2626J0715", "IT", "456", "Boatora", "Explore traditional boat building beyond notes", 1, 1],
    ],
  },
  {
    number: 115,
    venue: "CG106(Lab 4)",
    members: [
      [457, "PRANAV N", "2426J1540", "IT", "457", "Bazario", "Explore historic market life in app", 1, 1],
      [458, "DHARANEESH D", "2626J0637", "IT", "458", "Pledora", "Explore cultural preservation pledge and culture", 1, 1],
      [459, "KAVIYA N", "2526J0850", "IT", "459", "Chariva", "Discover traditional story characters and heritage", 1, 1],
      [460, "SRINETHRA M", "2626J0717", "IT", "460", "Notelya", "Explore cultural research notebook beyond notes", 1, 1],
    ],
  },
  {
    number: 116,
    venue: "CG106(Lab 4)",
    members: [
      [461, "PRASANDH M", "2426J1542", "IT", "461", "Skillora", "Coordinate community skill directory in neighbourhoods", 1, 1],
      [462, "DHARANEESH R C", "2626J0638", "IT", "462", "Equiply", "Organize shared equipment booking requests efficiently", 1, 1],
      [463, "KAVIYA SRI S", "2526J0851", "IT", "463", "Minuteva", "Manage community meeting minutes and updates", 0, 0],
      [464, "SUDESHNA N", "2626J0718", "IT", "464", "Quietra", "Manage neighbourhood noise log fairly", 1, 1],
    ],
  },
  {
    number: 117,
    venue: "CG106(Lab 4)",
    members: [
      [465, "PRANITHA S K", "2426J1541", "IT", "465", "Notilingo", "Coordinate community notice translation details easily", 1, 1],
      [466, "DHARSHANA K", "2626J0641", "IT", "466", "Bizora", "Organize local business directory requests efficiently", 1, 1],
      [467, "KISHORE A", "2526J0853", "IT", "467", "Harvestly", "Manage community garden harvest log updates", 0, 0],
      [468, "SUDHARSHAN J V", "2626J0719", "IT", "468", "Fareva", "Manage shared ride cost splitter fairly", 1, 1],
    ],
  },
  {
    number: 118,
    venue: "CG106(Lab 4)",
    members: [
      [469, "PRIYADHARSHINI S", "2426J1543", "IT", "469", "Classora", "Coordinate community class registration details easily", 0, 0],
      [470, "DHARSHANA K", "2626J0642", "IT", "470", "Accessly", "Organize neighbourhood accessibility feedback requests efficiently", 1, 1],
      [471, "LOKESHSAN M L", "2526J0856", "IT", "471", "Pawvia", "Manage community pet directory and updates", 0, 0],
      [472, "SUJITH M", "2626J0720", "IT", "472", "Mendora", "Manage local repair recommendations fairly", 1, 1],
    ],
  },
  {
    number: 119,
    venue: "CF112",
    members: [
      [473, "RAHUL M", "2426J1546", "IT", "473", "Carecircle", "Coordinate community childcare exchange details easily", 1, 1],
      [474, "DHARSHEEN S", "2626J0643", "IT", "474", "Pantriva", "Organize shared pantry inventory requests efficiently", 1, 1],
      [475, "MADHU SRI S T", "2526J0858", "IT", "475", "Ackora", "Manage community notice acknowledgement and updates", 1, 1],
      [476, "SUJITHA M", "2626J0721", "IT", "476", "Votevia", "Manage neighbourhood improvement voting fairly", 1, 1],
    ],
  },
  {
    number: 120,
    venue: "CF112",
    members: [
      [477, "RISHIKESH R S", "2426J1548", "IT", "477", "Assetra", "Coordinate community asset register details easily", 1, 1],
      [478, "DHIVYA SHREE R", "2626J0646", "IT", "478", "Checkiva", "Organize local event check in efficiently", 1, 1],
      [479, "AKSHAYA V", "2526J0813", "IT", "479", "Fundora", "Manage community fund transparency and updates", 1, 1],
      [480, "SURYA PRAKASH A", "2626J0722", "IT", "480", "Waterva", "Manage neighbourhood water outage log fairly", 1, 1],
    ],
  },
  {
    number: 121,
    venue: "CG106(Lab 4)",
    members: [
      [481, "SANGEETH SRIGAR M", "2426J1559", "IT", "481", "Recycla", "Coordinate community recycling record details easily", 1, 1],
      [482, "GOKILA D S", "2626J0648", "IT", "482", "Wallora", "Organize community art wall requests efficiently", 1, 1],
      [483, "MARIMUTHU T", "2526J0862", "IT", "483", "Pastora", "Manage local history contributions and updates", 0, 0],
      [484, "SWETHA S", "2626J0723", "IT", "484", "Gearora", "Manage sports equipment checkout fairly", 1, 1],
    ],
  },
  {
    number: 122,
    venue: "CG106(Lab 4)",
    members: [
      [485, "LAKSHANA R", "2426J1510", "IT", "485", "Gatherly", "Coordinate community meal event planner easily", 0, 0],
      [486, "HARISH V", "2626J0652", "IT", "486", "Pickora", "Organize local recycling pickup calendar efficiently", 1, 1],
      [487, "MOHAMED ANSAR S", "2526J0864", "IT", "487", "Ideava", "Manage community project ideas board updates", 0, 0],
      [488, "VAANMATHI M", "2526J0920", "IT", "488", "Hourvia", "Manage community volunteer hours log fairly", 0, 0],
    ],
  },
  {
    number: 123,
    venue: "CG106(Lab 4)",
    members: [
      [489, "RITHIKA N", "2426J1551", "IT", "489", "Civilingo", "Organize public office document translator steps", 0, 0],
      [490, "THANUSHA S", "2626J0724", "IT", "490", "Voicevia", "Present public service feedback draft details", 1, 1],
      [491, "ROHITH T", "2526J0880", "IT", "491", "Plainora", "Provide accurate details for notice simplifier", 1, 1],
      [492, "VIVIN G K", "2626J0736", "IT", "492", "Officely", "Explain government office directory in steps", 1, 1],
    ],
  },
  {
    number: 124,
    venue: "CG106(Lab 4)",
    members: [
      [493, "ROKESH S", "2426J1552", "IT", "493", "Civaccess", "Organize public service accessibility checklist steps", 1, 1],
      [494, "ILAMATHI M", "2626J0655", "IT", "494", "Feeora", "Present public application fee record details", 1, 1],
      [495, "NAVINA R", "2526J0866", "IT", "495", "Govmark", "Provide accurate details for website bookmarks", 0, 0],
      [496, "THARANEESH V M", "2626J0725", "IT", "496", "Processa", "Explain public service process dictionary steps", 1, 1],
    ],
  },
  {
    number: 125,
    venue: "CG107(Lab 3)",
    members: [
      [497, "ASWANTH R", "2426J1463", "IT", "497", "Filevia", "Organize government document naming helper steps", 0, 0],
      [498, "NITHISH PRANAV AK", "2626J0693", "IT", "498", "Civiclock", "Present public meeting calendar in place", 1, 1],
      [499, "NIVETHA K S", "2526J0867", "IT", "499", "Civnote", "Provide accurate details for participation journal", 1, 1],
      [500, "THARIKA A", "2626J0726", "IT", "500", "Qualiva", "Explain public service eligibility terms steps", 1, 1],
    ],
  },
  {
    number: 126,
    venue: "CG107(Lab 3)",
    members: [
      [501, "RITHIK RAJA R", "2426J1550", "IT", "501", "Followa", "Organize application follow up letter builder", 1, 1],
      [502, "NITYASREE T V", "2626J0694", "IT", "502", "Transcheck", "Present document translation checklist in place", 1, 1],
      [503, "SRIDEVIKA R", "2526J0901", "IT", "503", "Civicard", "Provide accurate details for service comparison", 0, 0],
      [504, "VIVINKUMAR S", "2526J0934", "IT", "504", "SchemeLog", "Explain government scheme change log steps", 0, 0],
    ],
  },
  {
    number: 127,
    venue: "CF112",
    members: [
      [505, "RITHANYA S", "2426J1549", "IT", "505", "Visitnote", "Organize public office visit notes steps", 1, 1],
      [506, "JAYAPRAKASH M", "2626J0658", "IT", "506", "Gapora", "Present citizen document gap checker details", 1, 1],
      [507, "PRATHIYUKSHAA R S", "2526J0872", "IT", "507", "Civispeak", "Provide accurate details for language practice", 0, 0],
      [508, "THARUN S", "2626J0728", "IT", "508", "Factiva", "Explain civic myth vs fact learning", 1, 1],
    ],
  },
  {
    number: 128,
    venue: "CG105(Lab 5)",
    members: [
      [509, "SHRIMATHI K", "2426J1563", "IT", "509", "Sourceva", "Organize public information source checker steps", 1, 1],
      [510, "JEKATH KUMAR K L", "2626J0659", "IT", "510", "Prepclock", "Present service preparation timer in place", 1, 1],
      [511, "PRETHIGA THULASIMANI", "2526J0873", "IT", "511", "Civiscene", "Provide accurate details for rights scenarios", 0, 0],
      [512, "THUJAN J", "2626J0729", "IT", "512", "ApplyBudget", "Explain public application expense planner steps", 1, 1],
    ],
  },
  {
    number: 129,
    venue: "CG105(Lab 5)",
    members: [
      [513, "SRIHARINI S", "2426J1566", "IT", "513", "Circulara", "Organize government circular archive into steps", 1, 1],
      [514, "KAVIN V", "2626J0662", "IT", "514", "Remindva", "Present public service reminder sharing details", 1, 1],
      [515, "RAHUL G", "2526J0874", "IT", "515", "Civpath", "Provide accurate details for learning path", 0, 0],
      [516, "S MADUMITHA", "2426J1554", "IT", "516", "Tripfee", "Explain office visit cost planner steps", 0, 0],
    ],
  },
  {
    number: 130,
    venue: "CG105(Lab 5)",
    members: [
      [517, "VIBIN S", "2426J1578", "IT", "517", "Depora", "Explain rental deposit record keeper plainly", 1, 1],
      [518, "JANANIKA A", "2626J0656", "IT", "518", "Buylog", "Simplify digital purchase record book concepts", 1, 1],
      [519, "RAKSHITA S", "2526J0875", "IT", "519", "Consenta", "Offer clear consent awareness scenario content", 0, 0],
      [520, "YASWANTH S", "2626J0738", "IT", "520", "Worklogix", "Provide structured workplace incident log resources", 1, 1],
    ],
  },
  {
    number: 131,
    venue: "CG105(Lab 5)",
    members: [
      [521, "SWETHA K", "2426J1571", "IT", "521", "SafeTrace", "Explain online harassment record in plain", 1, 1],
      [522, "KAVYA M", "2626J0665", "IT", "522", "Recovera", "Simplify digital account recovery checklist concepts", 1, 1],
      [523, "SIVAPRASATH N", "2526J0898", "IT", "523", "Photora", "Offer clear public photography awareness content", 0, 0],
      [524, "VAISHNAV S P", "2526J0921", "IT", "524", "Copywise", "Provide structured student copyright basics resources", 0, 0],
    ],
  },
  {
    number: 132,
    venue: "CF112",
    members: [
      [525, "THARIKA H", "2426J1573", "IT", "525", "SafeNote", "Harassment evidence is scattered, so a simple incident log keeps it organized.", 1, 1],
      [526, "KAVYA M", "2626J0666", "IT", "526", "RegainID", "Locked-out users don't know what to do, so guided checklists walk them through recovery.", 1, 1],
      [527, "RITHIKA RAJESH", "2526J0878", "IT", "527", "LensRight", "People are unsure of public photography rules, so clear examples explain them.", 0, 0],
      [528, "VISHAKAN V", "2626J0733", "IT", "528", "CiteSmart", "Students misuse copyrighted material, so simple basics teach correct use.", 1, 1],
    ],
  },
  {
    number: 133,
    venue: "CG105(Lab 5)",
    members: [
      [529, "DHARSHINI M", "2426J1476", "IT", "529", "Licensia", "Explain creative commons license guide plainly", 1, 1],
      [530, "NITHARSHANA S", "2626J0692", "IT", "530", "Marketra", "Simplify online marketplace dispute log concepts", 1, 1],
      [531, "SIVANATHAN R C", "2526J0897", "IT", "531", "Cancelio", "Offer clear subscription cancellation tracker content", 0, 0],
      [532, "YOGESH V S", "2526J0939", "IT", "532", "Breachly", "Provide structured data breach response checklist", 1, 1],
    ],
  },
  {
    number: 134,
    venue: "CF112",
    members: [
      [533, "THIYODAR RICHARD R", "2426J1575", "IT", "533", "Wifiwise", "Explain public wifi safety learning plainly", 1, 1],
      [534, "KROSHIK P", "2626J0669", "IT", "534", "PreservaLaw", "Simplify digital evidence preservation guide concepts", 1, 1],
      [535, "NAVATHARANI K R", "2526J0865", "IT", "535", "CompareBuy", "Offer clear consumer purchase comparison content", 0, 0],
      [536, "VAISHNAVI K", "2526J0922", "IT", "536", "Workterms", "Provide structured work agreement glossary resources", 1, 1],
    ],
  },
  {
    number: 135,
    venue: "CG105(Lab 5)",
    members: [
      [537, "SABARI VELAN D", "2426J1555", "IT", "537", "CounselPrep", "Explain legal appointment preparation in plain", 1, 1],
      [538, "NIRANJANA E", "2626J0686", "IT", "538", "Peacevia", "Simplify neighbour dispute communication helper concepts", 1, 1],
      [539, "S DEVAGURU", "2526J0881", "IT", "539", "Termwise", "Offer clear online terms notes content", 0, 0],
      [540, "VARSHA S", "2526J0925", "IT", "540", "Impersona", "Provide structured digital impersonation awareness resources", 0, 0],
    ],
  },
  {
    number: 136,
    venue: "CG105(Lab 5)",
    members: [
      [541, "RUBASREE K S", "2426J1553", "IT", "541", "StandUpa", "Explain school bullying reporting preparation plainly", 1, 1],
      [542, "MADHAN K R", "2626J0672", "IT", "542", "Policyva", "Simplify workplace policy acknowledgement log concepts", 1, 1],
      [543, "SACHINRAAM S S", "2526J0882", "IT", "543", "Datacheck", "Offer clear personal data sharing checklist", 0, 0],
      [544, "VARSHANAA S K", "2626J0705", "IT", "544", "Paywise", "Provide structured payment request safety resources", 0, 0],
    ],
  },
  {
    number: 137,
    venue: "CG105(Lab 5)",
    members: [
      [545, "RAGUNANDHAN G", "2426J1545", "IT", "545", "Claimline", "Explain consumer complaint timeline in plain", 1, 1],
      [546, "MADHUMITHA N", "2626J0673", "IT", "546", "Aidlink", "Simplify legal aid resource directory concepts", 1, 1],
      [547, "SAIKRISHNA S", "2526J0884", "IT", "547", "Clausewise", "Offer clear public contract reading practice", 0, 0],
      [548, "YOGESHWARI R", "2626J0739", "IT", "548", "SilverSafe", "Provide structured digital safety for elders", 1, 1],
    ],
  },
  {
    number: 138,
    venue: "CG105(Lab 5)",
    members: [
      [549, "VASANTHASRI V", "2426J1577", "IT", "549", "Medready", "Organize medication information grab list preparedness", 1, 1],
      [550, "MALATHI S", "2626J0674", "IT", "550", "PetReady", "Explain emergency pet evacuation plan steps", 1, 1],
      [551, "SAMUVEL I", "2526J0886", "IT", "551", "DocuSafe", "Organize emergency document index for incidents", 0, 0],
      [552, "NISHANTH S", "2626J0690", "IT", "552", "PowerPlan", "Provide power outage preparation readiness actions", 1, 1],
    ],
  },
  {
    number: 139,
    venue: "CG105(Lab 5)",
    members: [
      [553, "MADHUMITHA C", "2426J1514", "IT", "553", "Gasguard", "Organize gas leak awareness preparedness steps", 1, 1],
      [554, "MITHILESH G", "2626J0676", "IT", "554", "Calltree", "Explain emergency communication tree safety steps", 1, 1],
      [555, "SANDYA D", "2526J0887", "IT", "555", "PickupSafe", "Organize emergency child pickup plan steps", 0, 0],
      [556, "VISHALINI R", "2626J0734", "IT", "556", "Weatherlog", "Provide severe weather alert journal actions", 1, 1],
    ],
  },
  {
    number: 140,
    venue: "CF114",
    members: [
      [557, "NAKSHATRA T E", "2426J1527", "IT", "557", "TransitAid", "Organize emergency transport plan preparedness steps", 0, 0],
      [558, "MOHIT G C", "2626J0678", "IT", "558", "Warnora", "Explain community warning message board steps", 1, 1],
      [559, "SANGEETHA M", "2526J0888", "IT", "559", "ChargeSafe", "Organize emergency charging plan for incidents", 1, 1],
      [560, "VISWAJITH N", "2526J0933", "IT", "560", "FrostReady", "Provide cold weather readiness safety actions", 1, 1],
    ],
  },
  {
    number: 141,
    venue: "CG105(Lab 5)",
    members: [
      [561, "AAKASH RAJAN S", "2426J1451", "IT", "561", "CashKit", "Organize emergency cash and payment plan", 0, 0],
      [562, "MUGUNDHAN K R", "2626J0680", "IT", "562", "AllerSafe", "Explain emergency food allergy card steps", 1, 1],
      [563, "VIKASH V", "2526J0931", "IT", "563", "RouteDrill", "Organize evacuation route practice log steps", 0, 0],
      [564, "VIMAL D", "2526J0932", "IT", "564", "AbleReady", "Provide emergency accessibility plan readiness actions", 0, 0],
    ],
  },
  {
    number: 142,
    venue: "CF114",
    members: [
      [565, "ABISHEK. G", "2426J1453", "IT", "565", "Reuniteva", "Organize school emergency reunion plan steps", 0, 0],
      [566, "NAGA KARTHIKA B", "2626J0681", "IT", "566", "EquipSafe", "Explain emergency equipment inspection log steps", 1, 1],
      [567, "SANJAY G L", "2526J0890", "IT", "567", "Trainora", "Organize emergency training certificate tracker steps", 0, 0],
      [568, "SANJANA K", "2526J0889", "IT", "568", "Needora", "Provide relief request prioritization board actions", 1, 1],
    ],
  },
  {
    number: 143,
    venue: "CG105(Lab 5)",
    members: [
      [569, "ATCHAYA G", "2426J1465", "IT", "569", "Dropora", "Organize relief delivery route sheet steps", 0, 0],
      [570, "NISHALINI P", "2626J0689", "IT", "570", "ShelterLog", "Explain emergency shelter check in log", 1, 1],
      [571, "SANTHOSH KUMAR R", "2526J0891", "IT", "571", "FreshAid", "Organize emergency donation expiry monitor steps", 0, 0],
      [572, "VIKASH S", "2526J0930", "IT", "572", "RecoveraNova", "Provide disaster recovery task board actions", 1, 1],
    ],
  },
  {
    number: 144,
    venue: "CG105(Lab 5)",
    members: [
      [573, "KABILESHVARSAN P K", "2426J1502", "IT", "573", "Damageva", "Organize home damage photo log steps", 0, 0],
      [574, "NARMATHA SRI M", "2626J0683", "IT", "574", "PawReunite", "Explain emergency pet reunion register steps", 1, 1],
      [575, "SARAN K", "2526J0892", "IT", "575", "ShiftAid", "Organize emergency volunteer shift planner steps", 0, 0],
      [576, "VARSHINI V", "2526J0927", "IT", "576", "SupplyShare", "Provide preparedness supply sharing readiness actions", 0, 0],
    ],
  },
  {
    number: 145,
    venue: "CG105(Lab 5)",
    members: [
      [577, "KAMALESH S", "2426J1503", "IT", "577", "Mailora", "Practice formal email writing with examples", 0, 0],
      [578, "NAVEEN KUMAR S", "2626J0685", "IT", "578", "Kindora", "Learn polite request builder in place", 1, 1],
      [579, "SARANYA M", "2526J0893", "IT", "579", "Listenly", "Improve listening comprehension with everyday practice", 0, 0],
      [580, "VARSHINI N", "2526J0926", "IT", "580", "Readora", "Explore reading comprehension cards with practice", 0, 0],
    ],
  },
  {
    number: 146,
    venue: "CG112",
    members: [
      [581, "MALAVIKA S", "2426J1515", "IT", "581", "Punctiva", "Practice punctuation with clear guided examples", 0, 0],
      [582, "YASHWANTH L", "2626J0737", "IT", "582", "Wordwise", "Learn commonly confused words in place", 1, 1],
      [583, "SHAMITHA R", "2526J0894", "IT", "583", "Introva", "Improve professional self introduction with practice", 0, 0],
      [584, "LOGESH P", "2626J0671", "IT", "584", "SpeakUpa", "Explore public speaking with interactive practice", 1, 1],
    ],
  },
  {
    number: 147,
    venue: "CG105(Lab 5)",
    members: [
      [585, "MANASHA M", "2426J1517", "IT", "585", "Plotiva", "Practice story writing prompts with examples", 1, 1],
      [586, "NISANTH R", "2626J0688", "IT", "586", "Paragra", "Learn paragraph writing coach in place", 1, 1],
      [587, "SHARAN S", "2526J0896", "IT", "587", "Bizwords", "Improve business vocabulary with everyday practice", 0, 0],
      [588, "VANITHA M", "2526J0924", "IT", "588", "CalloraLang", "Explore telephone conversation with interactive practice", 0, 0],
    ],
  },
  {
    number: 148,
    venue: "CG105(Lab 5)",
    members: [
      [589, "ASHWIN B", "2426J1461", "IT", "589", "Askora", "Practice question formation with clear examples", 0, 0],
      [590, "NAGUL RAVI S B", "2626J0682", "IT", "590", "Prepwise", "Learn preposition practice in one place", 1, 1],
      [591, "SHANKAVI L", "2526J0895", "IT", "591", "Proniva", "Improve pronoun practice with everyday exercises", 0, 0],
      [592, "VALLIYAMMAL L", "2526J0923", "IT", "592", "Voiceva", "Explore active and passive voice practice", 0, 0],
    ],
  },
  {
    number: 149,
    venue: "CF114",
    members: [
      [593, "SUGHAN P K", "2522J0744", "BCA", "593", "Class Notes Organizer", "Organize scattered class notes by subject", 1, 1],
      [594, "RATHINAVEL S", "2628N0046", "CyberSecurity", "594", "Study Sprint Planner", "Divide study time into manageable sprints", 1, 1],
      [595, "JAI VISHNU M", "2622J0661", "BCA", "595", "Homework Deadline Board", "Turn homework deadlines into visual board", 1, 1],
      [596, "THARUNKUMAAR S", "2628N0060", "CyberSecurity", "596", "Exam Revision Checklist", "Create chapter based exam revision checklists", 1, 1],
    ],
  },
  {
    number: 150,
    venue: "CF106(Lab 6)",
    members: [
      [597, "MOHAN KUMAR P", "2628N0034", "CyberSecurity", "597", "Assignment Priority Planner", "Rank multiple assignments by deadline difficulty", 1, 1],
      [598, "A V B ASVIKA", "2422J0104", "BCA", "598", "Vocabulary Builder", "Deliver lightweight daily vocabulary practice quizzes", 0, 1],
      [599, "LAVANYA A", "2622J0668", "BCA", "599", "Reading Progress Log", "Track pages read across multiple textbooks", 1, 1],
      [600, "YAMUNA R", "2628N0065", "CyberSecurity", "600", "Attendance Goal Tracker", "Calculate attendance percentage and required classes", 1, 1],
    ],
  },
  {
    number: 151,
    venue: "CF106(Lab 6)",
    members: [
      [601, "RANJITHKUMAR V", "2622J0682", "BCA", "601", "Subject Time Calculator", "Allocate available study hours across subjects", 1, 1],
      [602, "YAZHINI G", "2522J0750", "BCA", "602", "Flashcard Mini Deck", "Create portable digital flashcards for revision", 1, 1],
      [603, "SABAREE Y S", "2628N0048", "CyberSecurity", "603", "Doubt Question Bank", "Save subject wise doubts for teachers", 1, 1],
      [604, "SHANMATH K S", "2628N0056", "CyberSecurity", "604", "Study Habit Calendar", "Display daily study activity on calendar", 1, 1],
    ],
  },
  {
    number: 152,
    venue: "CF106(Lab 6)",
    members: [
      [605, "DHAKSHATHA T", "2422J0112", "BCA", "605", "Course Progress Meter", "Track course modules with progress meter", 0, 0],
      [606, "R V MITHULKRISHNA", "2622J0681", "BCA", "606", "Concept Misconception Finder", "Group repeated conceptual mistakes by misconception", 1, 1],
      [607, "SANJOY RAYAN V R", "2628N0051", "CyberSecurity", "607", "Quiz Practice Counter", "Track quiz attempts and scores manually", 1, 1],
      [608, "SARVESH P", "2628N0052", "CyberSecurity", "608", "Project Deliverable Gallery", "Organize project deliverables for demonstration day", 1, 1],
    ],
  },
  {
    number: 153,
    venue: "CF106(Lab 6)",
    members: [
      [609, "NITHIN GURURAM J T", "2628N0037", "CyberSecurity", "609", "Study Material Bookmark", "Save study links in categorized bookmarks", 1, 1],
      [610, "SIVAHARINI K", "2422J0151", "BCA", "610", "Skill Prerequisite Map", "Map prerequisite topics for learning skills", 0, 0],
      [611, "INBARASAN M", "2622J0660", "BCA", "611", "Exam Countdown Board", "Display live countdowns for important exams", 1, 1],
      [612, "RAMPRIYA S", "2628N0044", "CyberSecurity", "612", "Classroom Seating Chart", "Manage changing classroom seating arrangements visually", 1, 1],
    ],
  },
  {
    number: 154,
    venue: "CF106(Lab 6)",
    members: [
      [613, "PUJA THIRUMALAISAMY", "2628N0042", "CyberSecurity", "613", "Practical Lab Checklist", "Create reusable checklists for lab sessions", 1, 1],
      [614, "ASHMITA M", "2622J0642", "BCA", "614", "Course Deadline Tracker", "Track online course deadlines in place", 1, 1],
      [615, "DHARANI R", "2422J0113", "BCA", "615", "Daily Learning Log", "Record brief daily learning journal notes", 0, 0],
      [616, "HARISH P", "2522J0705", "BCA", "616", "Peer Explanation Exchange", "Compare paired explanations with study partners", 1, 1],
    ],
  },
  {
    number: 155,
    venue: "CF106(Lab 6)",
    members: [
      [617, "AKSHITHA K", "2622J0637", "BCA", "617", "Health Record Locker", "Organize scattered health records in directory", 1, 1],
      [618, "SALINI S", "2422J0145", "BCA", "618", "Medicine Dose Checklist", "Track daily prescribed medicine doses taken", 0, 0],
      [619, "AVINASH V", "2522J0696", "BCA", "619", "Appointment Organizer", "Maintain simple calendar for doctor appointments", 1, 1],
      [620, "RISHI N", "2628N0047", "CyberSecurity", "620", "Care Instructions Glossary", "Provide plain language healthcare term glossary", 1, 1],
    ],
  },
  {
    number: 156,
    venue: "CF106(Lab 6)",
    members: [
      [621, "PRAJITH B", "2628N0041", "CyberSecurity", "621", "Sleep Log", "Log bedtime and wake up manually", 1, 1],
      [622, "LINGESSH B S", "2422J0129", "BCA", "622", "Symptom Journal", "Log daily symptom severity and notes", 0, 0],
      [623, "JANAVARSHAN A", "2622J0664", "BCA", "623", "Blood Pressure Log", "Record blood pressure readings with timestamps", 1, 1],
      [624, "VIGNESH S", "2522J0749", "BCA", "624", "Blood Sugar Log", "Log glucose readings with meal context", 0, 0],
    ],
  },
  {
    number: 157,
    venue: "CF106(Lab 6)",
    members: [
      [625, "PRAGALYA S", "2628N0040", "CyberSecurity", "625", "Follow-up Visit Preparation", "Prepare structured health changes before visits", 1, 1],
      [626, "SABARI S", "2422J0144", "BCA", "626", "Appointment Follow-up Question Builder", "Turn doctor instructions into follow up", 0, 0],
      [627, "KAVIN M", "2522J0711", "BCA", "627", "Vaccination Record", "Maintain personal family vaccination checklist records", 1, 1],
      [628, "POOUVARASAN T", "2622J0678", "BCA", "628", "Emergency Contact Card", "Keep emergency contacts on one screen", 1, 1],
    ],
  },
  {
    number: 158,
    venue: "CF106(Lab 6)",
    members: [
      [629, "NITHIN N", "2422J0136", "BCA", "629", "Allergy Note Card", "Display personal allergy notes on card", 0, 0],
      [630, "MUKUNDAN C", "2622J0674", "BCA", "630", "Home Care Supply Inventory", "Track routine home care supply quantities", 1, 1],
      [631, "PRIYAN R", "2522J0730", "BCA", "631", "Doctor Visit Summary", "Record doctor advice in visit summary", 1, 1],
      [632, "THILAK S P", "2628N0062", "CyberSecurity", "632", "Patient Meal Tolerance Notes", "Log personal meal tolerance and reactions", 1, 1],
    ],
  },
  {
    number: 159,
    venue: "CF106(Lab 6)",
    members: [
      [633, "ABHIJITH K", "2522J0688", "BCA", "633", "Prescription List", "Maintain active personal prescription medicine list", 1, 1],
      [634, "VISAKAVEL A", "2422J0162", "BCA", "634", "Medical Expense Log", "Log out of pocket healthcare spending", 1, 1],
      [635, "TAWFEEQA.B", "2622J0697", "BCA", "635", "First Aid Guide", "Provide offline list of first aid", 1, 1],
      [636, "V AKCHYA", "2522J0747", "BCA", "636", "Appointment Question Prioritizer", "Rank patient consultation questions by priority", 1, 1],
    ],
  },
  {
    number: 160,
    venue: "CF106(Lab 6)",
    members: [
      [637, "PRAVEENKUMAR V", "2422J0142", "BCA", "637", "Health Document Expiry", "Track renewal dates for health documents", 0, 0],
      [638, "SANDHIYA V", "2422J0146", "BCA", "638", "Recovery Activity Log", "Log permitted injury recovery activities daily", 0, 0],
      [639, "JAIVANDHAN S", "2622J0662", "BCA", "639", "Care Task Handover Sheet", "Create caregiver shift handover task summaries", 1, 1],
      [640, "YOGANANTHAM P", "2522J0752", "BCA", "640", "Clinic Queue Notes", "Track manual clinic waiting queue position", 1, 1],
    ],
  },
  {
    number: 161,
    venue: "CF106(Lab 6)",
    members: [
      [641, "DEVADHARSHAN A", "2422J0111", "BCA", "641", "Hospital Visit Preparation Card", "Store hospital visiting rules and ward", 1, 1],
      [642, "DHIVYA DHARSHINI M", "2422J0115", "BCA", "642", "Clinic Contact Directory", "Store frequently used clinic contact numbers", 1, 1],
      [643, "SANJAI B", "2622J0689", "BCA", "643", "Medication Refill Reminder", "Estimate medicine refill dates from supply", 1, 1],
      [644, "S NARMADHAA", "2522J0736", "BCA", "644", "Health Notes Timeline", "Combine personal health notes into timeline", 1, 1],
    ],
  },
  {
    number: 162,
    venue: "CF106(Lab 6)",
    members: [
      [645, "DHARANEESH D", "2622J0647", "BCA", "645", "Field Soil Texture Guide", "Identify basic soil texture by feel", 1, 1],
      [646, "SRINITHI V", "2422J0154", "BCA", "646", "Seed Stock Register", "Track available seed quantities by crop", 0, 0],
      [647, "MANIKANDAN R", "2622J0672", "BCA", "647", "Crop Task Planner", "Plan daily crop care farm tasks", 1, 1],
      [648, "SUBIKSHA K", "2522J0743", "BCA", "648", "Field Visit Log", "Record dated field visit observation notes", 1, 1],
    ],
  },
  {
    number: 163,
    venue: "CF106(Lab 6)",
    members: [
      [649, "GURUDESHWARAN S", "2622J0654", "BCA", "649", "Fertilizer Usage Log", "Track fertilizer applications by farm field", 1, 1],
      [650, "SOWMIYA A", "2422J0153", "BCA", "650", "Irrigation Schedule", "Schedule field wise farm irrigation times", 0, 0],
      [651, "PRANAV A", "2522J0728", "BCA", "651", "Farm Worker Task List", "Assign daily farm tasks to workers", 1, 1],
      [652, "SIVINATH KRISHNA A", "2522J0687", "BCA", "652", "Harvest Quantity Log", "Log harvest quantities by crop date", 0, 0],
    ],
  },
  {
    number: 164,
    venue: "CF106(Lab 6)",
    members: [
      [653, "AMRRITHA MANASA V", "2522J0691", "BCA", "653", "Farm Tool Register", "Maintain farm tool inventory and loans", 1, 1],
      [654, "SASVITH D", "2422J0148", "BCA", "654", "Pest Observation Log", "Track early field pest observations timely", 0, 0],
      [655, "PRIYANKA A", "2622J0680", "BCA", "655", "Weather Note Book", "Log daily farm weather observation notes", 1, 1],
      [656, "VISHAL M", "2628N0064", "CyberSecurity", "656", "Crop Growth Diary", "Create chronological crop growth observation journal", 1, 1],
    ],
  },
  {
    number: 165,
    venue: "CF106(Lab 6)",
    members: [
      [657, "HARINISRI C M", "2622J0656", "BCA", "657", "Seed Spacing Calculator", "Estimate planting positions from field dimensions", 1, 1],
      [658, "BARATH KUMAR S", "2522J0697", "BCA", "658", "Harvest Crate Estimator", "Estimate required harvest crates from yield", 1, 1],
      [659, "KANISHKAA S", "2622J0665", "BCA", "659", "Crop Break-even Calculator", "Calculate break even crop selling price", 1, 1],
      [660, "ROSHNI H", "2422J0143", "BCA", "660", "Seed Sowing Planner", "Create field wise crop sowing calendar", 0, 0],
    ],
  },
  {
    number: 166,
    venue: "CF108(Lab 8)",
    members: [
      [661, "DHIVYA K", "2422J0116", "BCA", "661", "Livestock Health Log", "Maintain searchable livestock animal health diary", 0, 0],
      [662, "SACHITHANANTHAM M", "2622J0686", "BCA", "662", "Dairy Collection Log", "Record daily dairy farm milk collection", 1, 1],
      [663, "SAKTHI DARSAN J", "2622J0688", "BCA", "663", "Livestock Feed Log", "Log daily livestock feed usage quantities", 1, 1],
      [664, "SARVESHWAR S", "2522J0739", "BCA", "664", "Field Boundary Notes", "Create field profiles with area notes", 1, 1],
    ],
  },
  {
    number: 167,
    venue: "CF108(Lab 8)",
    members: [
      [665, "ABINAYA L", "2522J0689", "BCA", "665", "Storage Stock Tracker", "Track stored post harvest produce stock", 1, 1],
      [666, "ARPITHA KRISHNA T K", "2622J0641", "BCA", "666", "Produce Price Notes", "Log observed crop prices by market", 1, 1],
      [667, "GOKUL M", "2622J0651", "BCA", "667", "Cold Storage Log", "Monitor cold storage perishable produce batches", 1, 1],
      [668, "KARTHIKA K", "2422J0126", "BCA", "668", "Farm Sales Register", "Record direct farm sales and revenue", 1, 1],
    ],
  },
  {
    number: 168,
    venue: "CF108(Lab 8)",
    members: [
      [669, "DHANYA DHARSHANA M G", "2622J0646", "BCA", "669", "Farm Maintenance Planner", "Schedule farm equipment maintenance task checklists", 1, 1],
      [670, "ASHWIN S", "2522J0695", "BCA", "670", "Farm Produce Loss Calculator", "Calculate post harvest produce loss percentage", 1, 1],
      [671, "ASHWINI T", "2422J0108", "BCA", "671", "Crop Rotation Planner", "Maintain seasonal field crop rotation history", 0, 0],
      [672, "KAVIN P", "2422J0127", "BCA", "672", "Machine Service Hour Meter", "Track farm machine operating service hours", 0, 0],
    ],
  },
  {
    number: 169,
    venue: "CF107(Lab 7)",
    members: [
      [673, "AMUDHABHARATHI V S", "2522J0692", "BCA", "673", "Nursery Plant Count", "Count nursery plant stock by variety", 1, 1],
      [674, "CHARAN KUMAR N", "2522J0699", "BCA", "674", "Plant Germination Counter", "Calculate seed germination rate across batches", 0, 0],
      [675, "YESWANTH G", "2422J0163", "BCA", "675", "Tractor Work Rate Calculator", "Estimate farm machine area covered hourly", 1, 1],
      [676, "SANTHOSH T", "2622J0691", "BCA", "676", "Planting Material Checklist", "Create reusable nursery propagation material checklists", 1, 1],
    ],
  },
  {
    number: 170,
    venue: "CF107(Lab 7)",
    members: [
      [677, "GOPIKA S", "2522J0704", "BCA", "677", "Recycling Symbol Decoder", "Decode packaging recycling symbols and codes", 1, 1],
      [678, "DANUSRI R", "2422J0110", "BCA", "678", "Waste Segregation Guide", "Search household waste categories by item", 0, 0],
      [679, "RIDANYA M", "2522J0733", "BCA", "679", "Plastic Use Log", "Log daily disposable plastic item usage", 1, 1],
      [680, "SUDARSHAN S", "2622J0696", "BCA", "680", "Litter Hotspot Marker", "Map neighbourhood litter hotspots by frequency", 1, 1],
    ],
  },
  {
    number: 171,
    venue: "CF107(Lab 7)",
    members: [
      [681, "KANISHKA K", "2522J0707", "BCA", "681", "Packaging Material Sorter", "Sort multi material packaging by component", 1, 1],
      [682, "LEKHA K", "2422J0128", "BCA", "682", "Household Tap Leak Estimator", "Estimate daily water lost from drips", 0, 0],
      [683, "RIYA J", "2622J0684", "BCA", "683", "Electricity Reading Log", "Record monthly electricity meter readings manually", 1, 1],
      [684, "SADHANA A", "2622J0687", "BCA", "684", "Tree Species Notebook", "Build searchable neighbourhood tree species catalog", 1, 1],
    ],
  },
  {
    number: 172,
    venue: "CF107(Lab 7)",
    members: [
      [685, "ADHITYA S", "2622J0636", "BCA", "685", "Green Commute Tracker", "Log walking cycling and transit trips", 1, 1],
      [686, "BOOMIKA M", "2522J0698", "BCA", "686", "Composting Log", "Maintain home composting turning and notes", 1, 1],
      [687, "D SUBESH", "2422J0109", "BCA", "687", "Food Waste Diary", "Record weekly household discarded food waste", 0, 0],
      [688, "THIKSHAN S", "2628N0061", "CyberSecurity", "688", "Cleanup Zone Mapper", "Divide cleanup areas into labeled grids", 1, 1],
    ],
  },
  {
    number: 173,
    venue: "CF107(Lab 7)",
    members: [
      [689, "AAKASH V", "2622J0632", "BCA", "689", "Household Repair Decision Guide", "Compare item repair against replacement costs", 1, 1],
      [690, "DEEPAVIYASH S", "2622J0645", "BCA", "690", "Reusable Bottle Tracker", "Track daily reusable water bottle streaks", 1, 1],
      [691, "KAMALESH R", "2422J0125", "BCA", "691", "Appliance Standby Audit", "Audit household appliances left on standby", 0, 0],
      [692, "SUBAHARINI G K", "2522J0742", "BCA", "692", "Paper Use Tracker", "Track manual paper printing usage daily", 0, 0],
    ],
  },
  {
    number: 174,
    venue: "CF114",
    members: [
      [693, "SAMYUKTHA K", "2628N0049", "CyberSecurity", "693", "Rain Barrel Capacity Calculator", "Calculate rainwater barrel capacity from dimensions", 1, 1],
      [694, "SUVITHA P E", "2422J0158", "BCA", "694", "Household Bin Capacity Planner", "Estimate household waste bin sizes needed", 1, 1],
      [695, "MOUNIKA S", "2522J0720", "BCA", "695", "Rainwater Collection Log", "Log rainwater collection volumes by date", 1, 1],
      [696, "SOWNDHARYA S", "2622J0694", "BCA", "696", "Battery Type Sorting Guide", "Classify used household batteries before recycling", 1, 1],
    ],
  },
  {
    number: 175,
    venue: "CF114",
    members: [
      [697, "RANJANA C", "2628N0045", "CyberSecurity", "697", "E-Waste Inventory", "Maintain e waste disposal inventory list", 1, 1],
      [698, "MADHAV D", "2622J0671", "BCA", "698", "Green Event Checklist", "Follow green event waste reduction checklists", 1, 1],
      [699, "HARIPRADEEP B", "2422J0121", "BCA", "699", "Local Cleanup Log", "Record local cleanup sessions and waste", 0, 0],
      [700, "THANUNETHRA C B", "2522J0746", "BCA", "700", "Environmental Term Flashcards", "Study environmental terminology using flashcards", 0, 0],
    ],
  },
  {
    number: 176,
    venue: "CF107(Lab 7)",
    members: [
      [701, "ABHISHEK S", "2622J0633", "BCA", "701", "Native Plant Finder Notes", "Filter native garden plants by sunlight", 1, 1],
      [702, "GOPIKA M", "2622J0652", "BCA", "702", "Reusable Container Size Guide", "Calculate and compare reusable container volumes", 1, 1],
      [703, "DIVIJITH P B", "2422J0117", "BCA", "703", "Carbon Activity Notebook", "Log eco friendly transport and actions", 0, 0],
      [704, "SIVASREE N", "2522J0741", "BCA", "704", "Reusable Bag Counter", "Count reusable bag grocery shopping trips", 1, 1],
    ],
  },
  {
    number: 177,
    venue: "CF107(Lab 7)",
    members: [
      [705, "NITHYASRI A", "2628N0038", "CyberSecurity", "705", "Trip Packing Checklist", "Create reusable trip packing checklists easily", 1, 1],
      [706, "GOWTHAM S", "2622J0653", "BCA", "706", "Itinerary Builder", "Organize day wise trip itineraries cleanly", 1, 1],
      [707, "MIZBA", "2522J0717", "BCA", "707", "Sightseeing Checklist", "Track planned tourist attractions with checklists", 1, 1],
      [708, "SHANMUGASUNDARAM K", "2422J0149", "BCA", "708", "Local Landmark Trivia", "Play attraction trivia quizzes for destinations", 1, 1],
    ],
  },
  {
    number: 178,
    venue: "CF107(Lab 7)",
    members: [
      [709, "ADARSH V", "2622J0635", "BCA", "709", "Regional Dish Explorer", "Browse regional food dishes by destination", 1, 1],
      [710, "DHARANEESH R T", "2522J0701", "BCA", "710", "Travel Document Checklist", "Verify passports and tickets before travel", 1, 1],
      [711, "SOBHANMENAN J B", "2422J0152", "BCA", "711", "Travel Group Seat Allocator", "Assign passenger seats for group tours", 0, 0],
      [712, "SUBASINI R", "2422J0157", "BCA", "712", "Hotel Stay Organizer", "Store hotel booking details in place", 0, 0],
    ],
  },
  {
    number: 179,
    venue: "CF107(Lab 7)",
    members: [
      [713, "ANDREW BLESSING J", "2622J0639", "BCA", "713", "Landmark Fact Cards", "Browse compact attraction historic fact cards", 1, 1],
      [714, "MADHU SREE R P", "2422J0130", "BCA", "714", "Tourist Spot Notes", "Store searchable destination notes for trips", 0, 0],
      [715, "PRABHAKARAN C", "2522J0726", "BCA", "715", "Travel Photo Caption Log", "Log photo captions and travel stories", 0, 0],
      [716, "THANISHKA R A", "2628N0059", "CyberSecurity", "716", "Travel Countdown", "Display live countdown to trip departure", 1, 1],
    ],
  },
  {
    number: 180,
    venue: "CF114",
    members: [
      [717, "DHARANEESH K S", "2622J0648", "BCA", "717", "Tour Route Safety Notes", "Save walking route safety observation cards", 1, 1],
      [718, "SHANTHINI Y", "2422J0150", "BCA", "718", "Transport Schedule Notebook", "Store train bus and flight timings", 0, 0],
      [719, "RIDANYA K", "2522J0732", "BCA", "719", "Travel Time Planner", "Plan attraction time blocks with buffers", 0, 0],
      [720, "SUREKA M A", "2522J0745", "BCA", "720", "Tourist Etiquette Guide", "Browse cultural site etiquette tips easily", 1, 1],
    ],
  },
  {
    number: 181,
    venue: "CF103",
    members: [
      [721, "KAVIYA S", "2522J0712", "BCA", "721", "Public Transit Route Notes", "Save transit stop and transfer instructions", 1, 1],
      [722, "DHARANIDHARAN V S", "2422J0114", "BCA", "722", "Travel Reservation List", "Organize multi platform travel bookings together", 1, 1],
      [723, "MADHUSREE K M", "2422J0132", "BCA", "723", "Trip Experience Timeline", "Build chronological day by day timeline", 0, 0],
      [724, "SANJAY S", "2622J0690", "BCA", "724", "Travel Gear Checklist", "Create reusable gear checklists by trip", 1, 1],
    ],
  },
  {
    number: 182,
    venue: "CF107(Lab 7)",
    members: [
      [725, "PRADEEPA K", "2622J0679", "BCA", "725", "Museum Visit Tracker", "Track visited museum exhibits with checklists", 1, 1],
      [726, "SRITHAR P", "2422J0155", "BCA", "726", "Museum Exhibit Explorer", "Browse compact museum exhibit info catalog", 0, 0],
      [727, "PRANESH P", "2522J0729", "BCA", "727", "Beach Flag Meaning Guide", "Learn beach safety warning flag meanings", 0, 0],
      [728, "SRIMATHI M", "2628N0058", "CyberSecurity", "728", "Hotel Amenity Comparator", "Compare hotel amenities side by side", 1, 1],
    ],
  },
  {
    number: 183,
    venue: "CF107(Lab 7)",
    members: [
      [729, "LOGESH S", "2622J0669", "BCA", "729", "Solo Travel Safety Checklist", "Prepare personal safety checklists for solo", 1, 1],
      [730, "KANISHKA U", "2522J0708", "BCA", "730", "Travel Language Phrasebook", "Create custom local travel phrasebooks easily", 1, 1],
      [731, "AISHWARYA C", "2422J0106", "BCA", "731", "Altitude Packing Reference", "Recommend mountain clothing layers by temperature", 0, 0],
      [732, "VELMURUGAN M", "2422J0160", "BCA", "732", "Souvenir Tracker", "Track souvenir purchases by gift recipient", 1, 1],
    ],
  },
  {
    number: 184,
    venue: "CF103",
    members: [
      [733, "SANGAMITHRA S", "2628N0050", "CyberSecurity", "733", "Meal Planner", "Plan structured weekly meals for families", 1, 1],
      [734, "DHARANESH V R", "2622J0649", "BCA", "734", "Protein Tracker", "Track daily protein intake toward goals", 1, 1],
      [735, "POOJA S.K", "2522J0725", "BCA", "735", "Food Group Plate Builder", "Visualize food groups on meal plates", 0, 0],
      [736, "THIYAGARAJAN S", "2422J0159", "BCA", "736", "Calorie Log", "Record daily food and calorie intake", 0, 0],
    ],
  },
  {
    number: 185,
    venue: "CF107(Lab 7)",
    members: [
      [737, "SHANGAVI P", "2628N0054", "CyberSecurity", "737", "Fruit Intake Tracker", "Track daily fruit servings and streaks", 1, 1],
      [738, "HARIHARAN A", "2622J0655", "BCA", "738", "Recipe Preparation Sequence", "Follow multi part recipes step by", 1, 1],
      [739, "HARI PRAKASH P", "2422J0120", "BCA", "739", "Healthy Snack Planner", "Schedule healthy daily snack options ahead", 1, 1],
      [740, "RAGAV D T", "2522J0731", "BCA", "740", "Vegetable Intake Tracker", "Track daily vegetable servings across meals", 1, 1],
    ],
  },
  {
    number: 186,
    venue: "CF107(Lab 7)",
    members: [
      [741, "ARUNAA S", "2522J0694", "BCA", "741", "Food Diary", "Maintain simple searchable daily food diary", 0, 0],
      [742, "HASHINI P", "2622J0659", "BCA", "742", "Lunchbox Planner", "Plan weekly school or work lunchboxes", 1, 1],
      [743, "NITHISH R", "2422J0137", "BCA", "743", "Dinner Idea Wheel", "Get random dinner suggestions from favorites", 1, 1],
      [744, "VINOLIYA F", "2628N0063", "CyberSecurity", "744", "Breakfast Planner", "Create rotating weekly breakfast meal schedules", 1, 1],
    ],
  },
  {
    number: 187,
    venue: "CF107(Lab 7)",
    members: [
      [745, "SASMITHA S", "2628N0053", "CyberSecurity", "745", "Food Portion Log", "Log meal portion sizes for awareness", 1, 1],
      [746, "KRISHNA R", "2622J0667", "BCA", "746", "Sugar Intake Notes", "Track daily added sugar food intake", 1, 1],
      [747, "PRANESH C", "2422J0141", "BCA", "747", "Fiber Intake Tracker", "Track daily dietary fiber intake grams", 0, 0],
      [748, "RUBITHRA A", "2522J0735", "BCA", "748", "Food Serving Size Reference", "Browse standard food serving size glossary", 1, 1],
    ],
  },
  {
    number: 188,
    venue: "CF107(Lab 7)",
    members: [
      [749, "RAGU RAM S", "2628N0043", "CyberSecurity", "749", "Recipe Organizer", "Organize personal recipe collection by category", 1, 1],
      [750, "ARAVINDHASAMY G", "2522J0693", "BCA", "750", "Leftover Food Use Planner", "Sort cooked leftovers by preparation date", 0, 0],
      [751, "RETHISH S M", "2622J0683", "BCA", "751", "Ingredient Stock List", "Track pantry ingredients and low stock", 1, 1],
      [752, "JOYAL ANANDARAJ A", "2422J0123", "BCA", "752", "Meal Order Pattern Viewer", "View visual meal sequence across days", 0, 0],
    ],
  },
  {
    number: 189,
    venue: "CF103",
    members: [
      [753, "POORVITA S N", "2628N0039", "CyberSecurity", "753", "Meal Cost Calculator", "Calculate homemade meal cost per serving", 1, 1],
      [754, "MERLIN PRAISY D", "2522J0716", "BCA", "754", "Restaurant Meal Log", "Log restaurant meals ratings and notes", 1, 1],
      [755, "NAVEEN KUMAR V", "2422J0135", "BCA", "755", "Healthy Recipe Rating", "Rate and review tried personal recipes", 0, 0],
      [756, "SRI NANDHINII S", "2622J0695", "BCA", "756", "Recipe Ingredient Substitution Cards", "Maintain searchable ingredient substitution reference list", 1, 1],
    ],
  },
  {
    number: 190,
    venue: "CF108(Lab 8)",
    members: [
      [757, "SHANKAMITHRA A R", "2628N0055", "CyberSecurity", "757", "Caffeine Log", "Track daily caffeinated drinks and totals", 1, 1],
      [758, "DHARSHAN J", "2522J0702", "BCA", "758", "Meal Leftover Tracker", "Track refrigerated leftovers with expiry reminders", 0, 0],
      [759, "KAVIN V", "2622J0666", "BCA", "759", "Food Cooking Method Guide", "Learn core cooking methods with examples", 1, 1],
      [760, "ARUNESH L", "2422J0107", "BCA", "760", "Breakfast Habit Streak", "Track daily breakfast completion habit streaks", 0, 0],
    ],
  },
  {
    number: 191,
    venue: "CF108(Lab 8)",
    members: [
      [761, "SOWPARNI P", "2628N0057", "CyberSecurity", "761", "Workout Timer", "Run automated workout interval timers easily", 1, 1],
      [762, "DHARANITHARAN S", "2622J0650", "BCA", "762", "Daily Step Goal", "Log daily step counts toward goals", 1, 1],
      [763, "NIKITHA SRI S", "2622J0676", "BCA", "763", "Stretching Routine", "Follow guided timed stretching routine checklists", 1, 1],
      [764, "NETHRADEVI GUNASEKARAN", "2522J0724", "BCA", "764", "Workout Log", "Log workout exercises sets and reps", 0, 0],
    ],
  },
  {
    number: 192,
    venue: "CG113",
    members: [
      [765, "MITHA SRI V", "2622J0673", "BCA", "765", "Cycling Log", "Log cycling rides distance and speed", 1, 1],
      [766, "KARTHIK A G", "2522J0709", "BCA", "766", "Running Log", "Log running distance duration and pace", 0, 0],
      [767, "NANDHANA K", "2522J0721", "BCA", "767", "Workout Streak", "Track consecutive daily workout habit streaks", 1, 1],
      [768, "KALIMUTHUKUMAR K", "2422J0124", "BCA", "768", "Sports Event Attendance Pass", "Manage sports club event participant checkins", 0, 0],
    ],
  },
  {
    number: 193,
    venue: "CF108(Lab 8)",
    members: [
      [769, "ABINAYA D S", "2622J0634", "BCA", "769", "Exercise Form Cue Cards", "View concise exercise form cue cards", 1, 1],
      [770, "ANANYA KRISHNA P K", "2622J0638", "BCA", "770", "Rep Counter", "Count exercise repetitions with tap counter", 1, 1],
      [771, "LOKESH A", "2522J0714", "BCA", "771", "Exercise Library", "Browse searchable gym exercise reference guide", 1, 1],
      [772, "MEKASRI N T", "2422J0134", "BCA", "772", "Workout Set Completion Grid", "Track completed sets on interactive grid", 0, 0],
    ],
  },
  {
    number: 194,
    venue: "CF108(Lab 8)",
    members: [
      [773, "CHANDRU M", "2622J0644", "BCA", "773", "Fitness Goal Tracker", "Set measurable fitness goals with deadlines", 1, 1],
      [774, "JANANI A", "2622J0663", "BCA", "774", "Workout Intensity Rating", "Rate perceived effort score per workout", 1, 1],
      [775, "DYUKSHA R", "2422J0118", "BCA", "775", "Workout Split Planner", "Plan weekly muscle group workout splits", 0, 0],
      [776, "SARVADA D", "2522J0738", "BCA", "776", "Body Measurement Log", "Log dated body measurements over time", 1, 1],
    ],
  },
  {
    number: 195,
    venue: "CF108(Lab 8)",
    members: [
      [777, "BHARATHWAAJ M", "2622J0643", "BCA", "777", "Yoga Session Tracker", "Log yoga practice sessions and durations", 1, 1],
      [778, "NAVEEN S", "2522J0722", "BCA", "778", "Home Workout Planner", "Create short equipment free home workouts", 1, 1],
      [779, "MEECA A", "2422J0133", "BCA", "779", "Yoga Pose Category Guide", "Browse yoga poses grouped by category", 0, 0],
      [780, "VIGNESH G", "2522J0748", "BCA", "780", "Breathing Pattern Cards", "View visual breathing pattern reference cards", 1, 1],
    ],
  },
  {
    number: 196,
    venue: "CF108(Lab 8)",
    members: [
      [781, "NISHASRI A C", "2622J0677", "BCA", "781", "Posture Break Tracker", "Schedule desk posture and movement breaks", 1, 1],
      [782, "MOHAMMED RASITH MS", "2522J0719", "BCA", "782", "Workout PR Log", "Maintain personal record lift history log", 1, 1],
      [783, "RITHESH N", "2522J0734", "BCA", "783", "Fitness Habit Checklist", "Track daily fitness habits with scores", 1, 1],
      [784, "SUBASHINI N", "2422J0156", "BCA", "784", "Mobility Routine Planner", "Build customizable daily joint mobility routines", 0, 0],
    ],
  },
  {
    number: 197,
    venue: "CF108(Lab 8)",
    members: [
      [785, "ARAVIND S", "2622J0640", "BCA", "785", "Exercise Music Mood Board", "Organize workout music moods by activity", 1, 1],
      [786, "NAVEENA K R", "2622J0675", "BCA", "786", "Fitness Challenge Board", "Track personal fitness challenges and progress", 1, 1],
      [787, "SAKTHI PRAGALYA B", "2522J0737", "BCA", "787", "Set Volume Calculator", "Calculate total workout volume from sets", 0, 0],
      [788, "PARKAVI V", "2422J0138", "BCA", "788", "Walking Distance Log", "Log daily walking distance and duration", 0, 0],
    ],
  },
  {
    number: 198,
    venue: "CF108(Lab 8)",
    members: [
      [789, "MADHUNISHA S", "2522J0715", "BCA", "789", "Recurring Purchase Register", "Track repeat household purchases and intervals", 1, 1],
      [790, "NEGA YAZHINI U", "2522J0723", "BCA", "790", "Savings Contribution Calendar", "Plot savings deposits on monthly calendar", 1, 1],
      [791, "SIVAKISHORE B", "2622J0693", "BCA", "791", "Monthly Budget Planner", "Create category based monthly spending budgets", 1, 1],
      [792, "HARSIKA E J", "2422J0122", "BCA", "792", "Bill Reminder", "Consolidate monthly bills into reminder checklist", 0, 0],
    ],
  },
  {
    number: 199,
    venue: "CF108(Lab 8)",
    members: [
      [793, "ABISHA S", "2522J0690", "BCA", "793", "Subscription Tracker", "Track recurring subscriptions and renewal dates", 1, 1],
      [794, "HARIPRIYA B", "2622J0657", "BCA", "794", "Pocket Money Log", "Track student pocket money and expenses", 1, 1],
      [795, "ISHWARYA R", "2522J0706", "BCA", "795", "EMI Payment Tracker", "Track monthly loan EMI payment schedules", 1, 1],
      [796, "SHUBHA SHREE R.K", "2522J0740", "BCA", "796", "Cash Flow Notebook", "Log personal cash in and out", 1, 1],
    ],
  },
  {
    number: 200,
    venue: "CF103",
    members: [
      [797, "DHARSHINI G", "2522J0703", "BCA", "797", "Shared Expense Balance Sheet", "Track shared roommate expenses and settlements", 1, 1],
      [798, "ROHITH T", "2622J0685", "BCA", "798", "Fuel Expense Tracker", "Log vehicle fuel purchases and spending", 1, 1],
      [799, "SHERWIN SANJAY KUMAR W", "2622J0692", "BCA", "799", "Travel Currency Allocation", "Allocate travel cash across multiple currencies", 1, 1],
      [800, "ABISHEK R", "2422J0105", "BCA", "800", "Household Food Cost Ratio", "Calculate food spending percentage of income", 1, 1],
    ],
  },
  {
    number: 201,
    venue: "CF108(Lab 8)",
    members: [
      [801, "HASHINI J", "2622J0658", "BCA", "801", "No-Spend Challenge", "Track consecutive no spend challenge days", 1, 1],
      [802, "KARTHIKEYAN M", "2522J0710", "BCA", "802", "Savings Milestone Ladder", "Break large savings goals into milestones", 0, 0],
      [803, "PRAGADEESH S", "2422J0139", "BCA", "803", "Expense Category Analyzer", "Summarize and rank expenses by category", 0, 0],
      [804, "PRAKASH R", "2422J0140", "BCA", "804", "Monthly Expense Ratio Calculator", "Calculate spending to income category ratios", 0, 0],
    ],
  },
  {
    number: 202,
    venue: "CF108(Lab 8)",
    members: [
      [805, "DEEPAK S", "2522J0700", "BCA", "805", "Lending Record Book", "Track money lent to friends family", 1, 1],
      [806, "KIRUBASHINI M", "2522J0713", "BCA", "806", "Debt Snowball Orderer", "Sort multiple debts from smallest balance", 1, 1],
      [807, "MOHAMAD ANAS A", "2522J0718", "BCA", "807", "Borrowed Money Log", "Track borrowed money and due dates", 1, 1],
      [808, "YAZHINI P", "2522J0751", "BCA", "808", "Allowance Planner", "Plan monthly student allowance across categories", 0, 0],
    ],
  },
  {
    number: 203,
    venue: "CF108(Lab 8)",
    members: [
      [809, "DHARANI S", "2422K0052", "CS", "809", "BillBox", "Track all household bills and deadlines", 1, 1],
      [810, "CHITTESH K", "2422K0050", "CS", "810", "PhonicsPals", "Teach early reading with speech recognition", 1, 1],
      [811, "SRI VARSHINI S", "2522K1788", "CS", "811", "MandiMate", "Track daily wholesale crop market prices", 1, 1],
      [812, "ASHWIN C P", "2622K1471", "CS", "812", "LeftoverLife", "Suggest recipes from leftover fridge food", 1, 1],
    ],
  },
  {
    number: 204,
    venue: "CF103",
    members: [
      [813, "DHIVYAA S A", "2422K0054", "CS", "813", "PomoPulse", "Adapt Pomodoro focus sessions to concentration", 1, 1],
      [814, "RAM PRATHAP K", "2422K0088", "CS", "814", "MoodMosaic", "Build monthly mood mosaic from checkins", 1, 1],
      [815, "YOGAPRIYA G", "2422K0113", "CS", "815", "ShineOn Car Wash", "Book doorstep car wash and detailing", 1, 1],
      [816, "BHUVISHA R", "2522K1689", "CS", "816", "SpellStreak", "Practice grade level spelling with games", 1, 1],
    ],
  },
  {
    number: 205,
    venue: "CF103",
    members: [
      [817, "ELAKYA P", "2422K0055", "CS", "817", "OutageLog", "Log power cuts against utility schedules", 1, 1],
      [818, "RITHESHKRISHNA R", "2422K0092", "CS", "818", "VoiceNav", "Guide visually impaired users with voice", 1, 1],
      [819, "ADHI SESHAN B", "2522K1679", "CS", "819", "MonsoonReady", "Plan home monsoon waterproofing and safety", 1, 1],
      [820, "MANGAIYARKARASI P", "2622K1512", "CS", "820", "TypeTrainer", "Practice typing with real code snippets", 1, 1],
    ],
  },
  {
    number: 206,
    venue: "CF103",
    members: [
      [821, "GOKUL G", "2422K0056", "CS", "821", "Facultyly", "Check faculty availability for academic discussions", 1, 1],
      [822, "ANITHA K", "2422K0046", "CS", "822", "PawPlan", "Build personalized daily pet care routines", 1, 1],
      [823, "DHARSHINI N", "2522K1703", "CS", "823", "RhymeTime", "Record parent lullabies for toddler bedtime", 1, 1],
      [824, "PREETHI S", "2622K1537", "CS", "824", "ReadEasy PDF", "Fix scanned PDF structure for readers", 0, 0],
    ],
  },
  {
    number: 207,
    venue: "CG113",
    members: [
      [825, "HARSHINI N M", "2422K0061", "CS", "825", "MedCabinet", "Track family medicine cabinet expiry dates", 1, 1],
      [826, "VISHNUPRIYA M", "2422K0110", "CS", "826", "LittleCoders", "Learn programming logic via block puzzles", 1, 1],
      [827, "HARIVARSHAN S", "2422K0059", "CS", "827", "FestiveCraftKids", "Teach children festival crafts and stories", 1, 1],
      [828, "NAVEENA V", "2622K1522", "CS", "828", "SmartFeeder", "Control automatic IoT pet feeder remotely", 1, 1],
    ],
  },
  {
    number: 208,
    venue: "CF103",
    members: [
      [829, "KAVIANAND S C", "2422K0068", "CS", "829", "OfferCompare", "Compare job offers by real pay", 1, 1],
      [830, "BARUN DHARNISH M", "2422K0049", "CS", "830", "PetPalsKids", "Teach kids pet care with missions", 1, 1],
      [831, "ROOPA KUMAR S", "2622K1551", "CS", "831", "FireSafety Inspector", "Track building fire safety code compliance", 1, 1],
      [832, "PRAVIN D", "2622K1536", "CS", "832", "EisenhowerEase", "Sort tasks into urgent important matrix", 1, 1],
    ],
  },
  {
    number: 209,
    venue: "CF111(Lab 10)",
    members: [
      [833, "KRISHNASUDHARSAN S", "2422K0069", "CS", "833", "RentRoost", "Manage rental agreements deposits and receipts", 0, 0],
      [834, "VASISTARAMU R K", "2422K0107", "CS", "834", "FlashFlow", "Schedule spaced repetition flashcards for retention", 1, 1],
      [835, "SURYAPRAKASH S", "2622K1580", "CS", "835", "WalkTalk", "Guide walking meditation with quiet routes", 1, 1],
      [836, "NITHYADINI M", "2622K1529", "CS", "836", "HomeSafe Checklist", "Conduct periodic home safety photo audits", 1, 1],
    ],
  },
  {
    number: 210,
    venue: "CF103",
    members: [
      [837, "MITHUNESH J", "2422K0073", "CS", "837", "JobTrail", "Organize job applications on kanban board", 1, 1],
      [838, "JANIKAA SHRI P R", "2522K1720", "CS", "838", "ApartmentAssist", "Manage apartment gate visitors and deliveries", 1, 1],
      [839, "KAMALESH S", "2522K1727", "CS", "839", "PUCPal", "Track vehicle pollution certificate expiry dates", 1, 1],
      [840, "SARAN PRASATH P", "2622K1561", "CS", "840", "KidLingo Polyglot", "Learn multilingual vocabulary via picture dictionary", 1, 1],
    ],
  },
  {
    number: 211,
    venue: "CF103",
    members: [
      [841, "NAVANITHI K B", "2422K0076", "CS", "841", "PhoneTidy", "Clean duplicate blurry phone photos easily", 1, 1],
      [842, "NANDHITHA S", "2422K0075", "CS", "842", "RideShare Campus", "Match college carpool riders and drivers", 1, 1],
      [843, "ABIRAMI V", "2622K1465", "CS", "843", "SelfCareQuest", "Gamify self care habits with quests", 1, 1],
      [844, "SRINITHI K S", "2622K1573", "CS", "844", "WinTrack", "Log career achievements with visual proof", 1, 1],
    ],
  },
  {
    number: 212,
    venue: "CF103",
    members: [
      [845, "NETHRA R", "2422K0077", "CS", "845", "ParkSpot", "Find real time available parking slots", 1, 1],
      [846, "JANIT S", "2422K0064", "CS", "846", "NoteNest", "Connect notes into visual knowledge graph", 1, 1],
      [847, "PRAJEETHA K S", "2522K1749", "CS", "847", "SignClass", "Learn Indian Sign Language via video", 1, 1],
      [848, "DINESHKUMAR S", "2622K1490", "CS", "848", "StressScan", "Estimate stress levels and suggest breaks", 1, 1],
    ],
  },
  {
    number: 213,
    venue: "CF103",
    members: [
      [849, "NIKITA S D", "2422K0078", "CS", "849", "HackMatch", "Discover hackathons and find skilled teammates", 1, 1],
      [850, "PADMA LOGINI M", "2422K0083", "CS", "850", "SafeSurf Kids", "Provide child safe internet browsing limits", 1, 1],
      [851, "EZHUMALAI P", "2622K1492", "CS", "851", "ScholarshipScout", "Match low income students to scholarships", 1, 1],
      [852, "PRANESH B V", "2622K1534", "CS", "852", "InsuranceIQ Motor", "Compare motor insurance plans and claims", 1, 1],
    ],
  },
  {
    number: 214,
    venue: "CF109(Lab 9)",
    members: [
      [853, "VEDHA S", "2422K0108", "CS", "853", "ColorBlind Lens", "Identify colours aloud for colour blindness", 1, 1],
      [854, "NITHISH K", "2422K0081", "CS", "854", "BreakdownBuddy", "Send exact location for roadside help", 1, 1],
      [855, "MADHUSHA P", "2622K1510", "CS", "855", "SeasonWardrobe", "Organize wardrobe outfits and laundry digitally", 1, 1],
      [856, "POOJASRI K J", "2622K1532", "CS", "856", "ApartmentAssoc", "Manage apartment complaints notices and dues", 1, 1],
    ],
  },
  {
    number: 215,
    venue: "CG113",
    members: [
      [857, "NITHYA M", "2422K0082", "CS", "857", "MealMatrix", "Plan balanced weekly family meal menus", 0, 0],
      [858, "SUJITH S A", "2422K0102", "CS", "858", "ReadyAll", "Build disability emergency cards and plans", 1, 1],
      [859, "MIRUTHULA T", "2522K1740", "CS", "859", "DecorDraft", "Plan home renovation budgets and quotes", 1, 1],
      [860, "NAKSHATRA A P", "2522K1745", "CS", "860", "TankTrack", "Monitor home water tank levels automatically", 1, 1],
    ],
  },
  {
    number: 216,
    venue: "CF103",
    members: [
      [861, "SRIDEETSANA S T", "2422K0100", "CS", "861", "ExamCalm", "Provide exam anxiety relief toolkit students", 0, 0],
      [862, "ANSHEEDA A", "2422K0047", "CS", "862", "PawHomeRentals", "Find genuinely pet friendly rental homes", 1, 1],
      [863, "JEEVA JOTHI R", "2522K1721", "CS", "863", "BikeBuddyGarage", "Track two wheeler maintenance and repairs", 1, 1],
      [864, "YUGANTHRA S J", "2622K1596", "CS", "864", "VaultKey Lite", "Store strong passwords encrypted offline locally", 1, 1],
    ],
  },
  {
    number: 217,
    venue: "CF104",
    members: [
      [865, "PADMESH S", "2422K0084", "CS", "865", "SpeedRead Trainer", "Train reading speed with comprehension quizzes", 1, 1],
      [866, "DHANUSH R", "2422K0051", "CS", "866", "ServiceSense", "Predict vehicle maintenance from driving habits", 1, 1],
      [867, "ATIKA RILA L A", "2622K1473", "CS", "867", "RoomieSplit", "Split flatmate rent groceries and bills", 1, 1],
      [868, "SAILLAJA J", "2622K1555", "CS", "868", "HonkLess", "Map traffic horn noise hotspots citywide", 1, 1],
    ],
  },
  {
    number: 218,
    venue: "CG113",
    members: [
      [869, "SAMINI D", "2422K0094", "CS", "869", "WorryWindow", "Park worries into daily fifteen minute", 1, 1],
      [870, "KANISHKA A", "2422K0067", "CS", "870", "MathQuestJr", "Play maths RPG adventures for kids", 1, 1],
      [871, "SHIVANI R S", "2522K1781", "CS", "871", "FieldSales Beat", "Plan efficient field sales retailer beats", 1, 1],
      [872, "SANJAY KRISHNA S", "2622K1557", "CS", "872", "SeparationEase", "Train dogs with separation anxiety safely", 1, 1],
    ],
  },
  {
    number: 219,
    venue: "CF104",
    members: [
      [873, "JANANI K P", "2422K0063", "CS", "873", "HabitHive", "Join social habit accountability hive groups", 1, 1],
      [874, "SAI CHARUNYA R", "2422K0093", "CS", "874", "PetHealth Passport", "Store pet vaccinations and medical history", 1, 1],
      [875, "BHAVANA A", "2622K1476", "CS", "875", "AutoLoanCalc", "Compare bank vehicle loans by cost", 1, 1],
      [876, "MITHULA K S", "2622K1516", "CS", "876", "SoulSong", "Create mood based music therapy playlists", 1, 1],
    ],
  },
  {
    number: 220,
    venue: "CG113",
    members: [
      [877, "KAMALEESH R", "2422K0066", "CS", "877", "WalkTheDog", "Book verified local dog walkers live", 1, 1],
      [878, "DHARSHAN K", "2422K0053", "CS", "878", "GroceryGenie", "Predict household grocery reorders automatically", 1, 1],
      [879, "SHARAN T", "2422K0097", "CS", "879", "LaundryLogic", "Schedule home and hostel laundry cycles", 1, 1],
      [880, "SHREEJEETH A", "2422K0098", "CS", "880", "HomeworkHive", "Organize school homework with parent view", 1, 1],
    ],
  },
  {
    number: 221,
    venue: "CG113",
    members: [
      [881, "RAJ LAKSHMI V M", "2422K0087", "CS", "881", "MentorMatch", "Match students with alumni career mentors", 1, 1],
      [882, "SUVATHIKA P", "2422K0104", "CS", "882", "TimeTrace", "Track app and website time automatically", 1, 1],
      [883, "SANGARI M", "2422K0095", "CS", "883", "SleepSanctuary", "Improve sleep with routines and diary", 1, 1],
      [884, "ASWATH S", "2522K1685", "CS", "884", "ClipCache", "Clip web articles for offline reading", 1, 1],
    ],
  },
  {
    number: 222,
    venue: "CF109(Lab 9)",
    members: [
      [885, "RITHANYA S", "2422K0091", "CS", "885", "FurryFriends Adopt", "Adopt rescued pets from local shelters", 0, 0],
      [886, "BABY RASHIDA M", "2522K1687", "CS", "886", "LostPawFinder", "Alert community about lost local pets", 1, 1],
      [887, "BUVANESHWARAN M", "2522K1693", "CS", "887", "DinoDig", "Excavate virtual dinosaur fossils for kids", 1, 1],
      [888, "KAVINRAJ M K", "2622K1505", "CS", "888", "SeizureShield", "Filter flashing lights for photosensitive epilepsy", 1, 1],
    ],
  },
  {
    number: 223,
    venue: "CF104",
    members: [
      [889, "SWATHI M T", "2422K0105", "CS", "889", "ClassConnect", "Centralize teacher parent school communication translated", 0, 0],
      [890, "NISHANTH S", "2422K0080", "CS", "890", "SignSpeak Live", "Translate Indian Sign Language gestures live", 1, 1],
      [891, "PAVAN KUMAR G", "2422K0085", "CS", "891", "FreelanceFlow", "Manage freelance projects and GST invoices", 1, 1],
      [892, "DIVYADHARSHINI R", "2522K1706", "CS", "892", "SelfTalkShift", "Challenge negative thoughts using CBT prompts", 1, 1],
    ],
  },
  {
    number: 224,
    venue: "CG113",
    members: [
      [893, "VAISHNAVI S", "2422K0106", "CS", "893", "PortfolioPilot", "Generate developer and designer portfolio sites", 1, 1],
      [894, "LALITMOHAN M C", "2422K0071", "CS", "894", "TamilAksharam", "Teach Tamil letters via finger tracing", 1, 1],
      [895, "MONIKA SHREE M", "2422K0074", "CS", "895", "CurioCards", "Deliver daily AR science curiosity flashcards", 1, 1],
      [896, "SRINATHI K", "2422K0101", "CS", "896", "SafeRide Check", "Verify cab details before boarding rides", 1, 1],
    ],
  },
  {
    number: 225,
    venue: "CF104",
    members: [
      [897, "YASHWANTH N", "2422K0112", "CS", "897", "ColorSense", "Teach children emotions with colour stories", 1, 1],
      [898, "ASWIN KRISHNA S", "2422K0048", "CS", "898", "FuelFinder", "Compare nearby fuel prices and queues", 1, 1],
      [899, "DINAKAR P", "2622K1489", "CS", "899", "CampusPlace", "Track campus placement drives and rounds", 1, 1],
      [900, "JAIYA PRAKASH YADAV V", "2622K1500", "CS", "900", "MuseumMates", "Explore virtual 3D museum heritage trails", 1, 1],
    ],
  },
  {
    number: 226,
    venue: "CF104",
    members: [
      [901, "VIKRANT K", "2422K0109", "CS", "901", "BuyRight Auto", "Guide used vehicle buyers through inspections", 1, 1],
      [902, "HARSHINI S", "2422K0062", "CS", "902", "PetMealPlanner", "Calculate balanced pet calories and portions", 1, 1],
      [903, "ARJUN M B", "2522K1683", "CS", "903", "SalaryScope", "Benchmark salaries by role and city", 1, 1],
      [904, "MAILANANDHAM B", "2622K1511", "CS", "904", "ChessChamp Junior", "Teach children chess with adaptive opponent", 1, 1],
    ],
  },
  {
    number: 227,
    venue: "CF104",
    members: [
      [905, "PREMANANTHAM M", "2422K0086", "CS", "905", "CookbookCloud", "Digitize handwritten family recipes from photos", 1, 1],
      [906, "NISHANTH K", "2422K0079", "CS", "906", "SeatRight", "Recommend proper child car seats safely", 1, 1],
      [907, "ROHITH V", "2522K1764", "CS", "907", "HelmetCheck", "Check helmet certification and safe lifespan", 1, 1],
      [908, "SABARI M", "2522K1765", "CS", "908", "PetFirstAid", "Provide offline pet first aid guide", 1, 1],
    ],
  },
  {
    number: 228,
    venue: "CF104",
    members: [
      [909, "ABIRAMI P", "2522K1677", "CS", "909", "AquaPet", "Monitor aquarium water quality and compatibility", 1, 1],
      [910, "AKSHAYA A", "2522K1680", "CS", "910", "MeetingMemo", "Convert meeting notes into assigned actions", 1, 1],
      [911, "SANJAY R", "2522K1769", "CS", "911", "PositivePing", "Send scheduled kind pings to friends", 0, 0],
      [912, "RAHUL S", "2622K1541", "CS", "912", "ExoticPet Guide", "Provide care guides for exotic pets", 1, 1],
    ],
  },
  {
    number: 229,
    venue: "CF109(Lab 9)",
    members: [
      [913, "KAANDHANA M", "2522K1724", "CS", "913", "GriefGuide", "Support grief with private memorial journal", 0, 0],
      [914, "DHANUSUYA E", "2522K1698", "CS", "914", "SkillStreak", "Track creative skill progress over weeks", 1, 1],
      [915, "BHARANITHARAN S", "2622K1475", "CS", "915", "PostPartumPal", "Check in daily with new mothers", 1, 1],
      [916, "NATCHATHIRA G", "2622K1520", "CS", "916", "Focus Fortress", "Build virtual fortress by staying focused", 1, 1],
    ],
  },
  {
    number: 230,
    venue: "CF104",
    members: [
      [917, "KIRUBA M", "2522K1731", "CS", "917", "LectureLens", "Merge board photos and lecture audio", 1, 1],
      [918, "MANISHA E", "2522K1738", "CS", "918", "GroomGo", "Book on demand home pet grooming", 1, 1],
      [919, "NIVEDITHA K", "2622K1530", "CS", "919", "VehicleResale Valuer", "Estimate fair resale price for vehicles", 1, 1],
      [920, "RITHIKA M", "2622K1545", "CS", "920", "ColourCalm", "Relax with adult mandala colouring patterns", 1, 1],
    ],
  },
  {
    number: 231,
    venue: "CF109(Lab 9)",
    members: [
      [921, "DHARANIHA P", "2522K1701", "CS", "921", "DigitalDetox", "Lock distracting apps to reduce screentime", 0, 0],
      [922, "ADHAV PRASATH M", "2522K1678", "CS", "922", "HomeInventory", "Catalogue home assets for insurance claims", 1, 1],
      [923, "BHARANEEDHARAN R", "2522K1688", "CS", "923", "GratitudeGrove", "Grow virtual trees with gratitude entries", 1, 1],
      [924, "TANUSRI R", "2622K1583", "CS", "924", "Family Learn Night", "Create weekly family quiz night games", 1, 1],
    ],
  },
  {
    number: 232,
    venue: "CF109(Lab 9)",
    members: [
      [925, "HARITHA DHANASEKARAN", "2522K1714", "CS", "925", "KidFin", "Teach kids money via chore simulator", 0, 0],
      [926, "RAMALINGAM S", "2522K1759", "CS", "926", "ToolShare", "Lend rarely used tools among neighbours", 1, 1],
      [927, "PAVITHIRAN P", "2622K1531", "CS", "927", "VoiceCode", "Write code by voice for accessibility", 1, 1],
      [928, "ASHVIKA R B", "2622K1470", "CS", "928", "SubscriptionSweep", "Detect recurring subscriptions from bank alerts", 1, 1],
    ],
  },
  {
    number: 233,
    venue: "CF104",
    members: [
      [929, "HEMA M", "2522K1716", "CS", "929", "CalmCampus", "Book anonymous college counselling sessions discreetly", 1, 1],
      [930, "MOHANA PRIYA M", "2522K1742", "CS", "930", "BirdBuddy", "Identify wild birds by photo call", 1, 1],
      [931, "SASMITHA BALASUBRAMANI", "2522K1776", "CS", "931", "MathLens", "Solve photographed maths problems step wise", 1, 1],
      [932, "MOHANPANDI S", "2522K1743", "CS", "932", "FurnitureFit", "Measure room furniture fit using AR", 0, 0],
    ],
  },
  {
    number: 234,
    venue: "CF104",
    members: [
      [933, "BOOMIKA S", "2522K1690", "CS", "933", "NetworkNook", "Track professional networking contacts and followups", 1, 1],
      [934, "PRATEEKSHA R", "2522K1753", "CS", "934", "StrengthSpotter", "Discover and apply top character strengths", 1, 1],
      [935, "DANUSRI K", "2622K1480", "CS", "935", "GigGuard", "Track gig worker earnings and fuel", 1, 1],
      [936, "SUBASRI K", "2622K1577", "CS", "936", "EventPlanner Pro", "Manage wedding vendors budgets and timelines", 1, 1],
    ],
  },
  {
    number: 235,
    venue: "CF104",
    members: [
      [937, "ASWATHI K", "2522K1686", "CS", "937", "GeoGlobeKids", "Explore world geography on 3D globe", 1, 1],
      [938, "SHIVAKOWSHIK G", "2522K1780", "CS", "938", "SpeedBump Map", "Map potholes and road bumps crowdsourced", 0, 0],
      [939, "YOGESHWARAN P", "2522K1802", "CS", "939", "ChitTrack", "Manage chit funds and group savings", 1, 1],
      [940, "RETHANYA SREE V J", "2622K1542", "CS", "940", "VendorVault", "Track daily household vendor deliveries bills", 1, 1],
    ],
  },
  {
    number: 236,
    venue: "CG113",
    members: [
      [941, "JANANDHENI V", "2522K1718", "CS", "941", "CalendarCraft", "Merge multiple calendars to schedule meetings", 1, 1],
      [942, "LALITH PRANAV K", "2522K1735", "CS", "942", "CurrencyCue", "Identify Indian currency aloud for blind", 1, 1],
      [943, "SIVA PRAKASH B", "2522K1785", "CS", "943", "RentRight", "Protect tenants with rental condition logs", 1, 1],
      [944, "SANDHIYA R", "2622K1556", "CS", "944", "PaintPicker", "Visualize paint colours on room walls", 1, 1],
    ],
  },
  {
    number: 237,
    venue: "CF109(Lab 9)",
    members: [
      [945, "GOWTHAM K", "2522K1711", "CS", "945", "DwellDesk", "Store home documents and service contacts", 1, 1],
      [946, "ANUS VIKRAM V", "2522K1681", "CS", "946", "BudgetBee", "Categorize expenses automatically from bank SMS", 1, 1],
      [947, "SHINO MATHEW M", "2622K1565", "CS", "947", "EV Range Planner", "Plan electric vehicle trips with charging", 1, 1],
      [948, "SRISTIJANNETH J", "2622K1574", "CS", "948", "TruckerTales", "Review highway rest stops for truckers", 1, 1],
    ],
  },
  {
    number: 238,
    venue: "CF104",
    members: [
      [949, "BOOPESH S V", "2522K1691", "CS", "949", "AccessMap", "Report public accessibility obstacles to authorities", 1, 1],
      [950, "MADHAV M", "2522K1736", "CS", "950", "WarrantyWallet", "Store bill receipts and warranty alerts", 1, 1],
      [951, "GURUDEV K N", "2622K1493", "CS", "951", "OneHandKeys", "Provide compact one handed phone keyboard", 1, 1],
      [952, "LOGESH R", "2622K1509", "CS", "952", "CabCompare", "Compare cab auto bike taxi fares", 1, 1],
    ],
  },
  {
    number: 239,
    venue: "CF104",
    members: [
      [953, "DHARANEESH A", "2522K1700", "CS", "953", "MindfulMinutes", "Offer quick one minute micro meditations", 1, 1],
      [954, "DIVYA R", "2522K1705", "CS", "954", "ExamBuddy", "Revise state board syllabus with mocks", 1, 1],
      [955, "SHYAM PRASATH R", "2622K1567", "CS", "955", "KitchenSense", "Guide blind cooks with spoken timers", 1, 1],
      [956, "VIKASINI T", "2622K1591", "CS", "956", "PetTag QR", "Create private QR tags for pets", 1, 1],
    ],
  },
  {
    number: 240,
    venue: "CF109(Lab 9)",
    members: [
      [957, "ESAKKI MASANIC SENTHILKUMAR", "2522K1708", "CS", "957", "ThoughtDump", "Record private voice vents with reflection", 1, 1],
      [958, "RAGHUNANDHAN S T", "2522K1758", "CS", "958", "FodderFinder", "Buy local green fodder in bulk", 1, 1],
      [959, "RITHISH P", "2622K1546", "CS", "959", "SafeTouch Learn", "Teach children body safety via stories", 1, 1],
      [960, "NITHIN VARDHAN K S", "2622K1527", "CS", "960", "PetPhoto Diary", "Keep visual photo diary for pets", 1, 1],
    ],
  },
  {
    number: 241,
    venue: "CF109(Lab 9)",
    members: [
      [961, "KAPILAN S", "2522K1729", "CS", "961", "StudyCircle", "Form subject study circles with peers", 1, 1],
      [962, "PRIYA P", "2522K1755", "CS", "962", "ExamScribe", "Dictate exam answers as digital scribe", 1, 1],
      [963, "DHIVYA PRAVEEN K", "2622K1488", "CS", "963", "HillDriveGuide", "Guide safe driving on ghat roads", 1, 1],
      [964, "NETHARA G K", "2622K1525", "CS", "964", "BoundaryBuddy", "Rehearse assertive communication via role play", 1, 1],
    ],
  },
  {
    number: 242,
    venue: "CF109(Lab 9)",
    members: [
      [965, "MELVIN LOUIS J", "2522K1739", "CS", "965", "CaseCue", "Track lawyer court dates and billing", 0, 0],
      [966, "MITHUN KRITHIK K A", "2522K1741", "CS", "966", "SecureSwitch", "Control home security relays and cameras", 1, 1],
      [967, "SIVAPRAKASH R", "2522K1786", "CS", "967", "VocabVillage", "Grow virtual village by learning words", 1, 1],
      [968, "SUDHIR PRAKASH R", "2622K1578", "CS", "968", "Magnifind", "Magnify and read small print aloud", 1, 1],
    ],
  },
  {
    number: 243,
    venue: "CF109(Lab 9)",
    members: [
      [969, "CIBHI NANDAN P A", "2522K1694", "CS", "969", "TrainTail", "Coach dog obedience with built clicker", 1, 1],
      [970, "ARUNA D", "2522K1684", "CS", "970", "TapFree", "Control phone hands free via head", 1, 1],
      [971, "SANDHIYA J", "2522K1767", "CS", "971", "SolarSaver", "Calculate rooftop solar size and payback", 1, 1],
      [972, "ARUNPRASATH T", "2622K1469", "CS", "972", "CurioCam", "Tell stories from scanned everyday objects", 1, 1],
    ],
  },
  {
    number: 244,
    venue: "CG113",
    members: [
      [973, "CIBI SARAN DURAISAMY", "2522K1695", "CS", "973", "PeerListen", "Offer anonymous moderated peer support chat", 1, 1],
      [974, "HARSHANAA P", "2522K1715", "CS", "974", "VoiceTodo", "Create tasks hands free by speaking", 1, 1],
      [975, "RIYASHINI S", "2622K1550", "CS", "975", "BreatheHome", "Monitor indoor air quality and fumes", 1, 1],
      [976, "SUBASHINI R", "2622K1576", "CS", "976", "ParaTrack", "Find adaptive sports clubs for disability", 1, 1],
    ],
  },
  {
    number: 245,
    venue: "CF109(Lab 9)",
    members: [
      [977, "DHANYA T S", "2522K1699", "CS", "977", "DailyDebrief", "Conduct five minute evening reflection reviews", 1, 1],
      [978, "KIRUBAKARAN P", "2522K1732", "CS", "978", "GardenGuru", "Plan home terrace and balcony gardens", 1, 1],
      [979, "ANAND M P", "2622K1466", "CS", "979", "GestureHome", "Control home appliances using head gestures", 1, 1],
      [980, "NEHA S", "2622K1524", "CS", "980", "BatchBrain", "Batch similar tasks into focused slots", 1, 1],
    ],
  },
  {
    number: 246,
    venue: "CF111(Lab 10)",
    members: [
      [981, "HARIDHARSHINI C", "2522K1712", "CS", "981", "CarCareConnect", "Compare nearby garages and book service", 1, 1],
      [982, "SUDARSANA S S", "2522K1792", "CS", "982", "LibraryLoop Kids", "Log school library books for badges", 1, 1],
      [983, "NAVEENKUMAR N", "2622K1523", "CS", "983", "MusicianMate", "Manage band setlists rehearsals and payments", 1, 1],
      [984, "SHRUTHI M", "2622K1566", "CS", "984", "SecondBrain Search", "Search local personal files semantically offline", 1, 1],
    ],
  },
  {
    number: 247,
    venue: "CF111(Lab 10)",
    members: [
      [985, "KIRUSIKA R M", "2522K1733", "CS", "985", "SchoolRide Track", "Track live school bus stop arrivals", 1, 1],
      [986, "DEEPIT S S", "2522K1696", "CS", "986", "DashCamCloud", "Record loop dashcam video with impact", 0, 0],
      [987, "RETHISH M", "2622K1543", "CS", "987", "AutoGarage Manager", "Manage small garage job cards digitally", 1, 1],
      [988, "SIVAPRASANTH G", "2622K1570", "CS", "988", "ResearchRadar", "Follow research papers citations and deadlines", 1, 1],
    ],
  },
  {
    number: 248,
    venue: "CG113",
    members: [
      [989, "PAVISHNA K", "2522K1748", "CS", "989", "PackSmart", "Build tailored reusable trip packing lists", 0, 0],
      [990, "PRANIKA R", "2522K1752", "CS", "990", "WeekendWise", "Plan balanced restful weekend schedules smartly", 1, 1],
      [991, "DEEPITHA E", "2622K1482", "CS", "991", "RhymesAndRhythms", "Sing interactive nursery rhymes in Tamil", 1, 1],
      [992, "SANTHOSH DANIEL A", "2622K1560", "CS", "992", "PetWeight Watch", "Track pet weight against breed ranges", 1, 1],
    ],
  },
  {
    number: 249,
    venue: "CF115",
    members: [
      [993, "PRANAV J", "2522K1750", "CS", "993", "ClockWise Kids", "Teach kids time with analogue clock", 1, 1],
      [994, "SAMUKTHA S", "2522K1766", "CS", "994", "AutiRoutine", "Create visual picture schedules for autism", 1, 1],
      [995, "NALLASAMY A", "2522K1746", "CS", "995", "PuzzlePath", "Build critical thinking with logic puzzles", 1, 1],
      [996, "SUBHASHINI B", "2522K1790", "CS", "996", "PetMeds Reminder", "Manage pet medicine doses and refills", 0, 0],
    ],
  },
  {
    number: 250,
    venue: "CF109(Lab 9)",
    members: [
      [997, "SANJAY THAVANASH K", "2522K1772", "CS", "997", "PetTravel Pass", "Check rules for travelling with pets", 1, 1],
      [998, "JEEVANANTHAM K", "2522K1723", "CS", "998", "AngerAnchor", "Manage anger with paced breathing prompts", 1, 1],
      [999, "VIKASH H", "2522K1801", "CS", "999", "BeeKeeper Buddy", "Log bee hive inspections and yield", null, 1],
      [1000, "SAAI SANJAY J M", "2622K1553", "CS", "1000", "DoubtDrop", "Let shy students ask questions anonymously", 1, 1],
    ],
  },
  {
    number: 251,
    venue: "CF115",
    members: [
      [1001, "SARAN R", "2522K1775", "CS", "1001", "RemindMeThere", "Trigger tasks based on arrival location", 1, 1],
      [1002, "KISHORE K V", "2522K1734", "CS", "1002", "StressSense", "Guide smartwatch breathing via heart rate", 1, 1],
      [1003, "SANJAY T", "2522K1771", "CS", "1003", "TollTrack", "Log FASTag tolls and dispute errors", 1, 1],
      [1004, "SIVAPRAKASH R", "2622K1569", "CS", "1004", "Turtle Watch", "Report sea turtle nests for conservation", 1, 1],
    ],
  },
  {
    number: 252,
    venue: "CF115",
    members: [
      [1005, "SRINIDHI R", "2522K1789", "CS", "1005", "FleetPulse", "Track small delivery fleet via GPS", 1, 1],
      [1006, "DHAVANITHI A", "2522K1704", "CS", "1006", "DotLearn", "Learn English Tamil braille via game", 1, 1],
      [1007, "GOPALA KRISHNAN D", "2522K1710", "CS", "1007", "SeniorEase", "Simplify smartphone launcher for elderly users", 1, 1],
      [1008, "RITTHIKA A", "2622K1549", "CS", "1008", "LaneLens", "Warn novice drivers of lane drift", 1, 1],
    ],
  },
  {
    number: 253,
    venue: "CF111(Lab 10)",
    members: [
      [1009, "THARUN G", "2522K1798", "CS", "1009", "DriverDrowsy", "Alert drivers when drowsiness is detected", 1, 1],
      [1010, "DHARSHINI B", "2522K1702", "CS", "1010", "InternHunt", "Discover and apply to internships easily", 1, 1],
      [1011, "MADHUMITHA K", "2522K1737", "CS", "1011", "DyslexiFont Studio", "Customize reading overlay for dyslexia support", 1, 1],
      [1012, "DIVYA S S", "2622K1491", "CS", "1012", "BudgetHaven", "Plan monthly family budgets and forecasts", 1, 1],
    ],
  },
  {
    number: 254,
    venue: "CF111(Lab 10)",
    members: [
      [1013, "RITHANYA S", "2522K1762", "CS", "1013", "ShortcutSensei", "Learn daily keyboard shortcuts for productivity", 0, 0],
      [1014, "KAMALESH H", "2522K1726", "CS", "1014", "FeedWisePoultry", "Manage poultry flock feed and eggs", 1, 1],
      [1015, "KARNIKA S", "2522K1730", "CS", "1015", "LonelyNoMore", "Connect isolated people via hobby meetups", 1, 1],
      [1016, "SANMATI G J", "2622K1559", "CS", "1016", "SurveyorSight", "Plot land survey boundaries on map", 1, 1],
    ],
  },
  {
    number: 255,
    venue: "CF115",
    members: [
      [1017, "SANJAYRAAM S", "2522K1773", "CS", "1017", "HearMore", "Amplify speech and reduce background noise", 1, 1],
      [1018, "APARNA VIJAYAN", "2522K1682", "CS", "1018", "PlantSafePets", "Check if plants are pet toxic", 1, 1],
      [1019, "DHANUMALYAN M J", "2622K1484", "CS", "1019", "DogParksNear", "Map dog friendly parks and cafes", 1, 1],
      [1020, "MOUNICA SRI P", "2622K1519", "CS", "1020", "KeyKeeper", "Tag photos of stored household items", 1, 1],
    ],
  },
  {
    number: 256,
    venue: "CF115",
    members: [
      [1021, "SHREENITHI G", "2522K1782", "CS", "1021", "HobbyHunt", "Discover hobbies via seven day challenges", 1, 1],
      [1022, "DHANUSRI M", "2522K1697", "CS", "1022", "CowCare", "Manage dairy cattle milk and breeding", 1, 1],
      [1023, "PRATHIBA M", "2522K1754", "CS", "1023", "TrafficFine Tracker", "Check pending vehicle traffic challans online", 1, 1],
      [1024, "PRANIT S", "2622K1535", "CS", "1024", "HeatSafe Pets", "Warn pet owners during local heatwaves", 1, 1],
    ],
  },
  {
    number: 257,
    venue: "CF115",
    members: [
      [1025, "PRANEETHA YUVARAJ", "2522K1751", "CS", "1025", "MovingMate", "Plan home relocation checklists and boxes", 1, 1],
      [1026, "SUJITHA S", "2522K1794", "CS", "1026", "FishFarm Aqua", "Manage fish farm ponds and oxygen", 1, 1],
      [1027, "KARTHIKA S", "2622K1504", "CS", "1027", "SnapScan Docs", "Scan organize and search paper documents", 1, 1],
      [1028, "MATHAN KUMAR D", "2622K1513", "CS", "1028", "PetFood Scanner", "Scan pet food labels for suitability", 1, 1],
    ],
  },
  {
    number: 258,
    venue: "CF111(Lab 10)",
    members: [
      [1029, "RACHANA N", "2522K1757", "CS", "1029", "ResumeForge", "Build ATS friendly tailored PDF resumes", 1, 1],
      [1030, "SUMAN S A", "2522K1795", "CS", "1030", "LeakAlert", "Detect home water leaks with sensors", 1, 1],
      [1031, "SANJEEVVIKASH R", "2622K1558", "CS", "1031", "DescribeIt", "Describe social media images for blind", 1, 1],
      [1032, "VIKASHINI K", "2622K1590", "CS", "1032", "SchoolScout", "Compare nearby schools by fees board", 1, 1],
    ],
  },
  {
    number: 259,
    venue: "CF109(Lab 9)",
    members: [
      [1033, "THIRISHA K", "2522K1799", "CS", "1033", "PlayPath", "Track toddler developmental milestones zero five", 0, 0],
      [1034, "GAYATHRI S", "2522K1709", "CS", "1034", "ShopSense", "Guide blind shoppers to store aisles", 1, 1],
      [1035, "RITHISH T", "2522K1763", "CS", "1035", "SiteSupervisor", "Compile daily construction site progress reports", 0, 0],
      [1036, "SIVAGURU G", "2622K1568", "CS", "1036", "TinyTimeline", "Teach history via interactive illustrated timelines", 1, 1],
    ],
  },
  {
    number: 260,
    venue: "CF109(Lab 9)",
    members: [
      [1037, "VARSHINI S", "2522K1800", "CS", "1037", "LabLink", "Track diagnostic lab samples via barcodes", 1, 1],
      [1038, "INDHUJA P R", "2522K1717", "CS", "1038", "PetSmile", "Schedule pet teeth and hygiene care", 1, 1],
      [1039, "LOGESH K", "2622K1508", "CS", "1039", "NatureNudge", "Encourage spending time in green parks", 1, 1],
      [1040, "VANASELVI S", "2622K1587", "CS", "1040", "SmartPlug Scheduler", "Schedule smart plugs to cut standby", 1, 1],
    ],
  },
  {
    number: 261,
    venue: "CF111(Lab 10)",
    members: [
      [1041, "RETHIK ROSAN M N", "2522K1761", "CS", "1041", "BurnoutRadar", "Check weekly burnout risk for professionals", 1, 1],
      [1042, "KABI SURYA N", "2522K1725", "CS", "1042", "BusBuddy", "Announce approaching buses for blind commuters", 1, 1],
      [1043, "SUBIR S", "2522K1791", "CS", "1043", "AccessAudit", "Scan websites for WCAG accessibility issues", 1, 1],
      [1044, "DHANUSRI D U", "2622K1486", "CS", "1044", "PetPlaydate", "Connect neighbourhood pets for safe playdates", 1, 1],
    ],
  },
  {
    number: 262,
    venue: "CF109(Lab 9)",
    members: [
      [1045, "NARENDRAN T", "2522K1747", "CS", "1045", "PestPatrol", "Identify household pests and schedule prevention", 1, 1],
      [1046, "SHYAM N", "2522K1784", "CS", "1046", "SignDoc Lite", "Sign PDF documents digitally without printing", 1, 1],
      [1047, "ARUN PRANAV E", "2622K1468", "CS", "1047", "ModMotive", "Check legal vehicle modifications and costs", 1, 1],
      [1048, "SELVADHARSHINI K", "2622K1563", "CS", "1048", "WeaverWorks", "Connect handloom weavers directly with buyers", 1, 1],
    ],
  },
  {
    number: 263,
    venue: "CF111(Lab 10)",
    members: [
      [1049, "SANJAY KRISHNA S", "2522K1768", "CS", "1049", "VirtualLab Jr", "Run virtual science lab experiments safely", 1, 1],
      [1050, "SANJAY S", "2522K1770", "CS", "1050", "ProjectPetal", "Visualize group project tasks as petals", 1, 1],
      [1051, "SURENTAR P J", "2622K1579", "CS", "1051", "FlashFocus", "Break stuck tasks into two minutes", 1, 1],
      [1052, "TANUSRI J", "2622K1582", "CS", "1052", "Pet Telehealth", "Link pet owners with vets video", 1, 1],
    ],
  },
  {
    number: 264,
    venue: "CF115",
    members: [
      [1053, "SANJEEVEE KC", "2522K1774", "CS", "1053", "PharmaPal", "Manage small pharmacy stock and expiries", 1, 1],
      [1054, "SUNITHA D", "2522K1796", "CS", "1054", "PayVoice", "Guide blind users through UPI payments", 1, 1],
      [1055, "KANISHKA S", "2622K1502", "CS", "1055", "RainHarvest", "Calculate rooftop rainwater harvesting tank designs", 1, 1],
      [1056, "SAHARNIKA R", "2622K1554", "CS", "1056", "LaughLab", "Deliver daily clean humour and jokes", 1, 1],
    ],
  },
  {
    number: 265,
    venue: "CF111(Lab 10)",
    members: [
      [1057, "SURYA KUMAR S", "2522K1797", "CS", "1057", "FearLadder", "Manage phobias via guided exposure ladders", 1, 1],
      [1058, "SHRUTHI S", "2522K1783", "CS", "1058", "FluentSteps", "Coach speech practice for people stuttering", 1, 1],
      [1059, "VIKHASHINI R", "2622K1592", "CS", "1059", "InsuranceAgent Hub", "Manage insurance client renewals and claims", 1, 1],
      [1060, "YAZHINI G", "2622K1594", "CS", "1060", "RTO Assist", "Guide vehicle registration transfers and renewals", 1, 1],
    ],
  },
  {
    number: 266,
    venue: "CF114",
    members: [
      [1061, "SASWINTH J C", "2522K1777", "CS", "1061", "Sparsh Touch Graphs", "Convert charts into sound for blind", 1, 1],
      [1062, "BRINDHASHREE K", "2522K1692", "CS", "1062", "HelpHours", "Track domestic helper attendance and wages", 1, 1],
      [1063, "DEVADARSINI C", "2622K1483", "CS", "1063", "CleanCycle", "Generate room wise home cleaning schedules", 1, 1],
      [1064, "RAGAVI S", "2622K1540", "CS", "1064", "HotelHousekeep", "Manage hotel housekeeping rooms and linen", 1, 1],
    ],
  },
  {
    number: 267,
    venue: "CF113",
    members: [
      [1065, "SHIVA S", "2522K1779", "CS", "1065", "PawCover", "Compare pet insurance plans and claims", 1, 1],
      [1066, "JANANI PRIYA B", "2522K1719", "CS", "1066", "TinyAuthors", "Compile children picture stories into ebooks", 1, 1],
      [1067, "JEEVANANDHAM S", "2522K1722", "CS", "1067", "WeekWise", "Plan weekly outcomes every Sunday evening", 0, 0],
      [1068, "RENUKA V", "2522K1760", "CS", "1068", "StageKids", "Practice one minute speeches for children", 1, 1],
    ],
  },
  {
    number: 268,
    venue: "CF111(Lab 10)",
    members: [
      [1069, "SMRITHI S P", "2522K1787", "CS", "1069", "KindnessKarma", "Deliver daily act of kindness challenges", 1, 1],
      [1070, "HARIHARAN K", "2522K1713", "CS", "1070", "MediAccess", "Help deaf patients communicate at hospitals", 0, 0],
      [1071, "NAGHUL AADHITHYA M", "2522K1744", "CS", "1071", "SwitchControl", "Operate phones via single switch scanning", 1, 1],
      [1072, "MITHRA P", "2622K1515", "CS", "1072", "RoadTrip Pals", "Plan group road trips and convoys", 1, 1],
    ],
  },
  {
    number: 269,
    venue: "CF114",
    members: [
      [1073, "LAKMITHA SRI V T", "2422K0070", "CS", "1073", "FixItFast", "Book verified home repair technicians upfront", 1, 1],
      [1074, "HARSHINI J", "2422K0060", "CS", "1074", "First90", "Guide new hires through ninety days", 1, 1],
      [1075, "VISHWEAASH SULUR CHINNASWAMY", "2422K0111", "CS", "1075", "AmbuLane", "Alert drivers to clear ambulance paths", 1, 1],
      [1076, "BIRUNDHA G", "2622K1477", "CS", "1076", "CareerCompass", "Recommend career paths from student skills", 1, 1],
    ],
  },
  {
    number: 270,
    venue: "CF114",
    members: [
      [1077, "SUJAYARAM S", "2522K1793", "CS", "1077", "Dayline", "Build automatic daily phone activity journal", 1, 1],
      [1078, "EBINESH J", "2522K1707", "CS", "1078", "TalkBoard", "Speak sentences from picture communication board", 1, 1],
      [1079, "DHANUSREE E", "2622K1485", "CS", "1079", "DecisionDice", "Score hard decisions with weighted criteria", 1, 1],
      [1080, "NAVEENA A", "2622K1521", "CS", "1080", "AccessTrip", "Plan accessible travel for disabled people", 1, 1],
    ],
  },
  {
    number: 271,
    venue: "CF111(Lab 10)",
    members: [
      [1081, "MITHINKUMAR R", "2622K1514", "CS", "1081", "SafeAlert Deaf", "Alert deaf users to emergency sounds", 1, 1],
      [1082, "NIKILESH V", "2622K1526", "CS", "1082", "SoundSight", "Provide live captions for deaf meetings", 1, 1],
      [1083, "BOOMIKA SRI M", "2622K1478", "CS", "1083", "SunriseRitual", "Build mood lifting morning daily routines", 1, 1],
      [1084, "KANSHIYA G", "2622K1503", "CS", "1084", "KeylessKey", "Use smartphone as Bluetooth car key", 1, 1],
    ],
  },
  {
    number: 272,
    venue: "CF112",
    members: [
      [1085, "HASWANTH K E", "2622K1497", "CS", "1085", "SnakeSafe", "Identify snakes and contact local rescuers", 1, 1],
      [1086, "NITHIS M", "2622K1528", "CS", "1086", "SkillSprout", "Discover and book kids hobby classes", 1, 1],
      [1087, "JISHNU G", "2622K1501", "CS", "1087", "SecurityGuard", "Log security guard NFC patrol checkpoints", 1, 1],
      [1088, "ASHWIN V", "2622K1472", "CS", "1088", "ShopSight", "Read product labels aloud for blind", 1, 1],
    ],
  },
  {
    number: 273,
    venue: "CF112",
    members: [
      [1089, "MOHAMMAD HASEEB H", "2622K1517", "CS", "1089", "SportsCoach Board", "Plan sports training tactics and attendance", 1, 1],
      [1090, "DAYADHARAN P", "2622K1481", "CS", "1090", "SpareSwap", "Buy and sell used spare parts", 1, 1],
      [1091, "BALAJI C S", "2622K1474", "CS", "1091", "ZooTrail", "Guide zoo visitors with feeding alerts", 1, 1],
      [1092, "KISHOR S M", "2622K1506", "CS", "1092", "Animal Shelter Manager", "Manage animal shelter intakes and adoptions", 1, 1],
    ],
  },
  {
    number: 274,
    venue: "CF114",
    members: [
      [1093, "HARSHINI M V", "2622K1496", "CS", "1093", "CarCareDIY", "Offer AR guides for car maintenance", 1, 1],
      [1094, "HARIDHARAN M D", "2622K1494", "CS", "1094", "MorningMomentum", "Plan backward from fixed start times", 1, 1],
      [1095, "INITHA C", "2622K1498", "CS", "1095", "MindMaze", "Interrupt negative rumination with pattern games", 1, 1],
      [1096, "DAKSHA N G", "2622K1479", "CS", "1096", "ConfideCircle", "Provide private teen journals for counselling", 1, 1],
    ],
  },
  {
    number: 275,
    venue: "CF112",
    members: [
      [1097, "DHARNESH SABAPATHI", "2622K1487", "CS", "1097", "DocuSimplify", "Simplify complex forms into plain language", 1, 1],
      [1098, "ANUTOSHO S", "2622K1467", "CS", "1098", "BankPrep", "Prepare aspirants for banking exams completely", 1, 1],
      [1099, "JACKULIN A", "2622K1499", "CS", "1099", "FactoryFloor", "Log factory shift production and downtime", 1, 1],
      [1100, "LAKSHITHA J", "2622K1507", "CS", "1100", "CodeCoach Interview", "Practice coding interview patterns by company", 1, 1],
    ],
  },
  {
    number: 276,
    venue: "CF111(Lab 10)",
    members: [
      [1101, "RISHIKESH B", "2622K1544", "CS", "1101", "CommuteCompanion", "Suggest commute learning audio by trip", 1, 1],
      [1102, "SARANITH R P", "2622K1562", "CS", "1102", "FurnitureFlip", "Trade second hand furniture locally safely", 1, 1],
      [1103, "THARANEETHARAN V", "2622K1584", "CS", "1103", "ParkGuard", "Detect parked vehicle bumps with alerts", 1, 1],
      [1104, "RITHVIN U N", "2622K1548", "CS", "1104", "AccessJobs", "Connect disabled job seekers with employers", 1, 1],
    ],
  },
  {
    number: 277,
    venue: "CF111(Lab 10)",
    members: [
      [1105, "RAGAVI N", "2622K1539", "CS", "1105", "HelpLine Atlas", "Find verified Indian mental health helplines", 1, 1],
      [1106, "SRUTHI R", "2622K1575", "CS", "1106", "HandwritingHero", "Improve children handwriting via tablet stylus", 1, 1],
      [1107, "THARLIKA M", "2622K1585", "CS", "1107", "CallCentre Coach", "Coach call centre agents in real", 1, 1],
      [1108, "ROSHINI S", "2622K1552", "CS", "1108", "EventEcho", "Remember family birthdays with gift ideas", 1, 1],
    ],
  },
  {
    number: 278,
    venue: "CF112",
    members: [
      [1109, "PRAKALYA P", "2622K1533", "CS", "1109", "ReadAloud Coach", "Coach young readers on reading fluency", 1, 1],
      [1110, "VINSHIYA G J", "2622K1593", "CS", "1110", "FamilyHub Board", "Share family calendars chores and lists", 1, 1],
      [1111, "SRIMATHI G", "2622K1572", "CS", "1111", "MemoryLane Elders", "Prompt elderly storytelling with old photos", 1, 1],
      [1112, "VIDHYA SRI K", "2622K1589", "CS", "1112", "CaregiverCare", "Support family caregivers against burnout overload", 1, 1],
    ],
  },
  {
    number: 279,
    venue: "CF114",
    members: [
      [1113, "PRITHIKA K", "2622K1538", "CS", "1113", "EcoKids Challenge", "Complete daily eco missions for kids", 1, 1],
      [1114, "SREYA R", "2622K1571", "CS", "1114", "DIYBuddy", "Guide DIY home repairs with estimates", 1, 1],
      [1115, "RITHUVARSHINI S", "2622K1547", "CS", "1115", "StreetDog Feeders Network", "Coordinate street dog feeding and sterilisation", 1, 1],
      [1116, "VAINAVI G G", "2622K1586", "CS", "1116", "DeadlineDash", "Track assignment deadlines with urgency board", 1, 1],
    ],
  },
  {
    number: 280,
    venue: "CF111(Lab 10)",
    members: [
      [1117, "T M NEHAAL", "2622K1581", "CS", "1117", "HomeSitter", "Exchange trusted house sitting among families", 1, 1],
      [1118, "SHALINI P", "2622K1564", "CS", "1118", "ResultReady", "Support students calmly on exam results", 1, 1],
      [1119, "VETHAVARNA K S", "2622K1588", "CS", "1119", "Subtitle Studio", "Subtitle regional videos via community volunteers", 1, 1],
      [1120, "YOGITHA R", "2622K1595", "CS", "1120", "DreamDiary", "Record voice dreams and tag themes", 1, 1],
    ],
  },
  {
    number: 281,
    venue: "CF112",
    members: [
      [1121, "LOHITH S", "2422K0072", "CS", "1121", "CompostCoach", "Guide home kitchen waste composting setup", 1, 1],
      [1122, "SURIYAPRAKASH K", "2422K0103", "CS", "1122", "LicenseLearn", "Prepare learners for RTO driving tests", 1, 1],
      [1123, "SIVATHARINI M S", "2422K0099", "CS", "1123", "CatChat", "Interpret cat behaviour and wellness signs", 1, 1],
      [1124, "SHAHANA S", "2522K1778", "CS", "1124", "FestivalPrep", "Plan household festivals checklists and budgets", 1, 1],
    ],
  },
  {
    number: 282,
    venue: "CF112",
    members: [
      [1125, "RAMKUMAR S", "2422K0089", "CS", "1125", "FirstPR", "Guide students first open source contribution", 1, 1],
      [1126, "JEEVAN P K", "2422K0065", "CS", "1126", "BrailleBridge", "Convert printed text to braille output", 1, 1],
      [1127, "MOHAN PRASATH P", "2622K1518", "CS", "1127", "AbacusAR", "Train kids mental math via AR", 1, 1],
      [1128, "HARISH K", "2622K1495", "CS", "1128", "SkillStack", "Break learning goals into skill roadmaps", 1, 1],
    ],
  },
  {
    number: 283,
    venue: "CF114",
    members: [
      [1129, "VENKATESH P", "2422J0161", "BCA", "1129", "Shopping Price Per Unit", "Difficulty comparing prices across package sizes", 1, 1],
      [1130, "SANSUKUMAR S", "2422J0147", "BCA", "1130", "Weekly Spending Limit", "Difficulty controlling weekly personal expenses", 1, 1],
      [1131, "RAHUL S", "2426J1547", "IT", "1131", "Reportly", "Difficulty understanding and practising reported speech", 1, 1],
      [1132, "PRADA S", "2426J1536", "IT", "1132", "Rootora", "Difficulty understanding roots and word formations", 1, 1],
    ],
  },
  {
    number: 284,
    venue: "CF114",
    members: [
      [1133, "SANJAY N", "2426K0211", "Computer Technology", "1133", "Oldlink", "Difficulty finding suitable old age homes", 1, 1],
      [1134, "VIJAY ATHITHYAA M", "2426K0225", "Computer Technology", "1134", "Fresherforge", "Lack of professional workplace behaviour knowledge", 0, 0],
      [1135, "HARISH T", "2422K0058", "CS", "1135", "StepByStep", "Difficulty completing multi-step self-care tasks for people with cognitive disabilities", 1, 1],
      [1136, "SELVAKUMAR R", "2422K0096", "CS", "1136", "RoadTripReady", "Forgetting essential checks and items before long road trips", 1, 1],
    ],
  },
  {
    number: 285,
    venue: "CF113",
    members: [
      [1137, "KARTHICK S", "2626K0025", "Computer Technology", "1137", "Transitcraft", "Manage small business shift swap requests", 1, 1],
      [1138, "SAI SIRANJEEVI S", "2626K0048", "Computer Technology", "1138", "Skywatch", "Identify stars, planets and constellations from your location and the date", 1, 1],
    ],
  },
];
