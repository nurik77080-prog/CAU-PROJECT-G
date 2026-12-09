// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {spawn} = require('node:child_process');
const {subjects, statuses, check} = require('./public/js/ledger.js');

const projectFolder = path.resolve(__dirname, '..');
const dataFolder = path.join(projectFolder, 'data');
const programName = process.platform === 'win32' ? 'main.exe' : 'main';
const programFile = path.join(projectFolder, 'bin', programName);
const studentFile = path.join(dataFolder, 'students.txt');
const publicFolder = path.join(__dirname, 'public');
const sessions = new Map();
const loginAttempts = new Map();
let websiteAddress = '';
let waitingChanges = Promise.resolve();

function fail(status, message) {
    const error = new Error(message);
    error.status = status;
    throw error;
}

function readStudents(buffer) {
    const lines = buffer.toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
    let position = 0;
    function nextLine() {
        if (position >= lines.length) {
            throw new Error('Incomplete register');
        }
        return lines[position++];
    }
    function nextCount() {
        const text = nextLine().trim();
        if (!/^\d+$/.test(text) || Number(text) > 100000) {
            throw new Error('Invalid record count');
        }
        return Number(text);
    }
    if (nextLine() !== 'STG_CPP_1') {
        throw new Error('Unexpected file format');
    }
    const count = nextCount();
    const students = [];
    for (let i = 0; i < count; i++) {
        const student = {id: nextLine(), name: nextLine(), grades: [], attendance: []};
        const gradeCount = nextCount();
        for (let j = 0; j < gradeCount; j++) {
            const values = nextLine().trim().split(/\s+/);
            const subject = Number(values[0]);
            const score = Number(values[1]);
            if (subjects[subject] == null || !Number.isInteger(score) || score < 0 || score > 100) {
                throw new Error('Invalid grade');
            }
            student.grades.push({subject, score});
        }
        const attendanceCount = nextCount();
        for (let j = 0; j < attendanceCount; j++) {
            const values = nextLine().trim().split(/\s+/);
            const date = values[0];
            const subject = Number(values[1]);
            const status = Number(values[2]);
            if (!subjects[subject] || !statuses[status] || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                throw new Error('Invalid attendance');
            }
            student.attendance.push({date, subject, status});
        }
        students.push(student);
    }
    for (let i = position; i < lines.length; i++) {
        if (lines[i].trim()) {
            throw new Error('Trailing data');
        }
    }
    return students;
}

function readRegister() {
    try {
        const buffer = fs.readFileSync(studentFile);
        return {rows: readStudents(buffer), revision: crypto.createHash('sha256').update(buffer).digest('hex')};
    } catch {
        fail(503, 'Cannot read the STG register. Check data/students.txt.');
    }
}

function getState(session) {
    const state = readRegister();
    if (session.role === 'student') {
        state.rows = state.rows.filter(function (student) { return student.id === session.id; });
    }
    state.role = session.role;
    state.id = session.id;
    state.authenticated = true;
    return state;
}

function runProgram(role, id, password, commands = []) {
    return new Promise(function (resolve, reject) {
        const program = spawn(programFile, [], {cwd: path.dirname(projectFolder), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe']});
        const timeout = setTimeout(function () { program.kill(); }, 20000);
        const output = [];
        let outputSize = 0;
        program.on('error', function () {
            clearTimeout(timeout);
            reject(new Error('Could not start the C++ program: ' + programName));
        });
        program.stdout.on('data', function (chunk) {
            outputSize += chunk.length;
            if (outputSize > 4000000) {
                program.kill();
            } else {
                output.push(chunk);
            }
        });
        program.stderr.resume();
        program.stdin.on('error', function () {});
        program.on('close', function (code) {
            clearTimeout(timeout);
            if (code !== 0) {
                reject(new Error('The C++ program could not finish.'));
            } else {
                resolve(Buffer.concat(output).toString('utf8'));
            }
        });
        if (role === 'student') {
            program.stdin.write('2\n' + id + '\n');
        } else {
            program.stdin.write('1\n');
        }
        program.stdin.write(password);
        program.stdin.end('\n' + commands.concat([0, 0]).join('\n') + '\n');
    });
}

function removeSession(key) {
    const session = sessions.get(key);
    if (session) {
        session.password.fill(0);
    }
    sessions.delete(key);
}

function getSession(request, required = true) {
    const cookies = (request.headers.cookie || '').split(';');
    let key = '';
    for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.startsWith('stg_session=')) {
            key = cookie.slice(12);
            break;
        }
    }
    const session = sessions.get(key);
    if (session && session.expires > Date.now()) {
        session.expires = Date.now() + 30 * 60000;
        return {key, session};
    }
    if (key) {
        removeSession(key);
    }
    if (required) {
        fail(401, 'Sign in to your STG workspace.');
    }
    return {key: null, session: null};
}

