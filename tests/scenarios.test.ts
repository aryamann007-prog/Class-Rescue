import assert from 'node:assert/strict';
import {
  INITIAL_AVAILABLE_RESOURCES,
  INITIAL_FACULTY,
  INITIAL_ROOMS,
  cloneInitialTimetable,
} from '../src/shared/initialData.js';
import { parseDisruptionFallback } from '../server/fallbackParser.js';
import { generateStudentNotification, solveDisruption } from '../src/shared/scheduler.js';
import { validateSchedule } from '../src/shared/validator.js';

function runTests() {
  console.log('Running ClassRescue automated scenario tests...\n');

  // SCENARIO 1: Patil sir is on leave after 11.
  {
    const schedule = cloneInitialTimetable();
    const analysis = parseDisruptionFallback('Patil sir is on leave after 11.');
    assert.equal(analysis.resourceType, 'faculty');
    assert.equal(analysis.resourceName, 'Patil');
    assert.deepEqual(analysis.affectedPeriods, ['11–12', '12–1']);
    assert.equal(analysis.clarificationRequired, false);

    const proposal = solveDisruption(
      schedule,
      INITIAL_AVAILABLE_RESOURCES,
      INITIAL_ROOMS,
      INITIAL_FACULTY,
      [],
      analysis
    );

    assert.equal(proposal.feasible, true, 'Scenario 1 should be feasible');
    assert.equal(proposal.validation.isValid, true, 'Scenario 1 schedule must pass independent validation');
    assert.equal(proposal.affectedLectures.length, 1, 'Only SY-B DSA should be affected');
    assert.equal(proposal.affectedLectures[0].className, 'SY-B');
    assert.equal(proposal.affectedLectures[0].subject, 'DSA');

    const change = proposal.changes[0];
    assert.equal(change.proposed.time, '11–12');
    assert.equal(change.proposed.faculty, 'Deshmukh');
    assert.equal(change.proposed.room, '303');

    // SY-A DSA must remain unchanged
    const syaDsa = proposal.proposedSchedule.find((l) => l.id === 'lec-1')!;
    assert.equal(syaDsa.faculty, 'Patil');
    assert.equal(syaDsa.time, '10–11');
    assert.equal(syaDsa.room, '301');

    const notif = generateStudentNotification(change, 'hist-1');
    assert.match(notif.message, /SY-B/);
    assert.match(notif.message, /DSA/);
    assert.match(notif.message, /Deshmukh/);
    assert.match(notif.message, /303/);
    console.log('✓ SCENARIO 1 PASSED: Patil sir on leave after 11 → Deshmukh, Room 303, 11–12');
  }

  // SCENARIO 2: Lab 2 PCs are down today.
  {
    const schedule = cloneInitialTimetable();
    const analysis = parseDisruptionFallback('Lab 2 PCs are down today.');
    assert.equal(analysis.resourceType, 'lab');
    assert.equal(analysis.resourceName, 'Lab 2');
    assert.equal(analysis.clarificationRequired, false);

    const proposal = solveDisruption(
      schedule,
      INITIAL_AVAILABLE_RESOURCES,
      INITIAL_ROOMS,
      INITIAL_FACULTY,
      [],
      analysis
    );

    assert.equal(proposal.feasible, true, 'Scenario 2 should be feasible');
    assert.equal(proposal.validation.isValid, true, 'Scenario 2 validation must pass');
    assert.equal(proposal.affectedLectures.length, 1);
    assert.equal(proposal.affectedLectures[0].subject, 'DBMS Lab');

    const change = proposal.changes[0];
    assert.equal(change.proposed.time, '12–1');
    assert.equal(change.proposed.faculty, 'Kulkarni');
    assert.equal(change.proposed.room, 'Lab 1');
    console.log('✓ SCENARIO 2 PASSED: Lab 2 PCs down → SY-A DBMS Lab moved to 12–1, Kulkarni, Lab 1');
  }

  // SCENARIO 3: Multiple sequential disruptions
  {
    const initial = cloneInitialTimetable();

    // First disruption
    const a1 = parseDisruptionFallback('Patil sir is on leave after 11.');
    const p1 = solveDisruption(initial, INITIAL_AVAILABLE_RESOURCES, INITIAL_ROOMS, INITIAL_FACULTY, [], a1);
    assert.equal(p1.feasible, true);
    assert.equal(p1.validation.isValid, true);

    // Apply approved state
    const afterFirst = p1.proposedSchedule;
    const blockedAfterFirst = [...p1.blockedToAdd];

    // Second disruption on UPDATED timetable
    const a2 = parseDisruptionFallback('Lab 2 PCs are down today.');
    const p2 = solveDisruption(
      afterFirst,
      INITIAL_AVAILABLE_RESOURCES,
      INITIAL_ROOMS,
      INITIAL_FACULTY,
      blockedAfterFirst,
      a2
    );
    assert.equal(p2.feasible, true, 'Scenario 3 second disruption should be feasible');
    assert.equal(p2.validation.isValid, true, 'Scenario 3 combined schedule must be valid');

    const sybDsa = p2.proposedSchedule.find((l) => l.id === 'lec-3')!;
    const syaDbms = p2.proposedSchedule.find((l) => l.id === 'lec-2')!;
    assert.equal(sybDsa.faculty, 'Deshmukh', 'First change (Deshmukh) must be preserved');
    assert.equal(sybDsa.room, '303', 'First change (Room 303) must be preserved');
    assert.equal(syaDbms.time, '12–1', 'Second change must move DBMS Lab to 12–1');
    assert.equal(syaDbms.faculty, 'Kulkarni', 'Second change must keep Kulkarni');
    assert.equal(syaDbms.room, 'Lab 1', 'Second change must assign Lab 1');
    console.log('✓ SCENARIO 3 PASSED: Multiple sequential disruptions preserved both changes with zero clashes');
  }

  // SCENARIO 4: No available resources (Lab 1 & Lab 2 both unavailable)
  {
    const schedule = cloneInitialTimetable();
    const analysis = parseDisruptionFallback('Lab 1 and Lab 2 are both down today.');
    const proposal = solveDisruption(
      schedule,
      INITIAL_AVAILABLE_RESOURCES,
      INITIAL_ROOMS,
      INITIAL_FACULTY,
      [],
      analysis
    );

    assert.equal(proposal.feasible, false, 'Scenario 4 must report infeasible');
    assert.equal(proposal.validation.isValid, false, 'Invalid schedule must not be valid');
    assert.match(proposal.summary, /No Feasible Solution Found/i);
    assert.match(proposal.summary, /DBMS Lab/);
    console.log('✓ SCENARIO 4 PASSED: No feasible solution detected accurately without inventing resources');
  }

  // SCENARIO 5: Unclear input
  {
    const analysis = parseDisruptionFallback('Something happened with the timetable.');
    assert.equal(analysis.clarificationRequired, true);
    assert.ok(analysis.clarificationQuestion && analysis.clarificationQuestion.length > 10);
    console.log('✓ SCENARIO 5 PASSED: Unclear input triggered clarification question');
  }

  // SCENARIO 6: Different natural language
  {
    const analysis = parseDisruptionFallback("Patil won't be around post 11.");
    assert.equal(analysis.resourceType, 'faculty');
    assert.equal(analysis.resourceName, 'Patil');
    assert.deepEqual(analysis.affectedPeriods, ['11–12', '12–1']);
    assert.equal(analysis.clarificationRequired, false);
    console.log('✓ SCENARIO 6 PASSED: "Patil won\'t be around post 11." parsed equivalently');
  }

  // Extra validator check: lab assigned to classroom MUST fail
  {
    const badSchedule = cloneInitialTimetable().map((l) =>
      l.id === 'lec-2' ? { ...l, room: '303' } : l
    );
    const result = validateSchedule(badSchedule, INITIAL_AVAILABLE_RESOURCES, INITIAL_ROOMS, []);
    assert.equal(result.isValid, false);
    assert.equal(result.labViolations.length, 1);
    console.log('✓ VALIDATOR CHECK PASSED: Lab assigned to Room 303 rejected');
  }

  console.log('\nAll 7 automated checks PASSED!');
}

runTests();
