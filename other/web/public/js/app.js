// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
if (location.search) {
    history.replaceState(null, "", location.pathname + location.hash);
}
const mainContent = findElement("#main");
const dialog = findElement("#dialog");
const modal = findElement("#modal");
const records = window.Ledger;
let students = [];
let revision = '';
let role = 'professor';
let studentId = '';
let loggedIn = false;
let loginRole = 'professor';
let page = 'overview';
let searchText = '';
let subjectFilter = '1';
let noticeTimer;
let previousPage = '';
let saving = false;
let checkingSession = true;
let loginError = '';
const selectedGrades = new Map();
let gradeSelectionMode = false;
function gradeKey(id, index) {
    return id + ':' + index;
}
function visibleGrades() {
    return gradeRows().filter(({ r, g }) => (r.name + ' ' + r.id).toLowerCase().includes(searchText.toLowerCase().trim()) && (Number(subjectFilter) === g.subject));
}
function refreshGradeSelection() {
    findElement('#bodytable').innerHTML = bodyTable();
    const all = findElement('#grade-select-all');
    if (all) {
        all.indeterminate = selectedGrades.size > 0 && !all.checked;
    }
}
function deleteSelectedGrades() {
    if (!isProfessor() || !gradeSelectionMode || page !== 'grades' || !selectedGrades.size) {
        return;
    }
    const count = selectedGrades.size;
    currentAction = {
        type: 'grade.removeSelected', items: [...selectedGrades.values()], revision
    };
    openDialog('Delete selected grades?', `<form class="form" id="editform">
        <p class="fine">Delete ${count} selected ${count === 1 ? 'grade' : 'grades'}? This cannot be undone.</p>
        <div class="error" role="alert">
        </div>
        <div class="actions">
        <button class="btn danger">Delete ${count} ${count === 1 ? 'grade' : 'grades'}</button>${createButton('close', 'Cancel')}</div>
        </form>`);
}
function resetWorkspace() {
    closeDropdown();
    clearTimeout(noticeTimer);
    findElement('#notice').textContent = '';
    findElement('#notice').className = '';
    loggedIn = false;
    students = [];
    studentId = '';
    revision = '';
    searchText = '';
    subjectFilter = '1';
    previousPage = '';
    selectedGrades.clear();
    gradeSelectionMode = false;
    if (dialog.open) {
        dialog.close();
    }
}
async function requestApi(url, data) {
    let response;
    try {
        response = await fetch('/api/' + url, {
            method: data ? 'POST' : 'GET',
            headers: { 'Content-Type': 'application/json' },
            body: data ? JSON.stringify(data) : undefined,
            cache: 'no-store',
            signal: AbortSignal.timeout(25000)
        });
    }
    catch {
        throw Error('Connection unavailable. Please try again.');
    }
    let value;
    try {
        value = await response.json();
    }
    catch {
        throw Error('Unable to load your records. Please try again.');
    }
    if (!response.ok) {
        if (response.status === 401 && loggedIn) {
            resetWorkspace();
            loginError = 'Your session has ended. Please sign in again.';
            renderPage();
        }
        throw Error(value.error || 'Request failed. Please try again.');
    }
    return value;
}
function loadState(d) {
    students = d.rows;
    revision = d.revision;
    role = d.role;
    studentId = d.id || '';
    loggedIn = true;
}
function getVisibleStudents() {
    if (role === 'professor') {
        return students;
    }
    const visibleStudents = [];
    for (let i = 0; i < students.length; i++) {
        if (students[i].id === studentId) {
            visibleStudents.push(students[i]);
        }
    }
    return visibleStudents;
}
function isProfessor() {
    return role === 'professor';
}
function studentOptions(selectedId) {
    let html = '';
    for (let i = 0; i < students.length; i++) {
        const student = students[i];
        let selected = '';
        if (student.id === selectedId) {
            selected = 'selected';
        }
        html += `<option value="${escapeHtml(student.id)}" ${selected}>${escapeHtml(student.name)} \u00B7 ${escapeHtml(student.id)}</option>`;
    }
    return html;
}
function subjectOptions(selectedSubject) {
    let html = '';
    for (let i = 1; i < records.subjects.length; i++) {
        let selected = '';
        if (i === Number(selectedSubject)) {
            selected = 'selected';
        }
        html += `<option data-course="${i}" value="${i}" ${selected}>${records.subjects[i]}</option>`;
    }
    return html;
}
function createButton(a, t, ic = '', cl = '') {
    return `<button type="button" class="btn ${cl}" data-a="${a}">${ic ? getIcon(ic) : ''}${t}</button>`;
}
function createActionButton(a, title, ic) {
    return `<button type="button" class="rowbtn" data-a="${a}" aria-label="${escapeHtml(title)}" title="${escapeHtml(title)}">${getIcon(ic)}</button>`;
}
function emptyMessage(t, p) {
    return `<div class="empty">
        <span class="empty-icon">${getIcon(page === 'attendance' ? 'calendar' : page === 'students' ? 'users' : 'book')}</span>
        <b>${escapeHtml(t)}</b>${escapeHtml(p)}</div>`;
}
function viewAllLink(p) {
    return `<a class="link" href="#${p}">View all </a>`;
}
function navigationItems() {
    return [['overview', 'Overview', 'home'], ...(isProfessor() ? [['students', 'Students', 'users']] : []), ['grades', isProfessor() ? 'Grades' : 'My grades', 'grade'], ['attendance', 'Attendance', 'calendar']];
}
function showHeader() {
    let ready = loggedIn;
    findElement("#header").innerHTML = `<div class="top">
        <a class="brand" href="#overview">
        <img src="./images/mark.svg" alt="">
        <span>
        <strong>Campus Ledger</strong>
        </span>
        </a>${ready ? `<nav class="nav" aria-label="Workspace">${navigationItems().map(([k, l, i]) => `<a href="#${k}" ${page === k ? 'aria-current="page" class="active"' : ''}>${getIcon(i)}${l}</a>`).join('')}</nav>
        <button class="profile" data-a="profile" aria-label="Workspace account">
        <span class="avatar">${isProfessor() ? 'PR' : escapeHtml(getInitials(getVisibleStudents()[0]?.name || 'Student'))}</span>
        <span>${isProfessor() ? 'Professor' : 'Student'}</span>${getIcon('chev')}</button>` : ''}</div>`;
}
function workspaceInfo() {
    return `<div class="meta">
        <span class="mode">
        <i class="dot">
        </i>${isProfessor() ? 'Faculty workspace' : 'Student workspace'}</span>
        <time>${new Date().toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    })}</time>
        </div>`;
}
function summaryCards(list) {
    const grades = list.flatMap(x => x.grades);
    const ats = list.flatMap(x => x.attendance);
    const ar = getAttendanceRate(ats);
    const k = isProfessor() ? [['users', 'Students', list.length, ''], ['chart', 'Average score', formatNumber(getAverage(grades)), 'orange'], ['calendar', 'Attendance', ar == null ? '—' : ar + '%', 'green']] : [['grade', 'Grades recorded', grades.length, ''], ['chart', 'My average', formatNumber(getAverage(grades)), 'orange'], ['calendar', 'My attendance', ar == null ? '—' : ar + '%', 'green']];
    return `<section class="metrics" aria-label="Workspace summary">${k.map(([ic, l, v, c]) => `<div class="metric">
        <span class="tile ${c}">${getIcon(ic)}</span>
        <div>
        <label>${l}</label>
        <b>${v}</b>
        </div>
        </div>`).join('')}</section>`;
}
function subjectBadge(n) {
    return `<span class="course-chip" data-course="${n}">
        <span class="course-mark" aria-hidden="true">${courseIcon(n)}</span>${records.subjects[n]}</span>`;
}
function studentCell(s) {
    return `<button class="name" data-a="detail:${s.id}">
        <span class="avatar">${escapeHtml(getInitials(s.name))}</span>
        <span>
        <span class="nm">${escapeHtml(s.name)}</span>
        <span class="id">${escapeHtml(s.id)}</span>
        </span>
        </button>`;
}
function studentTable(list, compact = false) {
    if (!list.length) {
        return emptyMessage(searchText ? 'No matching students' : 'No students yet', searchText ? 'Try another name or ID.' : 'Add a student to start the register.');
    }
    return `<div class="scroll">
        <table class="table">
        <thead>
        <tr>
        <th>Student</th>
        <th>Grades</th>
        <th>Average</th>${compact ? '' : '<th>Actions</th>'}</tr>
        </thead>
        <tbody>${list.map(r => `<tr>
        <td>${studentCell(r)}</td>
        <td>${r.grades.length}</td>
        <td class="grade">${formatNumber(getAverage(r.grades))}</td>${compact ? '' : `<td>${createActionButton('student.edit:' + r.id, 'Rename ' + r.name, 'edit')} ${createActionButton('student.remove:' + r.id, 'Delete ' + r.name, 'trash')}</td>`}</tr>`).join('')}</tbody>
        </table>
        </div>`;
}
function subjectSummary(grades) {
    return `<section class="panel">
        <div class="head">
        <div>
        <h2>Subject averages</h2>
        <p>Scores out of 100</p>
        </div>${getIcon('chart')}</div>
        <div class="subjectlist">${[1, 2, 3].map(n => {
        let g = grades.filter(x => x.subject === n);
        let a = getAverage(g);
        return `<div class="subj course-row" data-course="${n}">
        <button class="course-cover" data-a="subject:${n}" aria-label="View ${records.subjects[n]} grades">${courseIcon(n)}</button>
        <div class="course-result">
        <div class="subjtop">${subjectBadge(n)}<b>${formatNumber(a)}</b>
        </div>
        <div class="bar">
        <i style="width:${a ?? 0}%">
        </i>
        </div>
        </div>
        </div>`;
    }).join('')}${grades.some(x => x.subject === 0) ? '<p class="note">Unassigned grades count toward the overall average.</p>' : ''}</div>
        </section>`;
}
function overview() {
    const list = getVisibleStudents();
    const student = list[0];
    return `<section class="hero">
    <div class="copy">
      <h1>${isProfessor() ? 'Class overview' : 'My academic record'}</h1>
      <p>${isProfessor() ? 'Manage your class and track each subject.' : escapeHtml(student?.name || 'Student') + ' · ID ' + escapeHtml(studentId)}</p>
      <div class="actions">${isProfessor() ? createButton('grade.add', 'Record a grade', 'plus', 'primary') + createButton('student.add', 'Add student', '', 'subtle') : '<a href="#grades" class="btn primary">View my grades</a>'}</div>
    </div>
    <div class="hero-subjects" aria-label="Browse subjects">${[1, 2, 3].map(n => `<button type="button" class="hero-subject" data-a="subject:${n}">
        <span aria-hidden="true">${courseIcon(n)}</span>${records.subjects[n]}</button>`).join('')}</div>
  </section>${summaryCards(list)}<div class="grid">
        <section class="panel">
        <div class="head">
        <div>
        <h2>${isProfessor() ? 'Student register' : 'Recent grades'}</h2>
        <p>${isProfessor() ? list.length + ' registered students' : 'Latest four results'}</p>
        </div>${viewAllLink(isProfessor() ? 'students' : 'grades')}</div>${isProfessor() ? studentTable(list.slice(0, 5), true) : gradeTable(gradeRows().slice(0, 4), true)}</section>${subjectSummary(list.flatMap(r => r.grades))}</div>`;
}
function gradeRows() {
    const result = [];
    const visibleStudents = getVisibleStudents();
    for (let studentIndex = 0; studentIndex < visibleStudents.length; studentIndex++) {
        const student = visibleStudents[studentIndex];
        for (let gradeIndex = student.grades.length - 1; gradeIndex >= 0; gradeIndex--) {
            result.push({
                r: student, g: student.grades[gradeIndex], i: gradeIndex
            });
        }
    }
    return result;
}
function attendanceRows() {
    const result = [];
    const visibleStudents = getVisibleStudents();
    for (let studentIndex = 0; studentIndex < visibleStudents.length; studentIndex++) {
        const student = visibleStudents[studentIndex];
        for (let attendanceIndex = 0; attendanceIndex < student.attendance.length; attendanceIndex++) {
            result.push({
                r: student, g: student.attendance[attendanceIndex], i: attendanceIndex
            });
        }
    }
    result.sort(function (first, second) {
        return second.g.date.localeCompare(first.g.date);
    });
    return result;
}
function gradeTable(arr, mini = false) {
    const editable = isProfessor() && !mini;
    const selectable = editable && gradeSelectionMode;
    const all = selectable && arr.length > 0 && arr.every(({ r, i }) => selectedGrades.has(gradeKey(r.id, i)));
    const toolbar = editable ? `<div class="grade-selection">
    <span role="status" aria-live="polite">${gradeSelectionMode ? selectedGrades.size + ' selected' : arr.length + (arr.length === 1 ? ' grade' : ' grades')}</span>
    <div class="actions">
      <button type="button" class="btn ${gradeSelectionMode ? 'primary' : ''}" data-a="grades-select" aria-pressed="${gradeSelectionMode}" ${!arr.length && !gradeSelectionMode ? 'disabled' : ''}>${gradeSelectionMode ? 'Done' : 'Select'}</button>
      <button type="button" class="btn" data-a="grades-clear" ${selectedGrades.size ? '' : 'disabled'}>Clear selection</button>
      <button type="button" class="btn danger" data-a="grades-delete" ${selectedGrades.size ? '' : 'disabled'}>${getIcon('trash')}Delete selected</button>
    </div>
  </div>` : '';
    if (!arr.length) {
        return toolbar + emptyMessage('No grades to show', 'Try a different search or subject.');
    }
    return toolbar + `<div class="scroll">
        <table class="table grade-table">
        <thead>
        <tr>
    ${selectable ? `<th class="select-cell">
        <input type="checkbox" id="grade-select-all" aria-label="Select all visible grades" ${all ? 'checked' : ''}>
        </th>` : ''}
    ${isProfessor() ? '<th>Student</th>' : ''}<th>Subject</th>
        <th>Score</th>
        <th>Letter</th>${editable ? '<th>Actions</th>' : ''}
    </tr>
        </thead>
        <tbody>${arr.map(({ r, g, i }) => {
        const checked = selectable && selectedGrades.has(gradeKey(r.id, i));
        return `<tr class="${checked ? 'grade-selected' : ''}">
        ${selectable ? `<td class="select-cell">
        <input type="checkbox" data-grade-id="${escapeHtml(r.id)}" data-grade-index="${i}" aria-label="Select ${escapeHtml(r.name)}, ${records.subjects[g.subject]}, score ${g.score}, grade ${i + 1}" ${checked ? 'checked' : ''}>
        </td>` : ''}
        ${isProfessor() ? `<td>${studentCell(r)}</td>` : ''}<td>${subjectBadge(g.subject)}</td>
        <td class="grade">${g.score} <small class="muted">/ 100</small>
        </td>
        <td>
        <span class="tag">${getLetterGrade(g.score)}</span>
        </td>
        ${editable ? `<td>${createActionButton(`grade.edit:${r.id}:${i}`, 'Edit grade', 'edit')} ${createActionButton(`grade.remove:${r.id}:${i}`, 'Delete grade', 'trash')}</td>` : ''}
      </tr>`;
    }).join('')}</tbody>
        </table>
        </div>`;
}
function attendanceTable(arr) {
    if (!arr.length) {
        return emptyMessage('No attendance to show', 'Try a different search or subject.');
    }
    return `<div class="scroll">
        <table class="table">
        <thead>
        <tr>${isProfessor() ? '<th>Student</th>' : ''}<th>Date</th>
        <th>Subject</th>
        <th>Status</th>${isProfessor() ? '<th>Actions</th>' : ''}</tr>
        </thead>
        <tbody>${arr.map(({ r, g, i }) => `<tr>${isProfessor() ? `<td>${studentCell(r)}</td>` : ''}<td>${escapeHtml(g.date)}</td>
        <td>${subjectBadge(g.subject)}</td>
        <td>
        <span class="tag ${records.statuses[g.status].toLowerCase()}">${records.statuses[g.status]}</span>
        </td>${isProfessor() ? `<td>${createActionButton(`attendance.set:${r.id}:${i}`, 'Update attendance', 'edit')} ${createActionButton(`attendance.remove:${r.id}:${i}`, 'Delete attendance', 'trash')}</td>` : ''}</tr>`).join('')}</tbody>
        </table>
        </div>`;
}
let rollDate = getTodayDate();
let rollSubject = 1;
let rollHistory = false;
let marking = false;
function rollTable() {
    const list = students.filter(r => (r.name + ' ' + r.id).toLowerCase().includes(searchText.toLowerCase().trim()));
    const count = [0, 0, 0, 0];
    for (const r of list) {
        const curr = r.attendance.find(x => x.date === rollDate && x.subject === rollSubject);
        count[curr?.status || 0]++;
    }
    const header = `<div class="rollsummary">
        <span class="class-count">${list.length} ${list.length === 1 ? 'student' : 'students'}</span>${[1, 3, 2, 0].map(v => `<span class="roll-tally rs${v}">
        <i aria-hidden="true">
        </i>${records.statuses[v] || 'Unmarked'} <b>${count[v]}</b>
        </span>`).join('')}</div>`;
    if (!list.length) {
        return header + emptyMessage(searchText ? 'No matching students' : 'No students yet', searchText ? 'Try another name or ID.' : 'Add a student to start taking attendance.');
    }
    return header + `<div class="rolllist">${list.map(r => {
        let st = r.attendance.find(x => x.date === rollDate && x.subject === rollSubject)?.status || 0;
        return `<div class="rollrow">
        <div>${studentCell(r)}</div>
        <div class="rollbuttons" role="group" aria-label="${escapeHtml(r.name)} attendance">${[[1, '✓'], [3, '◷'], [2, '×']].map(([v, i]) => `<button class="mark m${v}" data-a="mark:${r.id}:${v}" aria-pressed="${v === st}" ${marking ? 'disabled' : ''}>
        <span aria-hidden="true">${i}</span> ${records.statuses[v]}</button>`).join('')}</div>
        </div>`;
    }).join('')}</div>`;
}
function roll() {
    return `<div class="pagehead booklet ${page}">
        <div class="headingcopy">
        <span class="page-symbol" aria-hidden="true">${getIcon(page === 'grades' ? 'grade' : page === 'students' ? 'users' : 'calendar')}</span>
        <h1>Attendance</h1>
        </div>${createButton('rollhistory', 'View history', 'calendar')}</div>
        <section class="panel rollpanel">
        <div class="filters rolltools">
        <label>Date<input type="date" id="rolldate" aria-label="Class date" value="${escapeHtml(rollDate)}" min="1900-01-01" max="9999-12-31">
        </label>
        <label>Subject<select id="rollsubject" aria-label="Class subject">${subjectOptions(rollSubject)}</select>
        </label>
        <label class="query">${getIcon('search')}<input id="query" type="search" placeholder="Search by name or ID" aria-label="Search by name or ID" value="${escapeHtml(searchText)}">
        </label>
        </div>
        <div id="bodytable" aria-busy="${marking}">${rollTable()}</div>
        </section>`;
}
async function markNow(id, status) {
    if (!isProfessor() || marking || saving || rollHistory || page !== 'attendance') {
        return;
    }
    const row = students.find(r => r.id === id);
    if (!row) {
        return;
    }
    let old = row.attendance.find(x => x.date === rollDate && x.subject === rollSubject);
    if (old?.status === status) {
        return;
    }
    marking = true;
    const elem = findElement("#bodytable");
    if (elem) {
        elem.setAttribute('aria-busy', 'true');
        elem.querySelectorAll('.mark').forEach(b => b.disabled = true);
    }
    const a = {
        type: 'attendance.set', id, subject: rollSubject, date: rollDate, status, revision
    };
    try {
        records.check(students, a);
        loadState(await requestApi('change', a));
        showNotice(`${row.name} \u00B7 ${records.statuses[status]}`);
    }
    catch (ex) {
        if (ex.message.includes('changed since')) {
            try {
                loadState(await requestApi('state'));
            }
            catch {
            }
        }
        showNotice(ex.message);
    }
    finally {
        marking = false;
        if (page === 'attendance' && isProfessor() && !rollHistory && findElement("#bodytable")) {
            findElement("#bodytable").setAttribute('aria-busy', 'false');
            findElement("#bodytable").innerHTML = rollTable();
            findElement("#bodytable").querySelector(`[data-a="mark:${id}:${status}"]`)?.focus({ preventScroll: true });
        }
    }
}
function bodyTable() {
    if (page === 'attendance' && isProfessor() && !rollHistory) {
        return rollTable();
    }
    let match = (r) => (r.name + ' ' + r.id).toLowerCase().includes(searchText.toLowerCase().trim());
    if (page === 'students') {
        return studentTable(getVisibleStudents().filter(match));
    }
    const list = (page === 'grades' ? gradeRows() : attendanceRows()).filter(({ r, g }) => match(r) && (Number(subjectFilter) === g.subject));
    return page === 'grades' ? gradeTable(list) : attendanceTable(list);
}
function registerPage() {
    if (page === 'attendance' && isProfessor() && !rollHistory) {
        return roll();
    }
    let cfg = {
        students: ['Students', 'student.add', 'Add student'], grades: [isProfessor() ? 'Gradebook' : 'My grades', 'grade.add', 'Record a grade'], attendance: [isProfessor() ? 'Attendance history' : 'My attendance', 'attendance.set', 'Mark attendance']
    }[page];
    return `<div class="pagehead booklet ${page}">
        <div class="headingcopy">
        <span class="page-symbol" aria-hidden="true">${getIcon(page === 'grades' ? 'grade' : page === 'students' ? 'users' : 'calendar')}</span>
        <h1>${cfg[0]}</h1>
        </div>${isProfessor() ? (page === 'attendance' ? createButton('rollback', 'Class register', 'users') : createButton(cfg[1], cfg[2], 'plus', 'primary')) : ''}</div>
        <section class="panel">
        <div class="filters">${isProfessor() ? `<label class="query">${getIcon('search')}<input id="query" type="search" placeholder="Search by name or ID" aria-label="Search by name or ID" value="${escapeHtml(searchText)}">
        </label>` : ''}${page !== 'students' ? `<select id="filter" aria-label="Filter by subject">
        ${subjectOptions(subjectFilter)}</select>` : ''}</div>
        <div id="bodytable">${bodyTable()}</div>
        </section>`;
}
function loginPage() {
    return `<div class="signin">
        <div class="login">
        <h2>Sign in</h2>
        <div class="tabs">${['professor', 'student'].map(r => `<button data-a="loginrole:${r}" class="${loginRole === r ? 'sel' : ''}">${getIcon(r === 'student' ? 'book' : 'users')} ${r === 'student' ? 'Student' : 'Professor'}</button>`).join('')}</div>
        <form method="post" id="loginform" class="form">${loginRole === 'student' ? '<label>Student ID<input name="id" pattern="[0-9]{1,32}" inputmode="numeric" required autocomplete="username"></label>' : ''}<label>Password<input type="password" name="password" required maxlength="128" autocomplete="current-password">
        </label>
        <div class="error" role="alert">${escapeHtml(loginError)}</div>
        <div class="actions">
        <button class="btn primary" ${checkingSession ? 'disabled' : ''}>${checkingSession ? 'Connecting…' : 'Sign in'}</button>
        </div>
        </form>
        </div>
        </div>`;
}
function renderPage() {
    closeDropdown();
    selectedGrades.clear();
    gradeSelectionMode = false;
    const ready = loggedIn;
    page = navigationItems().some(x => x[0] === getPageName()) ? getPageName() : 'overview';
    if (previousPage !== page) {
        searchText = '';
        subjectFilter = '1';
        rollHistory = false;
        previousPage = page;
    }
    showHeader();
    mainContent.innerHTML = ready ? workspaceInfo() + `<div class="enter">${page === 'overview' ? overview() : registerPage()}</div>` : loginPage();
    updateSubjectStyles();
    document.title = (ready ? (navigationItems().find(x => x[0] === page)?.[1] || 'Overview') : 'Sign in') + ' · Campus Ledger';
}
function showNotice(s) {
    clearTimeout(noticeTimer);
    findElement("#notice").textContent = s;
    findElement("#notice").className = 'on';
    noticeTimer = setTimeout(() => findElement("#notice").className = '', 2800);
}
function openDialog(title, html) {
    closeDropdown();
    modal.innerHTML = `<div class="modalhead">
        <h2 id="dialogtitle">${escapeHtml(title)}</h2>${createActionButton('close', 'Close dialog', 'close')}</div>${html}`;
    dialog.setAttribute('aria-labelledby', 'dialogtitle');
    updateSubjectStyles();
    if (!dialog.open) {
        dialog.showModal();
    }
}
function showStudentDetails(r) {
    if (!r) {
        return;
    }
    const last = r.grades.slice(-4).reverse();
    openDialog(r.name, `<p class="fine">Student ID \u00B7 ${escapeHtml(r.id)}</p>
        <div class="detailstats">
        <div>
        <small>Average</small>
        <b>${formatNumber(getAverage(r.grades))}</b>
        </div>
        <div>
        <small>Highest</small>
        <b>${r.grades.length ? Math.max(...r.grades.map(x => x.score)) : '—'}</b>
        </div>
        <div>
        <small>Attendance</small>
        <b>${getAttendanceRate(r.attendance) == null ? '—' : getAttendanceRate(r.attendance) + '%'}</b>
        </div>
        </div>
        <h3>Recent grades</h3>
        <div class="detailrows">${last.length ? last.map(g => `<div class="detailrow">${subjectBadge(g.subject)}<b>${g.score} / 100</b>
        </div>`).join('') : '<p class="fine">No grades yet.</p>'}</div>
        <div class="actions">${isProfessor() ? createButton('grade.add:' + r.id, 'Record a grade', 'plus', 'primary') : ''}${createButton('close', 'Done')}</div>`);
}
let currentAction = null;
function openEditForm(type, id, ix) {
    if (!isProfessor()) {
        return;
    }
    let r = students.find(x => x.id === id);
    let i = ix === undefined ? null : Number(ix);
    let g = type.startsWith('grade.') ? r?.grades[i] : r?.attendance[i];
    if (!type.startsWith('student.') && !students.length) {
        openDialog('Add a student first', `<p class="fine">A grade or attendance record needs a student.</p>${createButton('student.add', 'Add student', 'plus', 'primary')}`);
        return;
    }
    let removing = type.endsWith('.remove');
    let title = {
        'student.add': 'Add student', 'student.edit': 'Rename student', 'student.remove': 'Delete student?', 'grade.add': 'Record a grade', 'grade.edit': 'Edit grade', 'grade.remove': 'Delete grade?', 'attendance.set': i == null ? 'Mark attendance' : 'Update attendance', 'attendance.remove': 'Delete attendance?'
    }[type];
    let fields = '';
    currentAction = {
        type, id, index: i, revision
    };
    if (removing) {
        fields = `<p class="fine">${type === 'student.remove' ? `Delete ${escapeHtml(r.name)} and all their grades and attendance records?` : `Remove this record for ${escapeHtml(r.name)}?`} This cannot be undone.</p>`;
    }
    else if (type.startsWith('student.')) {
        fields = (type === 'student.add' ? '<label>Student ID<input name="id" inputmode="numeric" pattern="[0-9]{1,32}" maxlength="32" required></label>' : '') + `<label>Full name<input name="name" required maxlength="180" value="${escapeHtml(r?.name || '')}" autocomplete="name">
        </label>`;
    }
    else {
        const locked = i != null;
        fields = `<label>Student<select aria-label="Student" name="id" ${locked ? 'disabled' : ''}>${studentOptions(id)}</select>
        </label>
        <label>Subject<select aria-label="Subject" name="subject" ${locked && type === 'attendance.set' ? 'disabled' : ''}>${subjectOptions(g?.subject || 1)}</select>
        </label>`;
        if (type.startsWith('grade.')) {
            fields += `<label>Score (0\u2013100)<input type="number" name="score" min="0" max="100" step="1" required value="${g?.score ?? ''}">
        </label>`;
        }
        else {
            fields += `<div class="cols">
        <label>Date<input name="date" type="date" min="1900-01-01" value="${escapeHtml(g?.date || getTodayDate())}" ${locked ? 'readonly' : ''} required>
        </label>
        <label>Status<select aria-label="Status" name="status">${records.statuses.slice(1).map((s, i) => `<option value="${i + 1}" ${(g?.status || 1) === i + 1 ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </label>
        </div>`;
        }
    }
    openDialog(title, `<form class="form" id="editform">${fields}<div class="error" role="alert">
        </div>
        <div class="actions">
        <button class="btn ${removing ? 'danger' : 'primary'}">${removing ? 'Delete record' : 'Save record'}</button>${createButton('close', 'Cancel')}</div>
        </form>`);
}
function updateSubjectStyles() {
    document.querySelectorAll('select[name="subject"],#filter,#rollsubject').forEach(e => e.dataset.course = e.value);
    enhanceSelects();
}
function showAccount() {
    if (!loggedIn) {
        return;
    }
    const student = getVisibleStudents()[0];
    openDialog('Account', `<div class="account-summary">
        <span class="avatar">${isProfessor() ? 'PR' : escapeHtml(getInitials(student?.name || 'Student'))}</span>
        <div>
        <strong>${isProfessor() ? 'Professor' : escapeHtml(student?.name || 'Student')}</strong>${isProfessor() ? '' : `<p class="fine">Student ID \u00B7 ${escapeHtml(studentId)}</p>`}</div>
        </div>
        <div class="actions">${createButton('logout', 'Sign out', 'logout')}</div>`);
}
document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || saving || checkingSession) {
        return;
    }
    const [a, id, ix] = el.dataset.a.split(':');
    if (!loggedIn && a !== 'loginrole') {
        return;
    }
    if (a === 'grades-select') {
        if (!isProfessor() || page !== 'grades') {
            return;
        }
        gradeSelectionMode = !gradeSelectionMode;
        selectedGrades.clear();
        refreshGradeSelection();
        findElement('[data-a="grades-select"]')?.focus({ preventScroll: true });
        return;
    }
    if (a === 'grades-clear') {
        selectedGrades.clear();
        refreshGradeSelection();
        findElement('[data-a="grades-select"]')?.focus({ preventScroll: true });
        return;
    }
    if (a === 'grades-delete') {
        deleteSelectedGrades();
        return;
    }
    if (a === 'subject') {
        previousPage = 'grades';
        searchText = '';
        subjectFilter = String(id);
        location.hash = 'grades';
        renderPage();
        return;
    }
    if (a === 'mark') {
        await markNow(id, Number(ix));
        return;
    }
    if (a === 'rollhistory' || a === 'rollback') {
        rollHistory = a === 'rollhistory';
        searchText = '';
        subjectFilter = '1';
        renderPage();
        return;
    }
    if (a === 'close') {
        dialog.close();
    }
    else if (a === 'profile') {
        showAccount();
    }
    else if (a === 'detail') {
        showStudentDetails(getVisibleStudents().find(x => x.id === id));
    }
    else if (a === 'loginrole') {
        loginRole = id;
        loginError = '';
        renderPage();
    }
    else if (a === 'logout') {
        try {
            await requestApi('logout', {});
            resetWorkspace();
            history.replaceState(null, '', '#overview');
            renderPage();
        }
        catch (e) {
            showNotice(e.message);
        }
    }
    else if (/^(grade|student|attendance)\./.test(a)) {
        openEditForm(a, id, ix);
    }
});
document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!['editform', 'loginform'].includes(form.getAttribute("id"))) {
        return;
    }
    e.preventDefault();
    if (saving || checkingSession || (!loggedIn && form.getAttribute('id') !== 'loginform')) {
        return;
    }
    const d = Object.fromEntries(new FormData(form));
    const err = form.querySelector('.error');
    const sb = form.querySelector('button[type="submit"],button:not([type])');
    saving = true;
    if (sb) {
        sb.disabled = true;
    }
    err.textContent = '';
    loginError = '';
    try {
        if (form.getAttribute('id') === 'loginform') {
            const v = await requestApi('login', {
                role: loginRole, id: d.id || '', password: d.password
            });
            form.reset();
            resetWorkspace();
            loadState(v);
            history.replaceState(null, '', '#overview');
            renderPage();
            return;
        }
        const a = { ...currentAction, ...d };
        if (d.name) {
            a.name = d.name.trim();
        }
        for (const k of ['subject', 'score', 'status']) {
            if (k in d) {
                a[k] = Number(d[k]);
            }
        }
        if (a.type === 'attendance.set' && a.index != null) {
            a.subject = students.find(r => r.id === a.id).attendance[a.index].subject;
        }
        records.check(students, a);
        loadState(await requestApi('change', a));
        dialog.close();
        renderPage();
        showNotice(a.type === 'grade.removeSelected' ? a.items.length + ' grades deleted' : a.type.endsWith('.remove') ? 'Record deleted' : 'Record saved');
    }
    catch (ex) {
        err.textContent = ex.message;
        if (ex.message.includes('changed since')) {
            try {
                loadState(await requestApi('state'));
                dialog.close();
                renderPage();
                showNotice('Records refreshed. Open the record again.');
            }
            catch {
            }
        }
    }
    finally {
        saving = false;
        if (sb) {
            sb.disabled = false;
        }
    }
});
document.addEventListener('input', e => {
    if (e.target.id === 'query') {
        selectedGrades.clear();
        searchText = e.target.value;
        findElement("#bodytable").innerHTML = bodyTable();
    }
});
document.addEventListener('change', e => {
    updateSubjectStyles();
    if (e.target.matches('[data-grade-id],#grade-select-all')) {
        if (saving || !isProfessor() || !gradeSelectionMode || page !== 'grades') {
            return;
        }
        const focusId = e.target.id;
        const focusKey = e.target.dataset.gradeId ? gradeKey(e.target.dataset.gradeId, Number(e.target.dataset.gradeIndex)) : null;
        if (focusId === 'grade-select-all') {
            selectedGrades.clear();
            if (e.target.checked) {
                for (const { r, i } of visibleGrades()) {
                    selectedGrades.set(gradeKey(r.id, i), { id: r.id, index: i });
                }
            }
        }
        else {
            const id = e.target.dataset.gradeId;
            const index = Number(e.target.dataset.gradeIndex);
            const key = gradeKey(id, index);
            if (e.target.checked) {
                selectedGrades.set(key, { id, index });
            }
            else {
                selectedGrades.delete(key);
            }
        }
        refreshGradeSelection();
        const target = focusId ? findElement('#grade-select-all') : [...document.querySelectorAll('[data-grade-id]')].find(el => gradeKey(el.dataset.gradeId, Number(el.dataset.gradeIndex)) === focusKey);
        target?.focus({ preventScroll: true });
        return;
    }
    if (e.target.id === 'rollsubject') {
        rollSubject = Number(e.target.value);
        findElement('#bodytable').innerHTML = rollTable();
        return;
    }
    if (e.target.id === 'rolldate') {
        if (!e.target.value || !e.target.validity.valid) {
            e.target.value = rollDate;
            return;
        }
        rollDate = e.target.value;
        findElement('#bodytable').innerHTML = rollTable();
        return;
    }
    if (e.target.id === 'filter') {
        selectedGrades.clear();
        subjectFilter = e.target.value;
        findElement("#bodytable").innerHTML = bodyTable();
    }
});
window.addEventListener('hashchange', () => {
    if (dialog.open) {
        dialog.close();
    }
    renderPage();
});
dialog.addEventListener('click', e => {
    if (e.target === dialog) {
        const b = dialog.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) {
            dialog.close();
        }
    }
});
window.addEventListener('keydown', e => {
    if (e.key === '/' && !dialog.open && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName) && findElement("#query")) {
        e.preventDefault();
        findElement("#query").focus();
    }
});
async function startApp() {
    renderPage();
    try {
        const session = await requestApi('session');
        if (session.authenticated) {
            loadState(session);
        }
    }
    catch (error) {
        loginError = error.message;
    }
    finally {
        checkingSession = false;
        renderPage();
    }
}
startApp();
