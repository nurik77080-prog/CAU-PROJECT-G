// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
#pragma once
#include <iostream>
#if defined(_WIN32)
#include <conio.h>
#elif defined(__APPLE__)
#include <cerrno>
#include <chrono>
#include <cstdio>
#include <readpassphrase.h>
#include <sys/stat.h>
#include <unistd.h>
#endif
#include "password.h"

inline bool readFileLine(std::istream &file, std::string &line) {
    if (!std::getline(file, line)) {
        return false;
    }
    if (!line.empty() && line.back() == '\r') {
        line.pop_back();
    }
    return true;
}

inline std::string readPassword() {
    std::cout << "Password: ";
#if defined(_WIN32)
    if (GetFileType(GetStdHandle(STD_INPUT_HANDLE)) != FILE_TYPE_CHAR) {
        std::string text;
        std::getline(std::cin, text);
        return text;
    }
    std::string password;
    while (true) {
        int c = _getch();
        if (c == 13) {
            break;
        }
        if (c == 3) {
            std::cin.setstate(std::ios::eofbit);
            break;
        }
        if (c == 0 || c == 224) {
            _getch();
            continue;
        }
        if (c == 8 && !password.empty()) {
            password.pop_back();
            std::cout << "\b \b";
        } else if (c >= 32 && c < 127 && password.size() < 128) {
            password += char(c);
            std::cout << '*';
        }
    }
    std::cout << '\n';
    return password;
#elif defined(__APPLE__)
    if (!isatty(STDIN_FILENO)) {
        std::string password;
        std::getline(std::cin, password);
        return password;
    }
    std::cout.flush();
    char buffer[129] = {};
    if (!readpassphrase("", buffer, sizeof(buffer), RPP_REQUIRE_TTY)) {
        std::cin.setstate(std::ios::failbit);
        return "";
    }
    std::string password(buffer);
    std::memset(buffer, 0, sizeof(buffer));
    return password;
#endif
}

inline bool replaceDataFile(const std::string &temporaryFile, const std::string &dataFile) {
#if defined(_WIN32)
    return MoveFileExA(temporaryFile.c_str(), dataFile.c_str(), MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH) != 0;
#elif defined(__APPLE__)
    return std::rename(temporaryFile.c_str(), dataFile.c_str()) == 0;
#endif
}

inline bool fileIsMissing(const std::string &fileName) {
#if defined(_WIN32)
    return GetFileAttributesA(fileName.c_str()) == INVALID_FILE_ATTRIBUTES && GetLastError() == ERROR_FILE_NOT_FOUND;
#elif defined(__APPLE__)
    struct stat information;
    return lstat(fileName.c_str(), &information) == -1 && errno == ENOENT;
#endif
}

inline unsigned long long currentTime() {
#if defined(_WIN32)
    return GetTickCount64();
#elif defined(__APPLE__)
    return static_cast<unsigned long long>(std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::steady_clock::now().time_since_epoch()).count());
#endif
}
