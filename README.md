# Campus Ledger

**Student Grade and Attendance System**

Campus Ledger is our first-semester Computer Programming project at Central Asian University. Professors manage student profiles, grades and attendance. Students sign in to view their own results. The main program is written in C++, with a local browser interface connected through Node.js.

**Team:** BYTEFORGE  
**Course:** Computer Programming / 4-CPR-10-386

## Team members

| Full name | Student ID | Responsibility |
| --- | --- | --- |
| Islamov Nurmuhammad | 260551 | C++ menus, student data, grade reports, attendance and file storage |
| Umarov MuhammadAyub | 260600 | Web interface and Node.js/C++ integration |
| Ibragimov Otabek | 260026 | Input-validation testing and demo preparation |

## Features

- Add, search, rename and delete students.
- Add, edit and delete grades, including selected groups of grades.
- Accept whole-number scores from 0 to 100.
- Show letter grades and averages.
- Work with Calculus, Computer Engineering and Physics.
- Record Present, Absent or Late by student, date and subject.
- Update existing attendance instead of creating duplicates.
- Save records and load them again after restarting.
- Give professors editing access and students access only to their own records.

Letter grades: A = 90-100, B = 80-89, C = 70-79, D = 60-69, F = 0-59. Attendance percentage counts Present and Late as attended sessions.

## Screenshots

These screenshots show fictional test students and example results.

### Professor gradebook

![Professor gradebook](docs/screenshots/professor-grades.png)

### Student overview

![Student overview](docs/screenshots/student-record.png)

## Download

Choose **Code > Download ZIP** and extract it. Open the folder containing `main.cpp` and `other/`. You can also clone the repository:

```bash
git clone https://github.com/nurik77080-prog/CAU-PROJECT-G.git
cd CAU-PROJECT-G
```

The optional `stg-final-github.zip` is a source archive. If using that archive, extract it and enter its `stg-final` folder.

## Compile and run on Windows

Install [Node.js LTS](https://nodejs.org/en/download) for the website and a MinGW-w64 C++ compiler such as [w64devkit](https://github.com/skeeto/w64devkit/releases). Add the compiler's `bin` folder to PATH and reopen PowerShell. Compiler packages and executables are not included in this source repository.

Check the tools:

```powershell
g++ --version
node --version
```

From the folder containing `main.cpp`, start the website:

```powershell
.\other\RunWebsite.bat
```

For the C++ console:

```powershell
.\other\RunConsole.bat
```

To compile only:

```powershell
.\other\Build.bat
```

The launchers compile C++17 and create `other/bin/main.exe`. The console does not need Node.js.

## Compile and run on macOS

Install Apple Command Line Tools once:

```bash
xcode-select --install
```

For the website, also install Node.js LTS for macOS and reopen Terminal. From the folder containing `main.cpp`:

```bash
bash other/RunWebsite.sh
```

Console only:

```bash
bash other/RunConsole.sh
```

Compile only:

```bash
bash other/Build.sh
```

The scripts use Apple Clang with C++17 to build a native `other/bin/main`. They do not run the Windows executable. **Native macOS execution has not yet been verified.**

## Open the website

The launcher opens the browser and prints an address beginning with `http://127.0.0.1:`. If the browser does not open, copy the address from the terminal. The port may change. Keep the terminal open; press **Ctrl+C** to stop the server.

No `npm install` is needed because the server uses Node.js built-in modules. This is a local application. GitHub Pages cannot run its Node.js and C++ backend.

## Sign in and try an example

| Role | Sign-in details |
| --- | --- |
| Professor | Select Professor; password `123456` |
| Student | Select Student; existing student ID and password `123` |

These are shared classroom passwords. A fresh register has no students.

1. Sign in as Professor.
2. Open **Students > Add student**. Enter ID `91001` and name `Aziz Karimov`.
3. Open **Grades > Record a grade**. Choose this student, Calculus and score `95`. Save.
4. Try score `101`: it must be rejected because the allowed range is 0-100.
5. Open **Attendance**, choose a date and subject, and mark the student Present.
6. Log out. Sign in as Student using `91001` and `123`.
7. Check the grade and attendance. Restart the application and check that the saved records remain.

The name and ID above are fictional example data.

## Project structure

```text
main.cpp                    C++ records, menus and calculations
other/
  support.h                 Console, file and platform helpers
  password.h                Password verification
  Build.bat / Build.sh      Build commands
  RunConsole.bat / .sh      Console launchers
  RunWebsite.bat / .sh      Website launchers
  data/students.example.txt Empty starting register
  web/server.cjs            Node.js server
  web/public/               HTML, CSS, JavaScript and assets
docs/
  BYTEFORGE_Report.pdf
  screenshots/
  testing/
```

Generated executables and local student records are excluded by `.gitignore`. Do not change records in the console and website at the same time.

## How the website connects to C++

```text
Browser -> Node.js server -> C++ program -> students.txt
```

For login and changes, Node.js starts C++ with `spawn()` and sends menu choices and values through standard input. C++ validates the input and saves changes. Node reads the saved file and returns JSON to the browser. The console calculates reports in C++; the website calculates its displayed summaries in JavaScript.

## C++ concepts

- `struct` groups Student, Grade and Attendance fields.
- `vector` stores lists that grow and shrink.
- `string` stores IDs, names and dates.
- Functions such as `findStudent()`, `validDate()` and `calculateAverage()` divide the work.
- Conditions and loops control menus, validate input and search records.
- `ifstream` and `ofstream` load and save the text file.
- `int &value` in `parseNumber()` is a reference parameter used to return the parsed number.

## Testing

The report records 18 checks run on Windows on 9 December 2026. All 18 passed. Example checks:

| Test | Input/action | Expected result |
| --- | --- | --- |
| Duplicate ID | Add `91001` twice | Reject the second insertion |
| Invalid score | `101`, `-3`, `abc`, `85.5` | Reject the input |
| Boundaries | Grades `0` and `100` | Accept both; console average `50.00` |
| Persistence | Save a grade and restart | Reload the saved grade |
| Attendance | Mark same student/date/subject twice | Update one record |
| Student access | Sign in as Student | Own records only; no editing |

Future work includes individual passwords, configurable subjects, coordinated console/website writes and native Mac testing.

## Written report

[Read the written report](docs/BYTEFORGE_Report.pdf) for algorithms, implementation, actual test results and the user guide.

## Sources and assistance

OpenAI ChatGPT/Codex assistance was used for parts of the C++ implementation and debugging, the web interface and server integration, platform compatibility helpers, code explanations and documentation. Source comments acknowledge this assistance.

- [cppreference: vector](https://en.cppreference.com/w/cpp/container/vector.html)
- [cppreference: file streams](https://en.cppreference.com/w/cpp/io/basic_fstream.html)
- [Node.js: child processes](https://nodejs.org/api/child_process.html)
- [Apple: command-line tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools)
- [OpenAI ChatGPT](https://chatgpt.com/)