setInterval(function () {
    for (const [key, session] of sessions) {
        if (session.expires < Date.now()) {
            removeSession(key);
        }
    }
}, 60000).unref();

async function readRequest(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > 65536) {
            fail(413, 'Request too large.');
        }
        chunks.push(chunk);
    }
    try {
        const data = JSON.parse(Buffer.concat(chunks));
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('Invalid request');
        }
        return data;
    } catch {
        fail(400, 'Invalid request.');
    }
}

function queueChange(action) {
    const nextChange = waitingChanges.then(action, action);
    waitingChanges = nextChange.catch(function () {});
    return nextChange;
}

function sendJson(response, status, data) {
    response.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
    response.end(JSON.stringify(data));
}

async function signIn(request, response) {
    const data = await readRequest(request);
    if (!['professor', 'student'].includes(data.role) || typeof data.password !== 'string' || !data.password || data.password.length > 128 || /[\x00-\x1f\x7f]/.test(data.password) || (data.role === 'student' && !/^\d{1,32}$/.test(data.id))) {
        fail(400, 'Enter valid STG credentials.');
    }
    await queueChange(async function () {
        const attempt = loginAttempts.get(data.role) || {fails: 0, until: 0};
        if (attempt.until > Date.now()) {
            fail(429, 'Too many attempts. Try again in one minute.');
        }
        const password = Buffer.from(data.password);
        data.password = '';
        let output;
        try {
            output = await runProgram(data.role, data.id, password);
        } catch (error) {
            password.fill(0);
            throw error;
        }
        let loggedIn = /\nPROFESSOR\r?\n/.test(output);
        if (data.role === 'student') {
            loggedIn = /\nSTUDENT: /.test(output);
        }
        if (!loggedIn) {
            password.fill(0);
            attempt.fails++;
            if (attempt.fails >= 5) {
                attempt.until = Date.now() + 60000;
                attempt.fails = 0;
            }
            loginAttempts.set(data.role, attempt);
            fail(401, 'Incorrect STG login.');
        }
        loginAttempts.delete(data.role);
        const oldSession = getSession(request, false);
        if (oldSession.key) {
            removeSession(oldSession.key);
        }
        const key = crypto.randomBytes(32).toString('hex');
        const session = {role: data.role, id: '', password, expires: Date.now() + 1800000};
        if (data.role === 'student') {
            session.id = data.id;
        }
        let state;
        try {
            state = getState(session);
        } catch (error) {
            password.fill(0);
            throw error;
        }
        sessions.set(key, session);
        response.setHeader('Set-Cookie', 'stg_session=' + key + '; HttpOnly; SameSite=Strict; Path=/');
        sendJson(response, 200, state);
    });
}

async function saveChange(request, response) {
    const {session} = getSession(request);
    if (session.role !== 'professor') {
        fail(403, 'Only a professor can edit records.');
    }
    const action = await readRequest(request);
    await queueChange(async function () {
        const register = readRegister();
        if (action.revision !== register.revision) {
            fail(409, 'The register has changed since you opened this record.');
        }
        let commands;
        try {
            commands = check(register.rows, action);
        } catch (error) {
            fail(400, error.message);
        }
        const output = await runProgram(session.role, session.id, session.password, commands);
        const savedCount = (output.match(/\bSaved\.\r?\n/g) || []).length;
        let expectedCount = 1;
        if (action.type === 'grade.removeSelected') {
            expectedCount = action.items.length;
        }
        if (savedCount !== expectedCount) {
            fail(422, 'The C++ program did not save the change. Check the record and try again.');
        }
        sendJson(response, 200, getState(session));
    });
}

