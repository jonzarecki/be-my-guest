export type FormRow = {
  sheetRowId: string;
  name: string;
  email: string;
  address: string;
  diet: string;
  format: string;
  partnerName?: string;
  whoIKnow?: string;
  notes?: string;
};

export const demoRowsIl: FormRow[] = [
  {
    sheetRowId: "il-7",
    name: "Dana Shalev",
    email: "dana@example.com",
    address: "Nahalat Binyamin 15, Tel Aviv",
    diet: "no mushrooms",
    format: "singles",
  },
];

export const demoRowsNyc: FormRow[] = [
  {
    sheetRowId: "nyc-6",
    name: "Chris Hall",
    email: "chris@example.com",
    address: "10 Hudson Yards, Manhattan",
    diet: "",
    format: "singles",
  },
];

export async function fetchFormRows(sheetId: string | null): Promise<{ rows: FormRow[]; source: "google" | "demo" }> {
  const json = process.env.GOOGLE_SHEETS_SA_JSON;
  if (!json || !sheetId || sheetId.startsWith("demo-")) {
    return { rows: sheetId?.includes("nyc") ? demoRowsNyc : demoRowsIl, source: "demo" };
  }
  const { google } = await import("googleapis");
  const credentials = JSON.parse(json) as Record<string, unknown>;
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  const sheets = google.sheets({ version: "v4", auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: "A:Z",
  });
  const values = res.data.values ?? [];
  const header = values[0] ?? [];
  const nameIdx = header.findIndex((h) => /name|שם/i.test(String(h)));
  const emailIdx = header.findIndex((h) => /email|מייל/i.test(String(h)));
  const addressIdx = header.findIndex((h) => /address|כתובת/i.test(String(h)));
  const dietIdx = header.findIndex((h) => /diet|תזונ/i.test(String(h)));
  const rows: FormRow[] = [];
  values.slice(1).forEach((line, index) => {
    const address = String(line[addressIdx] ?? "").trim();
    const name = String(line[nameIdx] ?? "").trim();
    if (!name || !address) {
      return;
    }
    rows.push({
      sheetRowId: `row-${index + 2}`,
      name,
      email: String(line[emailIdx] ?? ""),
      address,
      diet: String(line[dietIdx] ?? ""),
      format: "singles",
    });
  });
  return { rows, source: "google" };
}
