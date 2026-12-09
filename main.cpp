// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
// ============================================================
// KUTUBXONALAR
// ============================================================
#include <iostream> // #include kutubxonani ulaydi; iostream - cin bilan o'qish, cout bilan ekranga yozish uchun.
#include <fstream> // fstream - ifstream bilan fayldan o'qish, ofstream bilan faylga yozish uchun.
#include <sstream> // sstream - stringstream yordamida matndan son o'qish uchun.
#include <vector> // vector - element qo'shish va o'chirish mumkin bo'lgan ro'yxat uchun.
#include <string> // string - ism, ID va sana kabi matnlarni saqlash va qayta ishlash uchun.
#include <iomanip> // iomanip - setprecision bilan chiqariladigan sonning aniqligini belgilash uchun.
#include "other/support.h" // Loyihaning yordamchi fayli: parol, faylni almashtirish va vaqt bilan ishlash uchun.
using namespace std;

// ============================================================
// GRADE - BITTA BAHO MA'LUMOTI
// ============================================================
struct Grade {
    int subject;
    int score;
};
// Grade - bitta bahoning fan raqami va ballini birlashtiradigan struct (tuzilma).

// ============================================================
// ATTENDANCE - DAVOMAT MA'LUMOTI
// ============================================================
struct Attendance {
    string date;
    int subject;
    int status;
};
// Attendance - bitta davomat yozuvi: sana, fan va holat (kelgan, kelmagan yoki kechikkan).

// ============================================================
// STUDENT - TALABA MA'LUMOTLARI
// ============================================================
struct Student {
    string id;
    string name;
    vector<Grade> grades;
    vector<Attendance> attendance;
};
// Student - talabaning IDsi, ism-familiyasi, baholari va davomatini birlashtiradigan struct.

// ============================================================
// FANLAR, HOLATLAR VA UMUMIY RO'YXAT
// ============================================================
string subjects[] = {"Unassigned", "Calculus", "Computer Engineering", "Physics"}; // subjects - fan raqamiga mos fan nomlarini saqlaydigan massiv.
string statuses[] = {"", "Present", "Absent", "Late"}; // statuses - davomat holatlari nomlari: kelgan, kelmagan, kechikkan.
vector<Student> students; // students - barcha talabalar ro'yxati; vector hajmi o'zgarishi mumkin.
const string dataFile = "other/data/students.txt";
const string temporaryFile = "other/data/students.tmp";

// ============================================================
// MATN VA SON KIRITISH
// ============================================================
bool parseNumber(string text, int &value) { // parseNumber - matndan butun sonni o'qish; bool - o'qish to'g'ri bo'lsa true, aks holda false.
    stringstream input(text);
    char extra;
    if (!(input >> value)) {
        return false;
    }
    if (input >> extra) {
        return false;
    }
    return true;
}

string readText(string prompt) { // readText - matn o'qish; string - o'qilgan matnni qaytaradi.
    string text;
    cout << prompt;
    getline(cin, text);
    return text;
}

int readNumber(string prompt) { // readNumber - butun son o'qish; int - butun son qaytaradi.
    int value;
    while (cin) {
        string text = readText(prompt);
        if (!cin) {
            break;
        }
        if (parseNumber(text, value)) {
            return value;
        }
        cout << "Enter a whole number.\n";
    }
    return -1;
}

// ============================================================
// ID, ISM VA SANANI TEKSHIRISH, TALABANI TOPISH
// ============================================================
bool validId(string id) { // validId - ID to'g'riligini tekshirish; bool - true (ha) yoki false (yo'q).
    if (id.empty() || id.size() > 32) {
        return false;
    }
    for (char c : id) {
        if (c < '0' || c > '9') {
            return false;
        }
    }
    return true;
}

bool validName(string name) { // validName - ism to'g'riligini tekshirish; bool - true (ha) yoki false (yo'q).
    if (name.size() > 180 || name.find_first_not_of(" \t\r\n") == string::npos) {
        return false;
    }
    for (unsigned char c : name) {
        if (c < 32 || c == 127) {
            return false;
        }
    }
    return true;
}

