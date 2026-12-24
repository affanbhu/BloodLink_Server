# BloodLink Server – Blood Donation Platform

BloodLink Server is the backend API for BloodLink, a blood donation platform that connects blood donors with people who need blood. It supports donor management, donation requests, authentication, and role-based access control.

## Live API

**Backend URL:**  
https://blood-link-server-mu.vercel.app

**API Health Check:**  
https://blood-link-server-mu.vercel.app/api/health

**Live Frontend:**  
https://blood-link-client-qxk3.vercel.app

## GitHub Repository

https://github.com/affanbhu/BloodLink_Server

## Main Features

- User authentication with Better Auth
- Donor, volunteer, and admin roles
- Create and manage donation requests
- View and accept pending donation requests
- Update donation request status
- Search donors by blood group and location
- Admin user and donation request management
- Admin dashboard statistics
- Pagination and filtering
- MongoDB database integration
- Protected API routes

## Technologies and NPM Packages

### Dependencies

- `express` – Backend web framework
- `mongodb` – MongoDB database driver
- `better-auth` – Authentication
- `@better-auth/mongo-adapter` – Better Auth MongoDB adapter
- `cors` – Cross-origin resource sharing
- `dotenv` – Environment variable management

### Development Dependencies

- `typescript` – TypeScript support
- `tsx` – TypeScript development runner
- `@types/express` – Express type definitions
- `@types/cors` – CORS type definitions
- `@types/node` – Node.js type definitions

## Installation

Clone the repository:

```bash
git clone https://github.com/affanbhu/BloodLink_Server.git
cd BloodLink_Server
npm install
```

Create a `.env` file based on `.env.example` and configure the required environment variables.

## Environment Variables

- `PORT` – Backend server port
- `CLIENT_URL` – Frontend application URL
- `MONGODB_URI` – MongoDB connection string
- `BETTER_AUTH_SECRET` – Authentication secret
- `BETTER_AUTH_URL` – Backend application URL

Never commit your actual `.env` file or database credentials.

## Available Scripts

- `npm run dev` – Start development server
- `npm run build` – Build the TypeScript application
- `npm start` – Start production server

## API Health Check

**Method:** `GET`

**Endpoint:** `/api/health`

**Production URL:**  
https://blood-link-server-mu.vercel.app/api/health

## Project Purpose

BloodLink aims to make blood donor discovery and donation request management more accessible, organized, and efficient.