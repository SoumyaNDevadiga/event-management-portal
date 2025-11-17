Full-Stack Event Management Portal

This is a complete full-stack web application for managing and registering for events. It features a modern, responsive frontend built with React and Tailwind CSS, and a secure backend API built with Node.js, Express, and a NeonDB (PostgreSQL) database.

The application provides two distinct dashboards:

User Dashboard: Allows users to browse events, register, view their registered events, and submit feedback.

Admin Dashboard: Allows administrators to create, edit, and delete events, manage participants, view analytics, and respond to support queries.

Features

User Panel

Secure Sign-up & Login: User registration and authentication using JWT (JSON Web Tokens).

Event Browsing: View all upcoming, ongoing, and past events with search and filtering.

Event Registration: A modal with event details and a "Confirm Registration" button.

My Events: A dedicated page to see all events a user is registered for.

Submit Feedback: A form to rate and leave comments on attended events.

Support Tickets: A support section to create new queries and view replies from admins.

Profile Settings: Users can update their full name, email, and password.

Admin Panel

Secure Admin Login: Separate dashboard accessible only to users with the admin role.

Dashboard Analytics: At-a-glance stats for total events, total registrations, and pending queries.

Event Management (CRUD):

Create: A full form to create new events.

Read: View all events in a card layout.

Update: Edit any event's details, including the poster image.

Delete: Remove events from the database.

Image Upload: Modern drag-and-drop or click-to-upload component for event posters (converts to base64).

Participant Management: View a table of all registered users for all events and approve them.

Support Management: View and reply to all user-submitted support queries.

Analytics Page: A detailed view of event registration counts and new user signups.

Profile Settings: Admins can update their own profile and password.

Tech Stack

Frontend:

React: For building the user interface.

Vite: As the frontend build tool.

Tailwind CSS: For all styling and layout.

Lucide React: For modern icons.

Backend:

Node.js: As the JavaScript runtime.

Express: As the API framework.

NeonDB (PostgreSQL): For the serverless database.

node-postgres (pg): To connect the Node.js app to the database.

bcrypt: For hashing user passwords.

JWT (jsonwebtoken): For secure user authentication.

CORS: To allow communication between the frontend and backend.

Database:

PostgreSQL (managed by NeonDB).

Getting Started: Run From Scratch

Follow these steps exactly to set up and run the entire project on your local machine.

Prerequisites

Node.js (which includes npm)

A free NeonDB account

Step 1: Set Up the Database (NeonDB)

Go to Neon.tech, sign up, and create a new project.

In your new project's dashboard, find the SQL Editor.

Go to your project's database/schema.sql file. Copy its entire content.

Paste the SQL code into the Neon SQL Editor and click "Run". This will create all your tables (users, events, etc.).

On your Neon Dashboard, find the "Connection Details" widget.

Select "Node.js" and copy the connection string. It will look like this:
postgres://user:password@host/dbname

Keep this connection string safe for the next step.

Step 2: Set Up the Backend (Node.js)

Open your terminal and create your main project folder:

mkdir event-management-portal
cd event-management-portal


Create the backend folder and initialize it:

mkdir backend
cd backend
npm init -y


Replace the new package.json with the project's backend/package.json code.

Install all required backend packages:

npm install


Create your server, middleware, and environment files:

touch server.js
touch authMiddleware.js
touch .env


Copy the code for backend/server.js and backend/authMiddleware.js from our project into the files you just created.

Open the .env file and add your database connection string and a JWT secret:

DATABASE_URL="postgres://user:password@host/dbname"
JWT_SECRET="YOUR_OWN_VERY_SECRET_RANDOM_STRING_HERE"


(Replace the DATABASE_URL with your string from Neon. The JWT_SECRET can be any long, random string).

Step 3: Set Up the Frontend (React)

In your terminal, go back to the root project folder:

cd ..


Create the frontend project using Vite:

npm create vite@latest frontend -- --template react


Navigate into the new frontend folder:

cd frontend


Replace the package.json file created by Vite with our project's frontend/package.json code.

Create the Tailwind config files:

touch tailwind.config.js
touch postcss.config.js


Copy-paste all frontend files:

Copy our vite.config.js code into vite.config.js.

Copy our tailwind.config.js code into tailwind.config.js.

Copy our postcss.config.js code into postcss.config.js.

Copy our frontend/src/App.jsx code into src/App.jsx.

Copy our frontend/src/index.css code into src/index.css.

Install all required frontend packages:

npm install


Step 4: How to Create an Admin Account

First, run the application (see Step 5) and register a new account from the "Sign Up" page (e.g., admin@test.com).

Go back to your NeonDB project.

Click on the "Tables" tab and open the users table.

Find the user you just created.

In the role column for that user, double-click the word "user" and change it to admin. Press Enter.

That's it! Now, log in to your application with that account to access the Admin Panel.

Step 5: Run the Full-Stack Application

You must have two separate terminals open to run both the frontend and backend.

Terminal 1 (Backend):

# Navigate to your backend folder
cd /path/to/event-management-portal/backend

# Start the backend server
npm run dev


Your API will now be running at http://localhost:3001.

Terminal 2 (Frontend):

# Navigate to your frontend folder
cd /path/to/event-management-portal/frontend

# Start the frontend app
npm run dev


Your React app will now be running at http://localhost:5173 (or a similar address).

Open the frontend URL (e.g., http://localhost:5173) in your browser. The application is now fully functional.



-------GIT HUB-------------------

____Add Changes________

# 1. Add all the files you've changed (like server.js and App.jsx)
git add .

# 2. Create a new "save point" with a clear message
# You can change the message to be more specific if you want
git commit -m "FIX: Fixed slow dashboard loading and added email service"

# 3. Push your new save to GitHub
git push origin main


__________As New____________
# Get the Project from GitHub

# Go to your GitHub repository page.

# Click the green "< > Code" button.

# Copy the HTTPS URL.

# Open your terminal in the folder where you want to download your project (e.g., your Desktop or Documents folder) and run:

git clone [https://github.com/YOUR-USERNAME/YOUR-REPOSITORY-NAME.git](https://github.com/YOUR-USERNAME/YOUR-REPOSITORY-NAME.git)


# Once it's finished, navigate into the new folder:

cd event-management-portal


# Open the entire project in VS Code:

code .


___________Pull edited code______

# 1. Fetch all the new changes (but don't merge them yet)
git fetch origin

# 2. Rebase your work on top of your friend's changes
# This is a cleaner way to merge
git rebase origin/main


# 1. Go to your main project folder
cd event-management-portal

# 2. Pull your friend's changes
git pull origin main