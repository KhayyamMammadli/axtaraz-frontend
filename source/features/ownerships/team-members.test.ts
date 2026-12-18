import assert from "node:assert/strict";
import { test } from "node:test";
import { publicTeam } from "./team-members";

const member = { id: 11, ownership_id: 2, name: "Şəxs", role: "Təsisçi", status: "published", consent: true };

test("public representatives need publication, individual consent and a matching business", () => {
  assert.deepEqual(publicTeam({ id: 2 }), []);
  assert.deepEqual(publicTeam({ id: 2, public_team: {} }), []);
  assert.deepEqual(publicTeam({ id: 2, public_team: [
    null, {}, { ...member, consent: "true" }, { ...member, consent: false },
    { ...member, status: "draft" }, { ...member, ownership_id: 3 },
    { ...member, id: 0 }, { ...member, role: " " }, { ...member, name: {} },
  ] }), []);
});

test("only public fields are projected, duplicate records and unsafe photos are suppressed", () => {
  const rows = publicTeam({ id: 2, public_team: [
    { ...member, bio: "  Təlimçi  ", photo_url: "https://example.org/avatar.png", email: "hidden@example.org" },
    member,
    { ...member, id: 12, photo_url: "javascript:alert(1)", bio: "hidden@example.org" },
    { ...member, id: 13, photo_url: "https://name:secret@example.org", bio: "+994 50 000 00 00" },
  ] });
  assert.deepEqual(rows, [
    { id: 11, name: member.name, role: member.role, bio: "Təlimçi", photo: "https://example.org/avatar.png" },
    { id: 12, name: member.name, role: member.role, bio: undefined, photo: undefined },
    { id: 13, name: member.name, role: member.role, bio: undefined, photo: undefined },
  ]);
});
