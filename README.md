# AssetManageSystem

This repository contains a full-stack Asset & Employee Management application.

Quick start (local, without Docker)

1. Start MongoDB locally (or set `MONGO_URI` to your cluster).

2. Start backend:
```bash
cd backend
cp .env.example .env
# edit .env if needed, then:
npm install
node server.js
```

3. Start frontend:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Docker (dev) - one command

1. Copy env files and edit values if needed:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Start services using Docker Compose (development):
```bash
docker-compose up --build
```

Seeding sample data

To seed companies/divisions/brands (backend):
```bash
cd backend
node scripts/seedCategories.js
```

To seed sample employees & assets (backend):
```bash
cd backend
node scripts/seedSampleData.js
```

API

Backend runs on `http://localhost:5000` by default. Key endpoints:
- `GET /api/categories/companies`
- `POST /api/categories/companies`
- `GET /api/categories/divisions`
- `POST /api/categories/divisions`

For more details, see the `backend/` and `frontend/` folders.
# Smart IT Asset Management System

A full-stack application for managing IT assets with React.js frontend and Node.js backend.

## Features

- User authentication with JWT
- Asset management (CRUD operations)
- Dashboard with statistics
- QR code generation for assets
- Excel import/export
- Maintenance tracking
- Notification system
- Role-based access (Admin, IT Staff, Viewer)

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Framer Motion, Axios, React Router DOM
- **Backend:** Node.js, Express.js, MongoDB, Mongoose
- **Authentication:** JWT
- **File Upload:** Multer
- **Excel Processing:** xlsx

## Installation

### Prerequisites

- Node.js (v16 or higher)
- MongoDB
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory and add the following:
   ```
   MONGO_URI=mongodb://localhost:27017/assetmanager
   JWT_SECRET=your_jwt_secret_here
   PORT=5000
   ```

4. Start MongoDB service (if using local MongoDB)

5. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and go to `http://localhost:5173`

## Usage

1. Register an admin user or seed the database with initial data
2. Login with admin credentials
3. Add assets through the dashboard
4. View asset details and generate QR codes
5. Export/import assets via Excel
6. Track maintenance and notifications

## API Endpoints

- `POST /api/auth/login` - User login
- `GET /api/assets` - Get all assets
- `POST /api/assets` - Add new asset
- `PUT /api/assets/:id` - Update asset
- `DELETE /api/assets/:id` - Delete asset
- `GET /api/assets/stats` - Get dashboard statistics
- `GET /api/maintenance` - Get maintenance records
- `POST /api/maintenance` - Add maintenance record
- `GET /api/notifications` - Get notifications
- `POST /api/notifications` - Create notification

## Database Models

- **User:** username, email, password, role
- **Asset:** name, brand, model, serialNumber, purchaseDate, warrantyExpireDate, price, assignedUser, department, location, status, category, image, qrCode
- **Maintenance:** asset, technician, notes, cost, date
- **Notification:** message, type, asset, read, createdAt

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.