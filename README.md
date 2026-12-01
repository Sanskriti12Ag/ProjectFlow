# ProjectFlow

A Trello-inspired project management application built with the MERN stack. ProjectFlow helps teams organize work using boards, lists, and cards, with role-based access control.

## Features

- User registration and login with JWT authentication
- Create, view, and delete project boards
- Create, rename, and delete lists
- Create, edit, and delete task cards
- Drag and drop cards between lists
- Persistent data storage with MongoDB
- Invite existing users to shared boards
- Role-based permissions:
  - Owner: Full control over the board and members
  - Member: Can manage board tasks
  - Viewer: Read-only access

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Axios, React Router, dnd-kit

**Backend:** Node.js, Express.js, MongoDB, Mongoose

**Authentication:** JWT and bcrypt

## Project Structure

```text
ProjectFlow/
+-- client/
¦   +-- src/
¦       +-- components/
¦       +-- context/
¦       +-- pages/
¦       +-- services/
+-- server/
¦   +-- config/
¦   +-- controllers/
¦   +-- middleware/
¦   +-- models/
¦   +-- routes/
+-- README.md
```

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/Sanskriti12Ag/ProjectFlow.git
cd ProjectFlow
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite, usually `http://localhost:5173`.

## API Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Log in |
| GET | /api/auth/me | Get current user |
| GET | /api/boards | Get user's boards |
| POST | /api/boards | Create a board |
| GET | /api/boards/:boardId | Get a board |
| PUT | /api/boards/:boardId | Update a board |
| DELETE | /api/boards/:boardId | Delete a board |

Additional routes support board members, lists, cards, and moving cards.

## Security

- Passwords are hashed using bcrypt.
- Protected API routes use JWT authentication.
- Board permissions are enforced on the backend.
- Environment variables and secrets are not committed to Git.

## Author

Sanskriti Agarwal

GitHub: [Sanskriti12Ag](https://github.com/Sanskriti12Ag)