int findStudent(string id) { // findStudent - talabani topish; int - topilgan talaba indeksi, topilmasa -1.
    for (int i = 0; i < (int)students.size(); i++)
        if (students[i].id == id) {
            return i;
        }
    return -1;
}

int askStudent() { // askStudent - talaba ID sini so'rash; int - talaba indeksi, topilmasa -1.
    int index = findStudent(readText("Student ID: "));
    if (index == -1) {
        cout << "Student not found.\n";
    }
    return index;
}

bool validDate(string date) { // validDate - sana to'g'riligini tekshirish; bool - true (ha) yoki false (yo'q).
    if (date.size() != 10 || date[4] != '-' || date[7] != '-') {
        return false;
    }
    for (int i = 0; i < 10; i++)
        if (i != 4 && i != 7 && (date[i] < '0' || date[i] > '9')) {
            return false;
        }
    int year = stoi(date.substr(0, 4));
    int month = stoi(date.substr(5, 2));
    int day = stoi(date.substr(8, 2));
    if (year < 1900 || month < 1 || month > 12) {
        return false;
    }
    int days[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    if (year % 400 == 0 || (year % 4 == 0 && year % 100 != 0)) {
        days[1] = 29;
    }
    return day >= 1 && day <= days[month - 1];
}

// ============================================================
// MA'LUMOTLARNI FAYLGA SAQLASH VA YUKLASH
// ============================================================
bool saveData() { // saveData - ma'lumotni saqlash; bool - saqlansa true, xato bo'lsa false.
    ofstream file(temporaryFile);
    if (!file) {
        return false;
    }
    file << "STG_CPP_1\n" << students.size() << '\n';
    for (int studentIndex = 0; studentIndex < (int)students.size(); studentIndex++) {
        Student student = students[studentIndex];
        file << student.id << '\n' << student.name << '\n' << student.grades.size() << '\n';
        for (int gradeIndex = 0; gradeIndex < (int)student.grades.size(); gradeIndex++) {
            Grade grade = student.grades[gradeIndex];
            file << grade.subject << ' ' << grade.score << '\n';
        }
        file << student.attendance.size() << '\n';
        for (int attendanceIndex = 0; attendanceIndex < (int)student.attendance.size(); attendanceIndex++) {
            Attendance record = student.attendance[attendanceIndex];
            file << record.date << ' ' << record.subject << ' ' << record.status << '\n';
        }
    }
    file.close();
    if (!file) {
        return false;
    }
    return replaceDataFile(temporaryFile, dataFile);
}

bool loadData() { // loadData - ma'lumotni yuklash; bool - yuklashda xato bo'lmasa true, aks holda false.
    ifstream file(dataFile);
    if (!file) {
        return fileIsMissing(dataFile);
    }
    if (file.peek() == ifstream::traits_type::eof()) {
        return !file.bad();
    }
    string header;
    int count;
    if (!readFileLine(file, header) || header != "STG_CPP_1" || !(file >> count) || count < 0) {
        return false;
    }
    vector<Student> loaded;
    for (int i = 0; i < count; i++) {
        Student student;
        int size;
        file.ignore(10000, '\n');
        if (!readFileLine(file, student.id) || !readFileLine(file, student.name)) {
            return false;
        }
        if (!validId(student.id) || !validName(student.name)) {
            return false;
        }
        for (int previousStudentIndex = 0; previousStudentIndex < (int)loaded.size(); previousStudentIndex++) {
            Student previous = loaded[previousStudentIndex];
            if (previous.id == student.id) {
                return false;
            }
        }
        if (!(file >> size) || size < 0) {
            return false;
        }
        for (int j = 0; j < size; j++) {
            Grade grade;
            if (!(file >> grade.subject >> grade.score)) {
                return false;
            }
            if (grade.subject < 0 || grade.subject > 3 || grade.score < 0 || grade.score > 100) {
                return false;
            }
            student.grades.push_back(grade);
        }
        if (!(file >> size) || size < 0) {
            return false;
        }
        for (int j = 0; j < size; j++) {
            Attendance record;
            if (!(file >> record.date >> record.subject >> record.status)) {
                return false;
            }
            if (!validDate(record.date) || record.subject < 1 || record.subject > 3 || record.status < 1 || record.status > 3) {
                return false;
            }
            for (int previousRecordIndex = 0; previousRecordIndex < (int)student.attendance.size(); previousRecordIndex++) {
                Attendance previous = student.attendance[previousRecordIndex];
                if (previous.date == record.date && previous.subject == record.subject) {
                    return false;
                }
            }
            student.attendance.push_back(record);
        }
        loaded.push_back(student);
    }
    file >> ws;
    if (!file.eof() || file.bad()) {
        return false;
    }
    students = loaded;
    return true;
}

void finishChange(vector<Student> previous) { // finishChange - o'zgarishni saqlash yoki eski holatni tiklash; void - qiymat qaytarmaydi.
    if (saveData()) {
        cout << "Saved.\n";
    }
    else {
        students = previous;
        cout << "Cannot save. Change cancelled.\n";
    }
}

// ============================================================
// GRADES - BAHOLARNI KO'RISH
// ============================================================
char letterGrade(int score) { // letterGrade - harfli baho; char - A, B, C, D yoki F belgisini qaytaradi.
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

void showGrades(int index, int subject = -1, bool recent = false) { // showGrades - baholarni ko'rsatish; void - qiymat qaytarmaydi.
    Student student = students[index];
    cout << "\nID: " << student.id << "\nName: " << student.name << '\n';
    double sum = 0;
    int count = 0, highest = 0, lowest = 100;
    int start = 0;
    if (recent && student.grades.size() > 4) {
        start = (int)student.grades.size() - 4;
    }
    for (int position = start; position < (int)student.grades.size(); position++) {
        int i = position;
        if (recent) {
            i = (int)student.grades.size() - 1 - (position - start);
        }
        Grade grade = student.grades[i];
        if (subject != -1 && grade.subject != subject) {
            continue;
        }
        cout << i + 1 << ". " << subjects[grade.subject] << ": " << grade.score << " / 100 (" << letterGrade(grade.score) << ")\n";
        sum += grade.score;
        count++;
        if (grade.score > highest) {
            highest = grade.score;
        }
        if (grade.score < lowest) {
            lowest = grade.score;
        }
    }
    if (count == 0) {
        cout << "No grades yet.\n";
    }
    else cout << "Grades: " << count << "\nAverage: " << fixed << setprecision(2) << sum / count
              << "\nHighest: " << highest << "\nLowest: " << lowest << '\n';
}

// ============================================================
// ATTENDANCE - DAVOMATNI KO'RISH
// ============================================================
void showAttendance(int index) { // showAttendance - davomatni ko'rsatish; void - qiymat qaytarmaydi.
    int present = 0, absent = 0, late = 0;
    cout << "\nAttendance: " << students[index].name << '\n';
    for (int i = 0; i < (int)students[index].attendance.size(); i++) {
        Attendance record = students[index].attendance[i];
        cout << i + 1 << ". " << record.date << " | " << subjects[record.subject] << " | " << statuses[record.status] << '\n';
        if (record.status == 1) {
            present++;
        }
        if (record.status == 2) {
            absent++;
        }
        if (record.status == 3) {
            late++;
        }
    }
    int total = present + absent + late;
    if (total == 0) {
        cout << "No attendance yet.\n";
    }
    else cout << "Present: " << present << " | Absent: " << absent << " | Late: " << late
              << "\nAttendance (present + late): " << fixed << setprecision(1) << 100.0 * (present + late) / total << "%\n";
}

// ============================================================
// FAN TANLASH VA TALABALARNI BOSHQARISH
// ============================================================
int chooseSubject() { // chooseSubject - fan tanlash; int - tanlangan fan raqamini qaytaradi.
    return readNumber("1. Calculus\n2. Computer Engineering\n3. Physics\nSubject: ");
}

void addStudent() { // addStudent - talaba qo'shish; void - qiymat qaytarmaydi.
    Student student;
    student.id = readText("Student ID: ");
    if (!validId(student.id) || findStudent(student.id) != -1) {
        cout << "ID must contain digits and must be unique.\n";
        return;
    }
    student.name = readText("Full name: ");
    if (!validName(student.name)) {
        cout << "Invalid name.\n";
        return;
    }
    vector<Student> previous = students;
    students.push_back(student);
    finishChange(previous);
}

void changeStudent(bool remove) { // changeStudent - talabani tahrirlash yoki o'chirish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    vector<Student> previous = students;
    if (remove) {
        if (readText("Delete student and all records? (yes/no): ") != "yes") {
            return;
        }
        students.erase(students.begin() + index);
    } else {
        string name = readText("New full name: ");
        if (!validName(name)) {
            cout << "Invalid name.\n";
            return;
        }
        students[index].name = name;
    }
    finishChange(previous);
}

// ============================================================
// GRADES - BAHO QO'SHISH, O'ZGARTIRISH VA O'CHIRISH
// ============================================================
void addGrades() { // addGrades - baho qo'shish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    int subject = chooseSubject();
    if (subject < 1 || subject > 3) {
        cout << "Invalid subject.\n";
        return;
    }
    while (cin) {
        string text = readText("Grade (0-100), or done to cancel: ");
        if (!cin || text == "done") {
            break;
        }
        int score;
        if (!parseNumber(text, score) || score < 0 || score > 100) {
            cout << "Invalid grade.\n";
            continue;
        }
        vector<Student> previous = students;
        Grade grade;
        grade.subject = subject;
        grade.score = score;
        students[index].grades.push_back(grade);
        finishChange(previous);
        return;
    }
}

void changeGrade(bool remove) { // changeGrade - bahoni tahrirlash yoki o'chirish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    showGrades(index);
    int number = readNumber("Grade number: ");
    if (number < 1 || number > (int)students[index].grades.size()) {
        cout << "Invalid grade number.\n";
        return;
    }
    vector<Student> previous = students;
    if (remove) {
        if (readText("Delete grade? (yes/no): ") != "yes") {
            return;
        }
        students[index].grades.erase(students[index].grades.begin() + number - 1);
    } else {
        int subject = chooseSubject();
        int score = readNumber("New grade (0-100): ");
        if (subject < 1 || subject > 3 || score < 0 || score > 100) {
            cout << "Invalid grade or subject.\n";
            return;
        }
        students[index].grades[number - 1].subject = subject;
        students[index].grades[number - 1].score = score;
    }
    finishChange(previous);
}

// ============================================================
// ATTENDANCE - DAVOMATNI BELGILASH VA O'CHIRISH
// ============================================================
void markAttendance() { // markAttendance - davomatni belgilash yoki yangilash; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    string date = readText("Date (YYYY-MM-DD): ");
    if (!validDate(date)) {
        cout << "Invalid date.\n";
        return;
    }
    int subject = chooseSubject();
    int status = readNumber("1. Present\n2. Absent\n3. Late\nStatus: ");
    if (subject < 1 || subject > 3 || status < 1 || status > 3) {
        cout << "Invalid subject or status.\n";
        return;
    }
    int position = -1;
    for (int i = 0; i < (int)students[index].attendance.size(); i++) {
        Attendance record = students[index].attendance[i];
        if (record.date == date && record.subject == subject) {
            position = i;
        }
    }
    vector<Student> previous = students;
    if (position == -1) {
        Attendance record;
        record.date = date;
        record.subject = subject;
        record.status = status;
        students[index].attendance.push_back(record);
    }
    else students[index].attendance[position].status = status;
    finishChange(previous);
}

void deleteAttendance() { // deleteAttendance - davomat yozuvini o'chirish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    showAttendance(index);
    int number = readNumber("Attendance number: ");
    if (number < 1 || number > (int)students[index].attendance.size()) {
        cout << "Invalid number.\n";
        return;
    }
    if (readText("Delete attendance? (yes/no): ") != "yes") {
        return;
    }
    vector<Student> previous = students;
    students[index].attendance.erase(students[index].attendance.begin() + number - 1);
    finishChange(previous);
}

// ============================================================
// UMUMIY STATISTIKA
// ============================================================
void showStatistics() { // showStatistics - umumiy statistikani ko'rsatish; void - qiymat qaytarmaydi.
    int count = 0, graded = 0;
    int distribution[5] = {};
    double sum = 0;
    for (int studentIndex = 0; studentIndex < (int)students.size(); studentIndex++) {
        Student student = students[studentIndex];
        if (!student.grades.empty()) {
            graded++;
        }
        for (int gradeIndex = 0; gradeIndex < (int)student.grades.size(); gradeIndex++) {
            Grade grade = student.grades[gradeIndex];
            count++;
            sum += grade.score;
            int group = 0;
            if (grade.score >= 90) {
                group = 4;
            }
            else if (grade.score >= 80) {
                group = 3;
            }
            else if (grade.score >= 70) {
                group = 2;
            }
            else if (grade.score >= 60) {
                group = 1;
            }
            distribution[group]++;
        }
    }
    cout << "Students: " << students.size() << "\nStudents with grades: " << graded << "\nTotal grades: " << count << '\n';
    if (count > 0) {
        cout << "Overall average: " << fixed << setprecision(2) << sum / count << '\n';
    }
    string labels[] = {"0-59", "60-69", "70-79", "80-89", "90-100"};
    for (int i = 0; i < 5; i++) {
        cout << labels[i] << ": " << distribution[i] << '\n';
    }
}

// ============================================================
// TALABALAR RO'YXATI VA QIDIRUV
// ============================================================
void showStudents() { // showStudents - talabalar ro'yxatini ko'rsatish; void - qiymat qaytarmaydi.
    if (students.empty()) {
        cout << "No students.\n";
        return;
    }
    for (int i = 0; i < (int)students.size(); i++) {
        showGrades(i);
    }
}

void searchStudent() { // searchStudent - talabani qidirib, baholarini ko'rsatish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index != -1) {
        showGrades(index);
    }
}

// ============================================================
// O'RTACHA BAHONI HISOBLASH
// ============================================================
double calculateAverage(int index) { // calculateAverage - o'rtacha bahoni hisoblash; double - kasrli son turida qaytaradi.
    int count = (int)students[index].grades.size();
    if (count == 0) {
        return 0;
    }
    double total = 0;
    for (int i = 0; i < count; i++) {
        total += students[index].grades[i].score;
    }
    return total / count;
}

void showAverage() { // showAverage - o'rtacha bahoni ko'rsatish; void - qiymat qaytarmaydi.
    int index = askStudent();
    if (index == -1) {
        return;
    }
    if (students[index].grades.empty()) {
        cout << "No grades yet.\n";
        return;
    }
    cout << "Average: " << fixed << setprecision(2) << calculateAverage(index) << '\n';
}

// ============================================================
// PROFESSOR MENYUSI
// ============================================================
void professorMenu() { // professorMenu - professor menyusi; void - qiymat qaytarmaydi.
    while (cin) {
        cout << "\nPROFESSOR\n1. Add Student\n2. Add Grades\n3. All Students\n4. Search Student\n";
        cout << "5. Average Grade\n6. Save\n7. Edit Student\n8. Delete Student\n9. Edit Grade\n10. Delete Grade\n";
        cout << "11. Statistics\n12. Mark / Update Attendance\n13. View Attendance\n14. Delete Attendance\n0. Log Out\n";
        int choice = readNumber("Choice: ");
        if (!cin || choice == 0) {
            return;
        }
        if (choice == 1) {
            addStudent();
        }
        else if (choice == 2) {
            addGrades();
        }
        else if (choice == 3) {
            showStudents();
        }
        else if (choice == 4) {
            searchStudent();
        }
        else if (choice == 5) {
            showAverage();
        }
        else if (choice == 6) {
            if (saveData()) {
                cout << "Saved.\n";
            } else {
                cout << "Cannot save.\n";
            }
        }
        else if (choice == 7) {
            changeStudent(false);
        }
        else if (choice == 8) {
            changeStudent(true);
        }
        else if (choice == 9) {
            changeGrade(false);
        }
        else if (choice == 10) {
            changeGrade(true);
        }
        else if (choice == 11) {
            showStatistics();
        }
        else if (choice == 12) {
            markAttendance();
        }
        else if (choice == 13) {
            int index = askStudent();
            if (index != -1) {
                showAttendance(index);
            }
        }
        else if (choice == 14) {
            deleteAttendance();
        }
        else {
            cout << "Invalid choice.\n";
        }
    }
}

// ============================================================
// STUDENT - TALABA MENYUSI
// ============================================================
void studentMenu(int index) { // studentMenu - talaba menyusi; void - qiymat qaytarmaydi.
    while (cin) {
        cout << "\nSTUDENT: " << students[index].name << "\n1. My Results\n2. Results by Subject\n3. Recent Grades\n4. My Attendance\n0. Log Out\n";
        int choice = readNumber("Choice: ");
        if (!cin || choice == 0) {
            return;
        }
        if (choice == 1) {
            showGrades(index);
        }
        else if (choice == 2) {
            cout << "0. Unassigned\n";
            int subject = chooseSubject();
            if (subject >= 0 && subject <= 3) {
                showGrades(index, subject);
            }
            else {
                cout << "Invalid subject.\n";
            }
        }
        else if (choice == 3) {
            showGrades(index, -1, true);
        }
        else if (choice == 4) {
            showAttendance(index);
        }
        else {
            cout << "Invalid choice.\n";
        }
    }
}

// ============================================================
// MAIN - DASTURNI BOSHLASH VA LOGIN
// ============================================================
int main() { // main - dastur boshlanadigan asosiy funksiya; int - yakun kodi: 0 muvaffaqiyat, 1 xato.
    if (!loadData()) {
        cout << "Cannot read other/data/students.txt.\n";
        return 1;
    }
    int attempts[3] = {};
    unsigned long long blockedUntil[3] = {};
    while (cin) {
        cout << "\nCAU STUDENT SERVICE\n1. Professor\n2. Student\n0. Exit\n";
        int role = readNumber("Choice: ");
        if (!cin || role == 0) {
            break;
        }
        if (role != 1 && role != 2) {
            cout << "Invalid choice.\n";
            continue;
        }
        if (currentTime() < blockedUntil[role]) {
            cout << "Too many attempts. Try again in one minute.\n";
            continue;
        }
        string id;
        if (role == 2) {
            id = readText("Student ID: ");
        }
        string password = readPassword();
        if (!cin) {
            break;
        }
        bool valid = false;
        try { valid = checkPassword(role, password); }
        catch (const exception &error) {
            cout << error.what() << '\n';
            continue;
        }
        int index = findStudent(id);
        if (!valid || (role == 2 && index == -1)) {
            cout << "Incorrect login.\n";
            attempts[role]++;
            if (attempts[role] >= 5) {
                blockedUntil[role] = currentTime() + 60000;
                attempts[role] = 0;
            }
            continue;
        }
        attempts[role] = 0;
        if (role == 1) {
            professorMenu();
        }
        else studentMenu(index);
    }
    return 0;
}

