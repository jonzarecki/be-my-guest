import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { dinners } from "./db/schema";
import { getDinner, groupMembers } from "./queries";

export async function lockCalendarForDinner(dinnerId: string): Promise<{ eventId: string; demo: boolean }> {
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    throw new Error("dinner not found");
  }
  const sa = process.env.GOOGLE_CALENDAR_SA_JSON;
  const calendarId = process.env.GOOGLE_CALENDAR_ID;
  const attendees = groupMembers(dinner.groupId)
    .map((row) => row.person?.email)
    .filter((email): email is string => Boolean(email));

  if (!sa || !calendarId) {
    const eventId = dinner.googleCalendarEventId ?? `demo-cal-${dinnerId}`;
    getDb().update(dinners).set({ googleCalendarEventId: eventId }).where(eq(dinners.id, dinnerId)).run();
    return { eventId, demo: true };
  }

  const { google } = await import("googleapis");
  const credentials = JSON.parse(sa) as Record<string, unknown>;
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
  const calendar = google.calendar({ version: "v3", auth });
  const start = dinner.startsAt ?? new Date().toISOString();
  const end = new Date(new Date(start).getTime() + 3 * 60 * 60 * 1000).toISOString();
  const body = {
    summary: "Be My Guest dinner",
    location: dinner.address,
    description: dinner.accessNotes ?? "",
    start: { dateTime: start },
    end: { dateTime: end },
    attendees: attendees.map((email) => ({ email })),
  };
  let eventId = dinner.googleCalendarEventId;
  if (eventId) {
    await calendar.events.patch({ calendarId, eventId, requestBody: body });
  } else {
    const created = await calendar.events.insert({ calendarId, requestBody: body });
    eventId = created.data.id ?? `cal-${dinnerId}`;
  }
  getDb().update(dinners).set({ googleCalendarEventId: eventId }).where(eq(dinners.id, dinnerId)).run();
  return { eventId, demo: false };
}