async function handleApi(request, response, url) {
    if (request.method === 'POST' && (request.headers.origin !== websiteAddress || !/^application\/json\b/i.test(request.headers['content-type'] || ''))) {
        fail(403, 'Use the local STG website.');
    }
    if (url === '/api/session' && request.method === 'GET') {
        const {session} = getSession(request, false);
        if (session) {
            sendJson(response, 200, getState(session));
        } else {
            sendJson(response, 200, {authenticated: false});
        }
        return;
    }
    if (url === '/api/state' && request.method === 'GET') {
        sendJson(response, 200, getState(getSession(request).session));
        return;
    }
    if (url === '/api/login' && request.method === 'POST') {
        await signIn(request, response);
        return;
    }
    if (url === '/api/logout' && request.method === 'POST') {
        const {key} = getSession(request, false);
        if (key) {
            removeSession(key);
        }
        response.setHeader('Set-Cookie', 'stg_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        sendJson(response, 200, {ok: true});
        return;
    }
    if (url === '/api/change' && request.method === 'POST') {
        await saveChange(request, response);
        return;
    }
    fail(404, 'Unknown operation.');
}

const publicFiles = [
    'index.html', 'css/style.css', 'js/app.js', 'js/helpers.js', 'js/dropdowns.js',
    'js/ledger.js', 'js/motion.js', 'images/mark.svg', 'fonts/manrope.woff2', 'fonts/LICENSE.txt'
];

function sendFile(request, response, url) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        fail(405, 'Method not allowed.');
    }
    let file = url.slice(1);
    if (url === '/') {
        file = 'index.html';
    }
    if (!publicFiles.includes(file)) {
        fail(404, 'Page not found.');
    }
    const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain'};
    response.writeHead(200, {'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-store'});
    if (request.method === 'HEAD') {
        response.end();
    } else {
        response.end(fs.readFileSync(path.join(publicFolder, file)));
    }
}

const server = http.createServer(async function (request, response) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
    try {
        if (request.headers.host !== websiteAddress.slice(7)) {
            fail(403, 'Unrecognized local host.');
        }
        const url = new URL(request.url, websiteAddress).pathname;
        if (url.startsWith('/api/')) {
            await handleApi(request, response, url);
        } else {
            sendFile(request, response, url);
        }
    } catch (error) {
        if (!response.headersSent) {
            const status = error.status || 500;
            const message = error.status ? error.message : 'STG could not complete the request. Check the local console and C++ program.';
            sendJson(response, status, {error: message});
        } else {
            response.end();
        }
    }
});

if (!fs.existsSync(programFile)) {
    const buildCommand = process.platform === 'win32' ? 'other\\Build.bat' : 'bash other/Build.sh';
    console.error('other/bin/' + programName + ' was not found. Run ' + buildCommand + ' first.');
    process.exit(1);
}
if (!fs.existsSync(studentFile)) {
    try {
        fs.copyFileSync(path.join(dataFolder, 'students.example.txt'), studentFile, fs.constants.COPYFILE_EXCL);
    } catch (error) {
        if (error.code !== 'EEXIST') {
            console.error('Could not create the student register. Check other/data/students.example.txt.');
            process.exit(1);
        }
    }
}
server.on('error', function (error) {
    console.error('Could not open the local website: ' + error.code);
    process.exit(1);
});
server.listen(Number(process.env.STG_PORT || 0), '127.0.0.1', function () {
    websiteAddress = 'http://127.0.0.1:' + server.address().port;
    console.log('Campus Ledger: ' + websiteAddress);
    console.log('Press Ctrl+C to stop.');
    if (process.argv.includes('--open')) {
        const opener = process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? '/usr/bin/open' : null;
        if (opener) {
            const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', websiteAddress] : [websiteAddress];
            const browser = spawn(opener, args, {windowsHide: true, stdio: 'ignore'});
            browser.on('error', function () { console.error('Open this address in your browser: ' + websiteAddress); });
            browser.unref();
        }
    }
});
