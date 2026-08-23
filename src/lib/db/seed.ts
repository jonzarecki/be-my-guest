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

  const noa = { id: "person_noa", name: "Noa Levi", email: "noa@example.com", address: "Rothschild 12, Tel Aviv", diet: "no tuna", city: "Tel Aviv", seasonAdmin: true };
  const tamar = { id: "person_tamar", name: "Tamar Cohen", email: "tamar@example.com", address: "Dizengoff 40, Tel Aviv", diet: "vegetarian — vegetables on the side is fine", city: "Tel Aviv", seasonAdmin: false };
  const itamar = { id: "person_itamar", name: "Itamar Mizrahi", email: "itamar@example.com", address: "King George 8, Tel Aviv", diet: "no seafood", city: "Tel Aviv", seasonAdmin: false };
  const gil = { id: "person_gil", name: "Gil Adler", email: "gil@example.com", address: "Allenby 3, Tel Aviv", diet: "", city: "Tel Aviv", seasonAdmin: false };
  const waitIl = { id: "person_wait_il", name: "Maya Bar", email: "maya@example.com", address: "Florentin 9, Tel Aviv", diet: "nut allergy", city: "Tel Aviv", seasonAdmin: false };

  const alex = { id: "person_alex", name: "Alex Rivera", email: "alex@example.com", address: "123 Bedford Ave, Brooklyn", diet: "no shellfish", city: "NYC", seasonAdmin: true };
  const jordan = { id: "person_jordan", name: "Jordan Kim", email: "jordan@example.com", address: "88 Grove St, Manhattan", diet: "", city: "NYC", seasonAdmin: false };
  const sam = { id: "person_sam", name: "Sam Patel", email: "sam@example.com", address: "41-11 24th St, Queens", diet: "lactose-free milk if possible", city: "NYC", seasonAdmin: false };
  const riley = { id: "person_riley", name: "Riley Chen", email: "riley@example.com", address: "200 Court St, Brooklyn", diet: "", city: "NYC", seasonAdmin: false };

  db.insert(people)
    .values([noa, tamar, itamar, gil, waitIl, alex, jordan, sam, riley])
    .onConflictDoNothing()
    .run();

  db.insert(signups)
    .values([
      { id: "signup_noa", seasonId: ilId, personId: noa.id, format: "singles", sheetRowId: "il-2", status: "grouped" },
      { id: "signup_tamar", seasonId: ilId, personId: tamar.id, format: "singles", sheetRowId: "il-3", status: "grouped" },
      { id: "signup_itamar", seasonId: ilId, personId: itamar.id, format: "singles", sheetRowId: "il-4", status: "grouped" },
      { id: "signup_gil", seasonId: ilId, personId: gil.id, format: "singles", sheetRowId: "il-5", status: "grouped" },
      { id: "signup_maya", seasonId: ilId, personId: waitIl.id, format: "singles", sheetRowId: "il-6", status: "pending" },
      { id: "signup_alex", seasonId: nycId, personId: alex.id, format: "couple", partnerName: "Jordan Kim", sheetRowId: "nyc-2", status: "grouped" },
      { id: "signup_jordan", seasonId: nycId, personId: jordan.id, format: "couple", partnerName: "Alex Rivera", sheetRowId: "nyc-3", status: "grouped" },
      { id: "signup_sam", seasonId: nycId, personId: sam.id, format: "couple", partnerName: "Riley Chen", sheetRowId: "nyc-4", status: "grouped" },
      { id: "signup_riley", seasonId: nycId, personId: riley.id, format: "couple", partnerName: "Sam Patel", sheetRowId: "nyc-5", status: "grouped" },
    ])
    .onConflictDoNothing()
    .run();

  const ilGroup = "group_il_1";
  const nycGroup = "group_nyc_1";
  db.insert(groups)
    .values([
      { id: ilGroup, seasonId: ilId, displayNumber: 1, format: "singles", membershipsLocked: true },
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
  const huAlex = "hu_alex";
  const huSam = "hu_sam";

  db.insert(hostUnits)
    .values([
      { id: huNoa, groupId: ilGroup, kind: "singles" },
      { id: huTamar, groupId: ilGroup, kind: "singles" },
      { id: huItamar, groupId: ilGroup, kind: "singles" },
      { id: huGil, groupId: ilGroup, kind: "singles" },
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
        accessNotes: "2nd floor, code 1234",
        status: "done",
      },
      {
        id: dinnerTamar,
        groupId: ilGroup,
        hostUnitId: huTamar,
        startsAt: "2026-10-22T20:00:00+03:00",
        address: tamar.address,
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
      { id: "opt_il_a", pollId, startsAt: "2026-10-22T20:00:00+03:00" },
      { id: "opt_il_b", pollId, startsAt: "2026-10-23T20:00:00+03:00" },
    ])
    .onConflictDoNothing()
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
