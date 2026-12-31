# MediHub – Healthcare & Pharmacy Management System

MediHub is a full-stack healthcare and online pharmacy
management application built using React and Django REST
Framework.

The application provides medicine inventory management,
OCR-assisted prescription review, medicine ordering,
test payment integration, delivery tracking, notifications
and business analytics.

## Features

### Customer Module

- User registration and authentication
- Browse and search medicines
- Category-based medicine filtering
- Shopping cart management
- Prescription upload
- OCR-assisted prescription text extraction
- Checkout and order placement
- Razorpay test-mode payment integration
- Cash on Delivery
- Order history
- Delivery progress tracking
- Order and prescription notifications

### Administrator Module

- Admin dashboard
- Add, edit and delete medicines
- Medicine stock management
- Low-stock monitoring
- Medicine expiry alerts
- Prescription approval and rejection
- Customer order management
- Delivery status updates
- Business analytics
- Paid order value tracking
- Order status distribution

### UI/UX

- Modern dark teal healthcare theme
- Responsive layouts
- Smooth page animations
- Interactive dashboard cards
- Animated delivery progress
- Loading indicators
- Toast notifications

## Technology Stack

### Frontend

- React.js
- Vite
- Tailwind CSS
- Framer Motion
- React Icons
- React Router
- Axios
- React Toastify

### Backend

- Python
- Django
- Django REST Framework
- SQLite
- Token Authentication

### Additional Technologies

- Tesseract.js
- PDF.js
- Razorpay (Test Mode)
- Git and GitHub

## Project Structure

```text
MediHub/
├── backend/
│   ├── medihub/
│   ├── users/
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   └── package.json
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Albinopp/MediHub.git
cd MediHub
```

### 2. Backend Setup (Windows)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Environment Configuration

Copy `.env.example` to `.env`.

```powershell
Copy-Item .env.example .env
```

Generate a Django secret key:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Configure your local `.env` file with the generated key
and your Razorpay test credentials.

```env
DJANGO_SECRET_KEY=your_generated_django_secret_key
RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
```

Never commit actual credentials to GitHub.

### 4. Start the Backend

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Backend URL:
http://127.0.0.1:8000

### 5. Frontend Setup

Open a separate terminal in the MediHub folder.

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:
http://localhost:5173

## Order Delivery Workflow

Confirmed → Processing → Packed → Shipped →
Out for Delivery → Delivered

## Prescription Workflow

1. Customer uploads a prescription.
2. OCR assists with extracting prescription text.
3. Administrator manually reviews the prescription.
4. Administrator approves or rejects the request.
5. Customer receives a notification.

OCR is an assistance feature and does not independently
validate prescriptions or provide medical advice.

## Project Status

MediHub is an educational and portfolio project intended
for demonstration and local development.

It is not intended for real pharmacy operations, real
patient data or live payment processing without further
security, compliance and operational validation.

## Future Enhancements

- PostgreSQL database integration
- Cloud deployment
- Email notifications
- Advanced reporting
- Medicine recommendation features
- Mobile application

## Developer

**Albin OP**

GitHub: https://github.com/Albinopp