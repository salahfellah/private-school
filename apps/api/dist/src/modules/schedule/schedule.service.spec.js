"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const schedule_service_1 = require("./schedule.service");
const slot = (id, day, start, end, room, teacher) => ({
    id, dayOfWeek: day, startMin: start, endMin: end, roomId: room, teacherId: teacher,
});
describe('findConflicts', () => {
    it('flags overlapping slots sharing a room', () => {
        const conflicts = (0, schedule_service_1.findConflicts)([
            slot('a', 1, 480, 570, 'A101', 't1'),
            slot('b', 1, 480, 570, 'A101', 't2'),
        ]);
        expect(conflicts.get('a')).toEqual(['b']);
        expect(conflicts.get('b')).toEqual(['a']);
    });
    it('flags overlapping slots sharing a teacher', () => {
        const conflicts = (0, schedule_service_1.findConflicts)([
            slot('a', 2, 480, 570, 'A101', 't1'),
            slot('b', 2, 540, 630, 'A102', 't1'),
        ]);
        expect(conflicts.size).toBe(2);
    });
    it('ignores overlaps on different days', () => {
        const conflicts = (0, schedule_service_1.findConflicts)([
            slot('a', 1, 480, 570, 'A101', 't1'),
            slot('b', 2, 480, 570, 'A101', 't1'),
        ]);
        expect(conflicts.size).toBe(0);
    });
    it('ignores same-day non-overlapping slots', () => {
        const conflicts = (0, schedule_service_1.findConflicts)([
            slot('a', 1, 480, 570, 'A101', 't1'),
            slot('b', 1, 570, 660, 'A101', 't1'),
        ]);
        expect(conflicts.size).toBe(0);
    });
    it('ignores overlaps with different room and teacher', () => {
        const conflicts = (0, schedule_service_1.findConflicts)([
            slot('a', 1, 480, 570, 'A101', 't1'),
            slot('b', 1, 500, 590, 'A102', 't2'),
        ]);
        expect(conflicts.size).toBe(0);
    });
});
//# sourceMappingURL=schedule.service.spec.js.map