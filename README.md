# 🚀 Orbit | Event Intelligence

**AI-Powered Smart Festival & Event Management Platform**

Orbit is a full-stack event and festival management platform designed to simplify event planning, scheduling, venue management, participant registration, and conflict resolution. It combines modern web technologies with AI-powered features to deliver a smarter and more organized event management experience.

---

## 🌟 Features

### 🎯 Event Management
- Create, update, delete, and manage events.
- Upload and display event posters.
- Manage event categories, venues, brands, and resources.
- Mark events as featured.
- Track event status and registration counts.

### 👥 User & Participant Management
- User registration and authentication.
- Personalized user dashboard.
- Browse and explore upcoming events.
- Register for events and track approval status.
- Cancel event registrations.
- Manage personal event schedules.

### 🤖 AI-Powered Features
- **AI Festival Assistant:** Get intelligent answers to event-related questions.
- **AI Schedule Replanner:** Generate alternative schedules when plans change.
- **AI Conflict Resolution:** Identify scheduling conflicts and explore possible solutions.
- **AI Recommendations:** Discover events based on interests.
- **AI Feedback Insights:** Analyze participant feedback.
- **Multilingual Translation:** Translate event-related content.

### 📊 Admin Dashboard
- Manage events, users, staff, venues, and resources.
- Monitor registrations and event statistics.
- Manage participant approvals.
- View analytics and generate reports.
- Monitor scheduling conflicts.

### 🔔 Notifications
- Registration notifications.
- Event-related updates.
- User alerts and reminders.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| AI Integration | OpenAI / AI service integrations |
| File Upload | Multer |
| API Communication | Axios, REST API |
| Development Tools | VS Code, Git, GitHub |

---

## 🏗️ Project Architecture

```text
Orbit/
│
├── client/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       │   ├── admin/
│       │   ├── auth/
│       │   └── user/
│       └── App.jsx
│
├── server/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── utils/
│
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Alokraj76/Event-Manage.git
cd Event-Manage
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file inside the server directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

Add any additional AI provider credentials required by your configured AI services.

Start the backend:

```bash
npm run dev
```

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the client directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

### 4. Open the Application

```text
Frontend: http://localhost:5173
Backend:  http://localhost:5000
API Health: http://localhost:5000/api/health
```

---

## 🔐 Environment Variables

Never commit your `.env` files, database credentials, API keys, or JWT secrets to GitHub.

Use `.env.example` files with placeholder values for other developers.

---

## 🔮 Future Enhancements

- Persistent cloud storage for event posters.
- Advanced AI-based event recommendations.
- Real-time event updates.
- QR-based event attendance.
- Enhanced analytics and reporting.
- Improved mobile experience.

---

## 👨‍💻 Developer

**Alok Raj**

Full-Stack Developer | MCA Student

Interested in Java, JavaScript, React, Node.js, MongoDB, and AI-powered applications.

- GitHub: [@Alokraj76](https://github.com/Alokraj76)
- Project: [Orbit – Event Intelligence](https://github.com/Alokraj76/Event-Manage)

---

## ⭐ Support

If you find Orbit interesting, consider giving this repository a ⭐ on GitHub.

**Built with passion, powered by technology, and designed to make every event smarter.**

### Orbit | Event Intelligence 🚀
