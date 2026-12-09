// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
(function () {
    const subjects = ['Unassigned', 'Calculus', 'Computer Engineering', 'Physics'];
    const statuses = ['', 'Present', 'Absent', 'Late'];

    function fail(message) {
        throw new Error(message);
    }

    function validNumber(value, minimum, maximum) {
        return Number.isInteger(value) && value >= minimum && value <= maximum;
    }

    function findStudent(students, id) {
        for (let i = 0; i < students.length; i++) {
            if (students[i].id === id) {
                return students[i];
            }
        }
        return null;
    }

    function deleteSelected(students, action) {
        if (!Array.isArray(action.items) || action.items.length === 0 || action.items.length > 500) {
            fail('Select between 1 and 500 grades.');
        }
        const usedGrades = [];
        for (let i = 0; i < action.items.length; i++) {
            const item = action.items[i];
            if (!item || typeof item.id !== 'string' || !Number.isInteger(item.index)) {
                fail('Invalid grade selection.');
            }
            const key = item.id + ':' + item.index;
            if (usedGrades.includes(key)) {
                fail('Duplicate grade selection.');
            }
            usedGrades.push(key);
            check(students, {type: 'grade.remove', id: item.id, index: item.index});
        }
        const items = action.items.slice();
        items.sort(function (first, second) {
            if (first.id !== second.id) {
                return first.id.localeCompare(second.id);
            }
            return second.index - first.index;
        });
        const commands = [];
        for (let i = 0; i < items.length; i++) {
            commands.push(10, items[i].id, items[i].index + 1, 'yes');
        }
        return commands;
    }

    function check(students, action) {
        if (action.type === 'grade.removeSelected') {
            return deleteSelected(students, action);
        }
        if (typeof action.id !== 'string' || !/^[0-9]{1,32}$/.test(action.id)) {
            fail('Use a numeric student ID (up to 32 digits).');
        }
        const student = findStudent(students, action.id);
        if (action.type === 'student.add' || action.type === 'student.edit') {
            if (typeof action.name !== 'string' || !action.name.trim() || /[\x00-\x1f\x7f]/.test(action.name) || new TextEncoder().encode(action.name).length > 180) {
                fail('Enter a name of up to 180 bytes.');
            }
        }
        if (action.type === 'student.add') {
            if (student) {
                fail('That student ID is already in the register.');
            }
            return [1, action.id, action.name];
        }
        if (!student) {
            fail('Student not found.');
        }
        if (action.type === 'student.edit') {
            return [7, action.id, action.name];
        }
        if (action.type === 'student.remove') {
            return [8, action.id, 'yes'];
        }
        if (action.type.startsWith('grade.')) {
            if (action.type !== 'grade.add' && !validNumber(action.index, 0, student.grades.length - 1)) {
                fail('That grade is no longer available.');
            }
            if (action.type === 'grade.remove') {
                return [10, action.id, action.index + 1, 'yes'];
            }
            if (!validNumber(action.subject, 1, 3) || !validNumber(action.score, 0, 100)) {
                fail('Select a subject and a whole-number score from 0 to 100.');
            }
            if (action.type === 'grade.add') {
                return [2, action.id, action.subject, action.score];
            }
            if (action.type === 'grade.edit') {
                return [9, action.id, action.index + 1, action.subject, action.score];
            }
        }
        if (action.type === 'attendance.set') {
            const date = action.date;
            if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01' || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
                fail('Enter a valid date from 1900 onward.');
            }
            if (!validNumber(action.subject, 1, 3) || !validNumber(action.status, 1, 3)) {
                fail('Select a subject and an attendance status.');
            }
            return [12, action.id, date, action.subject, action.status];
        }
        if (action.type === 'attendance.remove' && validNumber(action.index, 0, student.attendance.length - 1)) {
            return [14, action.id, action.index + 1, 'yes'];
        }
        fail('Unknown or outdated record.');
    }

    const ledger = {subjects, statuses, check};
    if (typeof module !== 'undefined') {
        module.exports = ledger;
    } else {
        window.Ledger = ledger;
    }
})();
