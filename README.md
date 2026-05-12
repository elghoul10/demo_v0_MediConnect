# MediConnect - Clinical Management System

MediConnect is a modern full-stack web application designed for clinic management, professional profile management, and appointment scheduling. It features a secure microservices-inspired architecture with Keycloak integration.

## 🚀 Project Overview

The project is divided into two main components:
- **Backend**: Spring Boot based API with MySQL database and Keycloak security.
- **Frontend**: Angular based responsive user interface with premium design aesthetics.

---

## 🛠️ Tech Stack

### Backend
- **Framework**: Spring Boot 3.4.2
- **Language**: Java 17
- **Security**: Spring Security + OAuth2 (Resource Server) + Keycloak
- **Database**: MySQL (using Spring Data JPA)
- **Documentation**: SpringDoc OpenAPI (Swagger UI)
- **Communication**: WebSockets (STOMP), Mail Service

### Frontend
- **Framework**: Angular 17.3
- **Styling**: Vanilla CSS (Custom Design System)
- **Security**: Keycloak Angular / Keycloak JS
- **State Management**: RxJS

---

## 📂 Project Structure

```bash
demo_v0_MediConnect/
├── backend/            # Spring Boot Project
│   ├── src/
│   ├── pom.xml
│   └── ...
└── frontend/           # Angular Project
    ├── src/
    ├── package.json
    └── ...
```

---

## ⚙️ How to Run

### 1. Prerequisites
- **JDK 17** installed
- **Node.js** (v18+) and **npm** installed
- **MySQL** instance running
- **Keycloak** server configured (Realm: MediConnect, Clients: mediconnect-backend, mediconnect-frontend)

### 2. Backend Setup
```bash
cd backend
mvn clean install
mvn spring-boot:run
```
*The API will be available at `http://localhost:8080` (or configured port).*

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```
*Open `http://localhost:4200` to view the application.*

---

## 🔒 Security Configuration

Ensure your Keycloak instance has the following:
- **Backend Client ID**: `mediconnect-backend` (Confidential)
- **Frontend Client ID**: `mediconnect-frontend` (Public)
- **Roles**: `USER`, `ADMIN`, `PROFESSIONAL`

---

## 📝 Features
- [x] Secure Authentication with Keycloak
- [x] Professional Profile Management
- [x] Patient Management
- [x] Real-time Messaging via WebSockets
- [x] Advanced Search & Filtering
- [x] Modern & Responsive UI/UX

---

## 📄 License
This project is for internal use / demo purposes.
