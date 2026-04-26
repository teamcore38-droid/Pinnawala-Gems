Pinnawala Gems
===============

This project now runs without the removed `User-Management` folder.

Run the backend:

```powershell
cd backend
npm install
npm start
```

Run the frontend:

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open:

- Frontend: http://127.0.0.1:5173
- Backend API: http://127.0.0.1:8000

Marketplace database setup:

Copy `backend/.env.example` to `backend/.env` and set `MONGO_URL` to a running MongoDB instance.

AI prediction setup:

The backend server is Node.js/Express. The trained model is still a Keras `.h5` file, so `/api/predict-gem` uses a small Python 3.12 helper to run TensorFlow inference. TensorFlow wheels are not available for Python 3.14 in this environment, so install Python 3.12 and the AI requirements once:

```powershell
winget install Python.Python.3.12
py -3.12 -m pip install -r backend/requirements.txt
py -3.12 -m pip install -r backend/requirements-ai.txt
cd backend
npm start
```

Check the AI status:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/ai-status
```
