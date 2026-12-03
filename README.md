# Clinic Management System - Backend

A backend API for managing clinics, doctors, patients, appointments, prescriptions, medical records, invoices, payments, rooms, and expenses.

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs
- Express Validator
- Multer
- Cloudinary
- Nodemailer
- CORS
- dotenv

## Features

### Authentication & Users
- User registration and login
- JWT authentication
- Password hashing
- Role-based access
- User management

### Doctors
- Create and manage doctors
- Doctor specialties
- Doctor working hours
- Consultation and follow-up fees

### Patients
- Create and manage patients
- Patient personal information
- Medical history
- Allergies and chronic diseases
- Emergency contact information
- Patient records

### Appointments
- Create appointments
- Assign doctors and patients
- Assign rooms
- Appointment status management
- Appointment scheduling

### Medical Visits
- Create medical visits
- Patient symptoms
- Diagnosis
- Examination notes
- Vital signs
- Treatment plans
- Follow-up dates

### Prescriptions
- Create prescriptions
- Add multiple medicines
- Medicine dosage
- Frequency
- Duration
- Instructions

### Services
- Create clinic services
- Set service prices
- Set service duration
- Activate/deactivate services

### Medical Reports
- Create medical reports
- Diagnosis and findings
- Recommendations
- Attachments

### Invoices
- Create invoices
- Add services to invoices
- Discounts
- Taxes
- Invoice status
- Track outstanding amounts

### Payments
- Record payments
- Multiple payments for one invoice
- Payment methods
- Payment history

### Rooms
- Create and manage clinic rooms
- Room types
- Room availability
- Room status

### Expenses
- Record clinic expenses
- Expense categories
- Payment methods
- Expense tracking

## Project Structure

```text
src/
├── config/
├── controllers/
├── middleware/
├── models/
├── routes/
├── services/
├── utils/
├── validators/
├── app.js
└── server.js