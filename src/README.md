# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Sign up for activities

## Getting Started

1. Install the dependencies from the repository root:

   ```
   pip install -r requirements.txt
   ```

2. Configure teacher credentials as an environment variable. Use a JSON object mapping usernames to passwords, and keep the values in a local secret or deployment secret store, not in source control:

   ```
   export TEACHER_CREDENTIALS='{"teacher":"replace-with-a-strong-password"}'
   ```

   For the VS Code debug configuration, copy the root `.env.example` to `.env` and replace the example password. The `.env` file is ignored by Git.

3. Run the application from the repository root:

   ```
   uvicorn src.app:app --reload
   ```

4. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                             | Description                                                           |
| ------ | -------------------------------------------------------------------- | --------------------------------------------------------------------- |
| GET    | `/activities`                                                        | Get all activities and their current participants                     |
| POST   | `/auth/login`                                                        | Verify teacher credentials using HTTP Basic authentication            |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu`    | Sign up a student; requires teacher authentication                     |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | Unregister a student; requires teacher authentication                  |

Students can view activities and participants without signing in. Teacher credentials are required for signups and unregistrations. Use HTTPS when accessing the app outside local development.

## Tests

Run the API authorization tests from the repository root:

```
python -m unittest discover -s tests
```

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
