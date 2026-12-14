# Personal Finance Tracker

## Assignment 1 — Server-Side Programming Fundamentals with Node.js

- Student: Iskander Shaimerdinov
- Group: SE-2524
- Variant: 4
- Domain: Personal Finance Tracker

## Project Description

A web-based deposit calculator that calculates savings,
monthly contributions, interest earned and final balance.
The application supports monthly capitalization and
calculations without capitalization.

## Technologies

- Node.js
- JavaScript (CommonJS)
- HTML5
- CSS3
- JSON
- Git and GitHub
- Postman

## Installation and Running

Requires Node.js 24.x LTS and npm.

    npm install
    npm test
    npm start

Open http://localhost:3000 in your browser.

For development mode:

    npm run dev

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | HTTP server port | 3000 |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | / | Deposit calculator form |
| GET | /style.css | Application stylesheet |
| POST | /calculate | Calculate deposit from HTML form |
| GET | /api/calculate | Calculate deposit and return JSON |
| GET | /api/history | Get calculation history |
| DELETE | /api/history | Clear calculation history |
| GET | /about | Student and project information |

## Input Parameters

| Parameter | Allowed values |
|-----------|----------------|
| initialAmount | 0–1000000000 KZT |
| monthlyTopUp | 0–1000000000 KZT |
| annualRate | 0–100% |
| months | 1–600, integer |
| capitalization | monthly or none |

Amount and interest rate fields allow up to two decimal places.
The history limit is an integer from 1 to 100 (default 20).

## HTTP Status Codes

- 200 — Successful request
- 204 — History successfully deleted
- 400 — Validation error
- 404 — Resource not found
- 405 — Method not allowed
- 413 — Request body exceeds 10 KB
- 500 — Internal server error

## Testing

The calculator is tested using the built-in Node.js
test runner and assert module.

    npm test

The six tests cover monthly capitalization, no
capitalization, zero interest, zero monthly contributions,
minimum period and monthly schedule generation.

## Decisions

The application uses the built-in Node.js HTTP module
instead of Express to demonstrate server-side fundamentals.
The calculator is implemented as a pure function to simplify
testing and reuse. Monthly contributions are added at the
end of each month, and capitalization mode is used as the
result category. Input limits are defined to prevent invalid
or excessively large calculations. History is stored using
asynchronous file operations and a promise queue to prevent
concurrent requests from overwriting each other.

## Screenshots

### Calculator Form

![Calculator Form](screenshots/01-form.png)

### Calculation Result

![Calculation Result](screenshots/02-result.png)

### Server-side Validation Error

![Validation Error](screenshots/03-validation-error.png)

### Postman API Request

![Postman API](screenshots/04-postman-api.png)