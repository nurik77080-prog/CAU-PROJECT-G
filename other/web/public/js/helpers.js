// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
function findElement(selector) {
    return document.querySelector(selector);
}
function escapeHtml(value) {
    let text = String(value ?? '');
    text = text.replaceAll('&', '&amp;');
    text = text.replaceAll('<', '&lt;');
    text = text.replaceAll('>', '&gt;');
    text = text.replaceAll('"', '&quot;');
    text = text.replaceAll("'", '&#39;');
    return text;
}
const iconPaths = {
    home: "M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z", users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M14 4a4 4 0 1 1 0 8 M18 15a4 4 0 0 1 3 4v2 M9.8 4a4 4 0 1 0 .1 0", grade: "M5 3h14v18H5z M8 8h8 M8 12h5 M8 16h8", calendar: "M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M8 15l2 2 5-4", arrow: "M5 12h14 M14 7l5 5-5 5", plus: "M12 5v14 M5 12h14", chev: "m8 10 4 4 4-4", search: "M15.5 15.5 21 21 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0", edit: "m15 5 4 4 M4 20l5-1L21 7l-4-4L5 15z", trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7", close: "M6 6l12 12 M18 6 6 18", chart: "M3 20h18 M6 17v-5 M12 17V4 M18 17V9", book: "M12 6c-3-3-6-3-10-2v14c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v14", logout: "M10 4H4v16h6 M10 12h11 M17 8l4 4-4 4"
};
function getIcon(n) {
    return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="${iconPaths[n] || iconPaths.book}"/>
        </svg>`;
}
function formatNumber(value) {
    if (value == null) {
        return '—';
    }
    return value.toFixed(1).replace(/\.0$/, '');
}
function getAverage(grades) {
    if (grades.length === 0) {
        return null;
    }
    let total = 0;
    for (let i = 0; i < grades.length; i++) {
        total += grades[i].score;
    }
    return total / grades.length;
}
function getAttendanceRate(attendance) {
    if (attendance.length === 0) {
        return null;
    }
    let attended = 0;
    for (let i = 0; i < attendance.length; i++) {
        if (attendance[i].status !== 2) {
            attended++;
        }
    }
    return Math.round(attended * 100 / attendance.length);
}
function getPageName() {
    return location.hash.slice(1);
}
function getTodayDate() {
    return new Date().toLocaleDateString("en-CA");
}
function getInitials(name) {
    const words = name.trim().split(/\s+/);
    let initials = '';
    for (let i = 0; i < words.length && i < 2; i++) {
        initials += words[i][0].toUpperCase();
    }
    return initials;
}
function getLetterGrade(score) {
    if (score >= 90) {
        return 'A';
    }
    if (score >= 80) {
        return 'B';
    }
    if (score >= 70) {
        return 'C';
    }
    if (score >= 60) {
        return 'D';
    }
    return 'F';
}
function courseIcon(n) {
    const shapes = [
        '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
        '<path d="M16 4c-4-2-5 1-5 5v6c0 4-2 7-5 5M16 12l5 5m0-5-5 5"/><circle cx="19" cy="5" r="1" fill="currentColor" stroke="none"/>',
        '<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="m9 8-3 2.5L9 13m6-5 3 2.5-3 2.5M12 17v4m-4 0h8"/>',
        '<path d="M5 4h4v9a3 3 0 0 0 6 0V4h4v9a7 7 0 0 1-14 0zM5 8h4m6 0h4M3 2l2 1m16-1-2 1"/>'
    ];
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + shapes[n] + '</svg>';
}
