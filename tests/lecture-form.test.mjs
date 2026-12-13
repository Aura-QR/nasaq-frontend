import test from "node:test";
import assert from "node:assert/strict";

import {
  buildLectureSubmitPayload,
  extractInitialLectureFields,
  isLecturePayloadComplete,
  mapClass,
  mapOffering,
  mapTeacher,
  pickDefaultTerm,
  uniqueById,
} from "../src/pages/School/Lectures/lectureForm.logic.js";

test("mapClass, mapOffering, mapTeacher, and uniqueById normalize entities cleanly", () => {
  assert.deepEqual(
    mapClass({
      _id: "c1",
      academicYearId: { name: "1447" },
      name: "الأول أ",
      roomNumber: "101",
      gender: "male",
    }),
    { id: "c1", name: "1447 - الأول أ - 101 - بنين" }
  );

  assert.deepEqual(
    mapOffering({ _id: "o1", subjectId: { _id: "s1", subjectName: "رياضيات" } }),
    { id: "o1", subjectId: "s1", name: "رياضيات" }
  );

  assert.equal(mapTeacher({ _id: "t1", fullName: "أ. سالم" }).name, "أ. سالم");
  assert.equal(uniqueById([{ _id: "a" }, { _id: "a" }, { _id: "b" }]).length, 2);
});

test("pickDefaultTerm prefers explicit id, then active, then upcoming, then first", () => {
  const terms = [
    { id: "t1", status: "ended" },
    { id: "t2", status: "upcoming" },
    { id: "t3", status: "active" },
  ];
  assert.equal(pickDefaultTerm(terms, "t1")?.id, "t1");
  assert.equal(pickDefaultTerm(terms, "")?.id, "t3");
  assert.equal(pickDefaultTerm(terms.slice(0, 2), "")?.id, "t2");
  assert.equal(pickDefaultTerm([], ""), null);
});

test("extractInitialLectureFields and buildLectureSubmitPayload preserve explicit null teacherId", () => {
  const initial = extractInitialLectureFields({
    classId: { _id: "c1" },
    subjectOfferingId: { _id: "o1", termId: { _id: "t1" } },
    teacherId: { _id: "teach1" },
    dayOfWeek: "Sunday",
    slot: 3,
  });

  assert.equal(initial.classId, "c1");
  assert.equal(initial.subjectOfferingId, "o1");
  assert.equal(initial.termId, "t1");
  assert.equal(initial.dayOfWeek, "sunday");
  assert.equal(initial.slot, "3");

  const payloadWithoutTeacher = buildLectureSubmitPayload(
    { teacherId: "", dayOfWeek: "Monday", slot: "2" },
    {
      fallbackClassId: "c1",
      fallbackOfferingId: "o1",
      fallbackTermId: "t1",
      fallbackDay: "sunday",
      fallbackSlot: "1",
    }
  );
  assert.deepEqual(payloadWithoutTeacher, {
    classId: "c1",
    subjectOfferingId: "o1",
    termId: "t1",
    teacherId: null,
    dayOfWeek: "monday",
    slot: 2,
  });
  assert.equal(isLecturePayloadComplete(payloadWithoutTeacher), true);
  assert.equal(
    isLecturePayloadComplete({ ...payloadWithoutTeacher, slot: 0 }),
    false
  );
});
