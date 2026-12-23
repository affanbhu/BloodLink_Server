# BloodLink Server

BloodLink is a blood donation platform that connects blood donors with people who need blood.

## Technologies Used
- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- CORS
- dotenv

## Features
- User authentication with Better Auth
- Donor, volunteer, and admin roles
- Create and manage donation requests
- View and accept pending donation requests
- Update donation request status
- Search donors by blood group and location
- Admin user and donation request management
- Admin dashboard statistics
- Pagination and filtering

## Installation

```bash
git clone https://github.com/affanbhu/BloodLink_Server.git
cd BloodLink_Server
npm install
```

Create a `.env` file using `.env.example` and configure the required environment variables.

## Environment Variables
- `PORT`
- `CLIENT_URL`
- `MONGODB_URI`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

Never commit your actual `.env` file or database credentials.

## Available Scripts

```bash
npm run dev
npm run build
npm start
```

## API Health Check

`GET /api/health`

## GitHub Repository

https://github.com/affanbhu/BloodLink_Server