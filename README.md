# CampusHub

A full-stack university campus social platform that connects students through clubs, events, and announcements. The platform consists of three main components: a REST API backend, a web application, and a mobile application.

## Overview

CampusHub is designed to digitize and centralize campus life. Students can discover and join clubs, follow events, read announcements, chat with club members, earn badges, and get AI-powered club recommendations — all in one place. Club admins can manage their clubs through a dedicated admin panel, while platform admins have access to analytics and moderation tools.

## Architecture

The project is divided into three components:

- **Backend** — REST API server that handles all business logic and data
- **Web** — Browser-based interface for students and admins
- **Mobile** — Cross-platform mobile app for iOS and Android

## Backend

Built with **NestJS** and **TypeScript**, connected to a **PostgreSQL** database via TypeORM. Containerized with **Docker Compose**.

Key modules:
- **Auth** — JWT-based registration and login
- **Clubs** — Club creation, membership, and role management
- **Events** — Event creation and registration
- **Announcements** — Club announcements with comments
- **Club Messages** — Real-time club chat
- **Photos** — Club photo gallery
- **Badges** — Achievement badge system
- **AI Recommendations** — Google Gemini API integration for personalized club suggestions
- **Dashboard** — Analytics and statistics
- **Moderation** — Content moderation and admin tools

## Web

Built with **Next.js** and **TypeScript**, styled with **Tailwind CSS**.

Includes two separate interfaces:
- **Student Interface** — Feed, club discovery, events, announcements, chat, badges, AI recommendations, profile
- **Club Admin Panel** — Announcements, events, gallery, members, roles, moderation, settings
- **Platform Admin Panel** — User management, club management, analytics

## Mobile

Built with **React Native** and **Expo**, written in **TypeScript**.

Screens include:
- Onboarding and authentication
- Home feed and club discovery
- Club detail and chat
- Events and announcements
- Badge collection
- AI recommendations
- Profile management

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS, TypeScript, PostgreSQL, TypeORM |
| Web | Next.js, TypeScript, Tailwind CSS |
| Mobile | React Native, Expo, TypeScript |
| Auth | JWT |
| AI | Google Gemini API |
| DevOps | Docker, Docker Compose |

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL
- Docker (optional)

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

### Web
```bash
cd web
npm install
npm run dev
```

### Mobile
```bash
cd mobile
npm install
npx expo start
```
