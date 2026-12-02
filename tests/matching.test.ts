/**
 * Tests for the matching algorithm (src/lib/matching.ts) and chat timing (src/data/chat.ts).
 * Run with:  npm run test:matching
 */
import assert from "node:assert/strict";
import { cannedReply, isChatOpen } from "../src/data/chat.ts";
import { findMatch, earliestSharedTime, milesBetween, type Candidate, type Seeker } from "../src/lib/matching.ts";

// Tuesday Dec 1 2026, 10:00 AM local
const now = new Date(2026, 11, 1, 10, 0, 0);
const evenings = { 0: [20, 21, 22], 1: [20, 21, 22], 2: [20, 21], 3: [20], 4: [20] }; // 5:00-6:30 PM
const stanford = { lat: 37.4275, lng: -122.1697 };
const paloAlto = { lat: 37.4419, lng: -122.143 };
const sf = { lat: 37.7749, lng: -122.4194 };

const seeker: Seeker = { id: "me", book: { key: "seed:fruit-fly", title: "Fruit Fly" }, meetPreference: "in_person",
  where: "Palo Alto", ...paloAlto, radiusMiles: 10, free: { 1: [20, 21] , 3: [4, 5] } };
const maria: Candidate = { id: "maria", name: "Maria", where: "Stanford", ...stanford, free: evenings,
  books: [{ key: "seed:fruit-fly", title: "Fruit Fly" }] };
const sam: Candidate = { id: "sam", name: "Sam", where: "San Francisco", ...sf, free: evenings,
  books: [{ key: "/works/OL1W", title: "fruit fly" }] };          // same title, different key; too far
const noBook: Candidate = { ...maria, id: "nobook", name: "Nobody", books: [{ key: "x", title: "Other" }] };
const busy: Candidate = { ...maria, id: "busy", name: "Busy", free: { 5: [1] } };

// Distance sanity: Stanford <-> Palo Alto ~1.8 mi, Palo Alto <-> SF ~29 mi
const d1 = milesBetween(paloAlto.lat, paloAlto.lng, stanford.lat, stanford.lng);
assert.ok(d1 > 1 && d1 < 3, `stanford-pa ${d1}`);
assert.ok(milesBetween(paloAlto.lat, paloAlto.lng, sf.lat, sf.lng) > 25);

// 1. Picks Maria: same book, shared Tue 5 PM today, 1.8 mi
let m = findMatch(seeker, [noBook, busy, sam, maria], now)!;
assert.equal(m.buddy.id, "maria");
assert.equal(m.start.getDate(), 1); assert.equal(m.start.getHours(), 17); assert.equal(m.start.getMinutes(), 0);
console.log("1 ok:", m.reason);

// 2. Too far + no coords -> text fallback works
m = findMatch({ ...seeker, lat: null, lng: null, where: "stanford, ca" }, [maria], now)!;
assert.equal(m.buddy.id, "maria"); console.log("2 ok:", m.reason);

// 3. Virtual skips region: SF reader Sam matches by title
m = findMatch({ ...seeker, meetPreference: "virtual" }, [sam], now)!;
assert.equal(m.buddy.id, "sam"); console.log("3 ok:", m.reason);

// 4. In person, only Sam (29 mi) -> no match with radius 10, match with radius 40
assert.equal(findMatch(seeker, [sam], now), null);
assert.equal(findMatch({ ...seeker, radiusMiles: 40 }, [sam], now)!.buddy.id, "sam");
console.log("4 ok");

// 5. Times less than an hour away are skipped: at 4:30 PM Tue, 5:00 PM is too soon -> 5:30 PM
const t = earliestSharedTime(seeker.free, maria.free, new Date(2026, 11, 1, 16, 30))!;
assert.equal(t.getHours(), 17); assert.equal(t.getMinutes(), 30); console.log("5 ok");

// 6. Earliest time wins over closeness: Priya free tomorrow morning in Stanford vs Jordan free today 5 PM farther
const jordan: Candidate = { ...maria, id: "jordan", name: "Jordan", lat: 37.48, lng: -122.2, free: { 1: [20] } };
const priya: Candidate = { ...maria, id: "priya", name: "Priya", free: { 3: [4] } };
assert.equal(findMatch(seeker, [priya, jordan], now)!.buddy.id, "jordan"); console.log("6 ok");

// 7. Ties on time go to the closer reader
const near: Candidate = { ...maria, id: "near", name: "Zed", ...paloAlto };
assert.equal(findMatch(seeker, [maria, near], now)!.buddy.id, "near"); console.log("7 ok");

// 8. Never matches yourself; empty availability -> null
assert.equal(findMatch(seeker, [{ ...maria, id: "me" }], now), null);
assert.equal(findMatch({ ...seeker, free: {} }, [maria], now), null); console.log("8 ok");

// 9. Only this week's Calendar counts: on Tuesday, Monday's free time is already past (no wrap to next week),
//    but Sunday at the end of this week still works
assert.equal(findMatch({ ...seeker, free: { 0: [20] } }, [maria], now), null);
const sunday = findMatch({ ...seeker, free: { 6: [6] } }, [{ ...maria, free: { 6: [6] } }], now)!;
assert.equal(sunday.start.getDay(), 0); assert.equal(sunday.start.getDate(), 6); assert.equal(sunday.start.getHours(), 10);
assert.equal(earliestSharedTime({ 6: [29] }, { 6: [29] }, new Date(2026, 11, 6, 21, 0)), null); // Sunday 9:30 PM is < 1 hour away
console.log("9 ok");

// 11. Readers who said no to this request are skipped: next best is Jordan
const jordanToo: Candidate = { ...maria, id: "jordan2", name: "Jordan", ...paloAlto, free: { 1: [21] } };
assert.equal(findMatch({ ...seeker, skip: ["maria"] }, [maria, jordanToo], now)!.buddy.id, "jordan2");
assert.equal(findMatch({ ...seeker, skip: ["maria", "jordan2"] }, [maria, jordanToo], now), null);
console.log("11 ok");

// 10. Chat is open from the match until 2 hours after the meetup, then closed
const meetup = { status: "accepted", proposedAt: new Date(2026, 11, 3, 17, 0).toISOString() } as any;
assert.equal(isChatOpen(meetup, new Date(2026, 11, 2, 12, 0)), true);   // day before
assert.equal(isChatOpen(meetup, new Date(2026, 11, 3, 18, 59)), true);  // during
assert.equal(isChatOpen(meetup, new Date(2026, 11, 3, 19, 0)), false);  // 2 hours after
assert.equal(isChatOpen({ ...meetup, status: "pending" }, new Date(2026, 11, 2)), false);
assert.ok(cannedReply(0).length > 0 && cannedReply(99) === cannedReply(3));
console.log("10 ok");
console.log("ALL MATCHING TESTS PASSED");
