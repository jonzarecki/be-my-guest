import { eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  ballots,
  dinners,
  groups,
  hostUnitMembers,
  hostUnits,
  memberships,
  people,
  pollOptions,
  polls,
  seasons,
  signups,
  tokens,
} from "./schema";

function id(prefix: string, key: string): string {
  return `${prefix}_${key}`;
}

export async function seed(): Promise<{ links: string[] }> {
  const db = getDb();
  const links: string[] = [];

  const ilId = "season_il9";
  const nycId = "season_nyc2026";

  db.insert(seasons)
    .values([
      {
        id: ilId,
        slug: "il-9",
        city: "Tel Aviv",
        timezone: "Asia/Jerusalem",
        defaultLocale: "he",
        supportedLocales: "he,en",
        googleFormId: "demo-form-il",
        googleResponseSheetId: "demo-sheet-il",
        startsAt: "2026-10-01",
      },
      {
        id: nycId,
        slug: "nyc-2026",
        city: "New York",
        timezone: "America/New_York",
        defaultLocale: "en",
        supportedLocales: "en,he",
        googleFormId: "demo-form-nyc",
        googleResponseSheetId: "demo-sheet-nyc",
        startsAt: "2026-11-01",
      },
    ])
    .onConflictDoNothing()
    .run();

  const noa = { id: "person_noa", name: "נועה לוי", email: "noa@example.com", address: "רוטשילד 12, תל אביב", diet: "בלי טונה", city: "תל אביב", seasonAdmin: true };
  const tamar = { id: "person_tamar", name: "תמר כהן", email: "tamar@example.com", address: "דיזנגוף 40, תל אביב-יפו", diet: "צמחוני", city: "תל אביב", seasonAdmin: false };
  const itamar = { id: "person_itamar", name: "איתמר מזרחי", email: "itamar@example.com", address: "המלך ג'ורג' 8, תל אביב", diet: "בלי פירות ים", city: "תל אביב", seasonAdmin: false };
  const gil = { id: "person_gil", name: "גיל אדלר", email: "gil@example.com", address: "אלנבי 3, תל אביב", diet: "", city: "תל אביב", seasonAdmin: false };
  const waitIl = { id: "person_wait_il", name: "מאיה בר", email: "maya@example.com", address: "פלורנטין 9, תל אביב", diet: "אלרגיה לבוטנים", city: "תל אביב", seasonAdmin: false };
  const waitIl2 = { id: "person_wait_il2", name: "יואב כץ", email: "yoavk@example.com", address: "נחלת בנימין 15, תל אביב", diet: "", city: "תל אביב", seasonAdmin: false };
  const roei = { id: "person_roei", name: "רועי לוי", email: "roei@example.com", address: "שינקין 4, תל אביב", diet: "צמחוני", city: "תל אביב", seasonAdmin: false };
  const ben = { id: "person_ben", name: "בן כהן", email: "ben@example.com", address: "דיזנגוף 90, תל אביב", diet: "בלי פירות ים", city: "תל אביב", seasonAdmin: false };
  const shahar = { id: "person_shahar", name: "שחר בר", email: "shahar@example.com", address: "בוגרשוב 22, תל אביב", diet: "", city: "תל אביב", seasonAdmin: false };
  const dana = { id: "person_dana", name: "דנה לוי", email: "dana@example.com", address: "אבן גבירול 55, תל אביב", diet: "בלי גלוטן", city: "תל אביב", seasonAdmin: false };
  const michal = { id: "person_michal", name: "מיכל רוזן", email: "michal@example.com", address: "ירושלים 8, יפו", diet: "בלי בצל", city: "תל אביב", seasonAdmin: false };
  const yoav = { id: "person_yoav", name: "יואב מזרחי", email: "yoav@example.com", address: "הרצל 20, תל אביב", diet: "רגיש לבוטנים", city: "תל אביב", seasonAdmin: false };
  const omri = { id: "person_omri", name: "עמרי כהן", email: "omri@example.com", address: "ביאליק 3, רמת גן", diet: "", city: "רמת גן", seasonAdmin: false };
  const idan = { id: "person_idan", name: "עידן לוי", email: "idan@example.com", address: "ביאליק 3, רמת גן", diet: "צמחוני", city: "רמת גן", seasonAdmin: false };
  const nofar = { id: "person_nofar", name: "נופר טל", email: "nofar@example.com", address: "הנביאים 11, ירושלים", diet: "", city: "ירושלים", seasonAdmin: false };
  const tal = { id: "person_tal", name: "טל אברהם", email: "tal@example.com", address: "הנביאים 11, ירושלים", diet: "טבעוני", city: "ירושלים", seasonAdmin: false };
  const adi = { id: "person_adi", name: "עדי שמש", email: "adi@example.com", address: "הרצל 2, חיפה", diet: "", city: "חיפה", seasonAdmin: false };
  const ronit = { id: "person_ronit", name: "רונית כהן", email: "ronit@example.com", address: "הרצל 2, חיפה", diet: "בלי לקטוז", city: "חיפה", seasonAdmin: false };

  const alex = { id: "person_alex", name: "Alex Rivera", email: "alex@example.com", address: "123 Bedford Ave, Brooklyn", diet: "no shellfish", city: "NYC", seasonAdmin: true };
  const jordan = { id: "person_jordan", name: "Jordan Kim", email: "jordan@example.com", address: "88 Grove St, Manhattan", diet: "", city: "NYC", seasonAdmin: false };
  const sam = { id: "person_sam", name: "Sam Patel", email: "sam@example.com", address: "41-11 24th St, Queens", diet: "lactose-free milk if possible", city: "NYC", seasonAdmin: false };
  const riley = { id: "person_riley", name: "Riley Chen", email: "riley@example.com", address: "200 Court St, Brooklyn", diet: "", city: "NYC", seasonAdmin: false };

  const ilPeople = [noa, tamar, itamar, gil, waitIl, waitIl2, roei, ben, shahar, dana, michal, yoav, omri, idan, nofar, tal, adi, ronit];
  db.insert(people)
    .values([...ilPeople, alex, jordan, sam, riley])
    .onConflictDoNothing()
    .run();
  for (const person of ilPeople) {
    db.update(people)
      .set({ name: person.name, address: person.address, diet: person.diet, city: person.city, seasonAdmin: person.seasonAdmin })
      .where(eq(people.id, person.id))
      .run();
  }

  db.insert(signups)
    .values([
      { id: "signup_noa", seasonId: ilId, personId: noa.id, format: "singles", sheetRowId: "il-2", status: "grouped" },
      { id: "signup_tamar", seasonId: ilId, personId: tamar.id, format: "singles", sheetRowId: "il-3", status: "grouped" },
      { id: "signup_itamar", seasonId: ilId, personId: itamar.id, format: "singles", sheetRowId: "il-4", status: "grouped" },
      { id: "signup_gil", seasonId: ilId, personId: gil.id, format: "singles", sheetRowId: "il-5", status: "grouped" },
      { id: "signup_maya", seasonId: ilId, personId: waitIl.id, format: "singles", sheetRowId: "il-6", status: "pending" },
      { id: "signup_yoavk", seasonId: ilId, personId: waitIl2.id, format: "singles", sheetRowId: "il-7", status: "pending" },
      { id: "signup_roei", seasonId: ilId, personId: roei.id, format: "singles", sheetRowId: "il-8", status: "grouped" },
      { id: "signup_ben", seasonId: ilId, personId: ben.id, format: "singles", sheetRowId: "il-9", status: "grouped" },
      { id: "signup_shahar", seasonId: ilId, personId: shahar.id, format: "singles", sheetRowId: "il-10", status: "grouped" },
      { id: "signup_dana", seasonId: ilId, personId: dana.id, format: "singles", sheetRowId: "il-11", status: "grouped" },
      { id: "signup_michal", seasonId: ilId, personId: michal.id, format: "singles", sheetRowId: "il-12", status: "grouped" },
      { id: "signup_yoav", seasonId: ilId, personId: yoav.id, format: "singles", sheetRowId: "il-13", status: "grouped" },
      { id: "signup_omri", seasonId: ilId, personId: omri.id, format: "singles", sheetRowId: "il-14", status: "grouped" },
      { id: "signup_idan", seasonId: ilId, personId: idan.id, format: "singles", sheetRowId: "il-15", status: "grouped" },
      { id: "signup_nofar", seasonId: ilId, personId: nofar.id, format: "singles", sheetRowId: "il-16", status: "grouped" },
      { id: "signup_tal", seasonId: ilId, personId: tal.id, format: "singles", sheetRowId: "il-17", status: "grouped" },
      { id: "signup_adi", seasonId: ilId, personId: adi.id, format: "singles", sheetRowId: "il-18", status: "grouped" },
      { id: "signup_ronit", seasonId: ilId, personId: ronit.id, format: "singles", sheetRowId: "il-19", status: "grouped" },
      { id: "signup_alex", seasonId: nycId, personId: alex.id, format: "couple", partnerName: "Jordan Kim", sheetRowId: "nyc-2", status: "grouped" },
      { id: "signup_jordan", seasonId: nycId, personId: jordan.id, format: "couple", partnerName: "Alex Rivera", sheetRowId: "nyc-3", status: "grouped" },
      { id: "signup_sam", seasonId: nycId, personId: sam.id, format: "couple", partnerName: "Riley Chen", sheetRowId: "nyc-4", status: "grouped" },
      { id: "signup_riley", seasonId: nycId, personId: riley.id, format: "couple", partnerName: "Sam Patel", sheetRowId: "nyc-5", status: "grouped" },
    ])
    .onConflictDoNothing()
    .run();

  const ilGroup = "group_il_1";
  const ilGroup2 = "group_il_2";
  const ilGroup3 = "group_il_3";
  const ilGroup4 = "group_il_4";
  const ilGroup5 = "group_il_5";
  const nycGroup = "group_nyc_1";
  db.insert(groups)
    .values([
      { id: ilGroup, seasonId: ilId, displayNumber: 1, format: "singles", membershipsLocked: true },
      { id: ilGroup2, seasonId: ilId, displayNumber: 2, format: "singles", membershipsLocked: true },
      { id: ilGroup3, seasonId: ilId, displayNumber: 3, format: "singles", membershipsLocked: true },
      { id: ilGroup4, seasonId: ilId, displayNumber: 4, format: "singles", membershipsLocked: true },
      { id: ilGroup5, seasonId: ilId, displayNumber: 5, format: "singles", membershipsLocked: true },
      { id: nycGroup, seasonId: nycId, displayNumber: 1, format: "couple", membershipsLocked: true },
    ])
    .onConflictDoNothing()
    .run();

  db.insert(memberships)
    .values([
      { id: id("mem", "noa"), groupId: ilGroup, personId: noa.id, role: "participant" },
      { id: id("mem", "tamar"), groupId: ilGroup, personId: tamar.id, role: "participant" },
      { id: id("mem", "itamar"), groupId: ilGroup, personId: itamar.id, role: "participant" },
      { id: id("mem", "gil"), groupId: ilGroup, personId: gil.id, role: "group_admin" },
      { id: id("mem", "roei"), groupId: ilGroup, personId: roei.id, role: "participant" },
      { id: id("mem", "ben"), groupId: ilGroup, personId: ben.id, role: "participant" },
      { id: id("mem", "shahar"), groupId: ilGroup, personId: shahar.id, role: "participant" },
      { id: id("mem", "dana"), groupId: ilGroup, personId: dana.id, role: "participant" },
      { id: id("mem", "michal"), groupId: ilGroup2, personId: michal.id, role: "group_admin" },
      { id: id("mem", "yoav"), groupId: ilGroup2, personId: yoav.id, role: "participant" },
      { id: id("mem", "omri"), groupId: ilGroup3, personId: omri.id, role: "group_admin" },
      { id: id("mem", "idan"), groupId: ilGroup3, personId: idan.id, role: "participant" },
      { id: id("mem", "nofar"), groupId: ilGroup4, personId: nofar.id, role: "participant" },
      { id: id("mem", "tal"), groupId: ilGroup4, personId: tal.id, role: "participant" },
      { id: id("mem", "adi"), groupId: ilGroup5, personId: adi.id, role: "group_admin" },
      { id: id("mem", "ronit"), groupId: ilGroup5, personId: ronit.id, role: "participant" },
      { id: id("mem", "alex"), groupId: nycGroup, personId: alex.id, role: "group_admin" },
      { id: id("mem", "jordan"), groupId: nycGroup, personId: jordan.id, role: "participant" },
      { id: id("mem", "sam"), groupId: nycGroup, personId: sam.id, role: "participant" },
      { id: id("mem", "riley"), groupId: nycGroup, personId: riley.id, role: "participant" },
    ])
    .onConflictDoNothing()
    .run();

  const huNoa = "hu_noa";
  const huTamar = "hu_tamar";
  const huItamar = "hu_itamar";
  const huGil = "hu_gil";
  const huMichal = "hu_michal";
  const huOmri = "hu_omri";
  const huNofar = "hu_nofar";
  const huAdi = "hu_adi";
  const huAlex = "hu_alex";
  const huSam = "hu_sam";

  db.insert(hostUnits)
    .values([
      { id: huNoa, groupId: ilGroup, kind: "singles" },
      { id: huTamar, groupId: ilGroup, kind: "singles" },
      { id: huItamar, groupId: ilGroup, kind: "singles" },
      { id: huGil, groupId: ilGroup, kind: "singles" },
      { id: huMichal, groupId: ilGroup2, kind: "singles" },
      { id: huOmri, groupId: ilGroup3, kind: "singles" },
      { id: huNofar, groupId: ilGroup4, kind: "singles" },
      { id: huAdi, groupId: ilGroup5, kind: "singles" },
      { id: huAlex, groupId: nycGroup, kind: "couple" },
      { id: huSam, groupId: nycGroup, kind: "couple" },
    ])
    .onConflictDoNothing()
    .run();

  db.insert(hostUnitMembers)
    .values([
      { id: id("hum", "noa"), hostUnitId: huNoa, personId: noa.id },
      { id: id("hum", "tamar"), hostUnitId: huTamar, personId: tamar.id },
      { id: id("hum", "itamar"), hostUnitId: huItamar, personId: itamar.id },
      { id: id("hum", "gil"), hostUnitId: huGil, personId: gil.id },
      { id: id("hum", "michal"), hostUnitId: huMichal, personId: michal.id },
      { id: id("hum", "omri"), hostUnitId: huOmri, personId: omri.id },
      { id: id("hum", "nofar"), hostUnitId: huNofar, personId: nofar.id },
      { id: id("hum", "adi"), hostUnitId: huAdi, personId: adi.id },
      { id: id("hum", "alex"), hostUnitId: huAlex, personId: alex.id },
      { id: id("hum", "jordan"), hostUnitId: huAlex, personId: jordan.id },
      { id: id("hum", "sam"), hostUnitId: huSam, personId: sam.id },
      { id: id("hum", "riley"), hostUnitId: huSam, personId: riley.id },
    ])
    .onConflictDoNothing()
    .run();

  const dinnerNoa = "dinner_noa";
  const dinnerTamar = "dinner_tamar";
  const dinnerNyc = "dinner_nyc";

  db.insert(dinners)
    .values([
      {
        id: dinnerNoa,
        groupId: ilGroup,
        hostUnitId: huNoa,
        startsAt: "2026-10-15T19:00:00+03:00",
        address: noa.address,
        accessNotes: "קומה 2, קוד 1234",
        status: "done",
      },
      {
        id: dinnerTamar,
        groupId: ilGroup,
        hostUnitId: huTamar,
        startsAt: "2026-10-22T19:30:00+03:00",
        address: tamar.address,
        accessNotes: null,
        status: "scheduled",
      },
      {
        id: "dinner_michal",
        groupId: ilGroup2,
        hostUnitId: huMichal,
        startsAt: "2026-11-04T20:00:00+03:00",
        address: michal.address,
        accessNotes: null,
        status: "scheduled",
      },
      {
        id: "dinner_omri",
        groupId: ilGroup3,
        hostUnitId: huOmri,
        startsAt: "2026-11-17T20:00:00+03:00",
        address: omri.address,
        accessNotes: null,
        status: "scheduled",
      },
      {
        id: "dinner_nofar",
        groupId: ilGroup4,
        hostUnitId: huNofar,
        startsAt: "2026-11-30T20:00:00+03:00",
        address: nofar.address,
        accessNotes: null,
        status: "scheduled",
      },
      {
        id: "dinner_adi",
        groupId: ilGroup5,
        hostUnitId: huAdi,
        startsAt: "2026-12-12T20:00:00+03:00",
        address: adi.address,
        accessNotes: null,
        status: "scheduled",
      },
      {
        id: dinnerNyc,
        groupId: nycGroup,
        hostUnitId: huAlex,
        startsAt: "2026-11-12T19:30:00-05:00",
        address: alex.address,
        accessNotes: "Brownstone, ring Rivera",
        status: "scheduled",
      },
    ])
    .onConflictDoNothing()
    .run();

  db.update(dinners)
    .set({ address: noa.address, accessNotes: "קומה 2, קוד 1234" })
    .where(eq(dinners.id, dinnerNoa))
    .run();
  db.update(dinners)
    .set({ address: tamar.address, startsAt: "2026-10-22T19:30:00+03:00" })
    .where(eq(dinners.id, dinnerTamar))
    .run();

  db.insert(ballots)
    .values([
      {
        id: id("bal", "tamar_noa"),
        dinnerId: dinnerNoa,
        graderId: tamar.id,
        food: 8,
        hagasha: 7,
        hospitality: 8,
        general: 8,
        submittedAt: new Date().toISOString(),
      },
      {
        id: id("bal", "itamar_noa"),
        dinnerId: dinnerNoa,
        graderId: itamar.id,
        food: 6,
        hagasha: 6,
        hospitality: 7,
        general: 7,
        submittedAt: new Date().toISOString(),
      },
    ])
    .onConflictDoNothing()
    .run();

  const pollId = "poll_il_1";
  db.insert(polls)
    .values({ id: pollId, groupId: ilGroup, dinnerId: dinnerTamar, lockedAt: null })
    .onConflictDoNothing()
    .run();
  db.insert(pollOptions)
    .values([
      { id: "opt_il_a", pollId, startsAt: "2026-10-22T19:30:00+03:00" },
      { id: "opt_il_b", pollId, startsAt: "2026-10-23T20:00:00+03:00" },
    ])
    .onConflictDoNothing()
    .run();
  db.update(pollOptions)
    .set({ startsAt: "2026-10-22T19:30:00+03:00" })
    .where(eq(pollOptions.id, "opt_il_a"))
    .run();

  const tokenRows = [
    { secret: "tok_gil_group", personId: gil.id, scope: "group", foreignId: ilGroup },
    { secret: "tok_tamar_group", personId: tamar.id, scope: "group", foreignId: ilGroup },
    { secret: "tok_noa_host", personId: noa.id, scope: "host_dinner", foreignId: dinnerNoa },
    { secret: "tok_tamar_host", personId: tamar.id, scope: "host_dinner", foreignId: dinnerTamar },
    { secret: "tok_tamar_rate", personId: tamar.id, scope: "rate_dinner", foreignId: dinnerNoa },
    { secret: "tok_gil_rate", personId: gil.id, scope: "rate_dinner", foreignId: dinnerNoa },
    { secret: "tok_gil_rate_tamar", personId: gil.id, scope: "rate_dinner", foreignId: dinnerTamar },
    { secret: "tok_alex_group", personId: alex.id, scope: "group", foreignId: nycGroup },
    { secret: "tok_alex_host", personId: alex.id, scope: "host_dinner", foreignId: dinnerNyc },
    { secret: "tok_sam_rate", personId: sam.id, scope: "rate_dinner", foreignId: dinnerNyc },
  ];

  db.insert(tokens)
    .values(tokenRows.map((row) => ({ id: id("tok", row.secret), ...row })))
    .onConflictDoNothing()
    .run();

  links.push(`/g/${ilGroup}?t=tok_gil_group`);
  links.push(`/g/${nycGroup}?t=tok_alex_group`);
  links.push(`/host/${dinnerTamar}?t=tok_tamar_host`);
  links.push(`/rate/${dinnerNoa}?t=tok_gil_rate`);

  return { links };
}

seed()
  .then(({ links }) => {
    console.info("Seeded. Magic links:");
    for (const link of links) {
      console.info(`  ${link}`);
    }
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
