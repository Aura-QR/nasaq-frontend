import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_FILE_SIZE,
  MAX_FILES,
  getResponseId,
  getResponseList,
  mapProjectToFormValues,
  validateFiles,
} from "../src/pages/School/Projects/projectForm.logic.js";

test("validateFiles enforces PDF MIME type, max count, and max size", () => {
  const pdf = { name: "a.pdf", type: "application/pdf", size: 1024 };
  const png = { name: "b.png", type: "image/png", size: 1024 };
  const big = { name: "c.pdf", type: "application/pdf", size: MAX_FILE_SIZE + 1 };

  assert.equal(validateFiles([], [pdf]).valid, true);
  assert.equal(validateFiles([], [png]).valid, false);
  assert.equal(validateFiles([], [big]).valid, false);
  assert.equal(validateFiles(Array(MAX_FILES).fill(pdf), [pdf]).valid, false);
});

test("mapProjectToFormValues extracts subjectId, classIds, slices dueDate, and strips nested keys", () => {
  const mapped = mapProjectToFormValues({
    _id: "p1",
    title: "مشروع العلوم",
    subject: { _id: "s1", name: "علوم" },
    classes: [{ _id: "c1" }, { id: "c2" }],
    academicYear: "y1",
    dueDate: "2026-12-20T12:00:00.000Z",
  });

  assert.equal(mapped.subjectId, "s1");
  assert.deepEqual(mapped.classIds, ["c1", "c2"]);
  assert.equal(mapped.dueDate, "2026-12-20");
  assert.equal("subject" in mapped, false);
  assert.equal("classes" in mapped, false);
});

test("getResponseId and getResponseList unwrap nested response envelopes", () => {
  assert.equal(getResponseId({ data: { data: { project: { _id: "p9" } } } }), "p9");
  assert.equal(getResponseList({ data: { docs: [{ _id: "g1" }] } }).length, 1);
});
