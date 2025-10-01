# InsuredMine API

A comprehensive insurance policy management API built with Node.js, Express, MongoDB, and worker threads.

## Features

### Task 1: Policy Management
- **File Upload API**: Upload XLSX/CSV files using worker threads for processing
- **Search API**: Find policy information by username
- **Aggregation API**: Get aggregated policy data by user
- **MongoDB Collections**: Separate collections for Agent, User, Account, LOB, Carrier, and Policy

### Task 2: System Management
- **CPU Monitoring**: Real-time CPU utilization tracking with automatic server restart at 70% usage
- **Message Scheduling**: Schedule messages to be inserted into database at specific date/time

## API Endpoints

### File Upload
- `POST /upload/file` - Upload CSV/XLSX files for processing

### Policy Management
- `GET /policy/search?username=<firstName>` - Search policies by username
- `GET /policy/aggregate` - Get aggregated policy data by user

### Message Scheduling
- `POST /messages/schedule` - Schedule a message for future execution
  - Body: `{ "message": "text", "day": "YYYY-MM-DD", "time": "HH:mm" }`

## Data Models

### Agent
- `name` (String)

### User
- `firstName` (String)
- `dob` (Date)
- `address` (String)
- `phone` (String)
- `state` (String)
- `zip` (String)
- `email` (String)
- `gender` (String)
- `userType` (String)

### Account
- `name` (String)
- `user` (ObjectId reference to User)

### LOB (Policy Category)
- `category_name` (String)

### Carrier
- `company_name` (String)

### Policy
- `policy_number` (String)
- `policy_start_date` (Date)
- `policy_end_date` (Date)
- `policy_category_collection_id` (ObjectId reference to LOB)
- `company_collection_id` (ObjectId reference to Carrier)
- `user` (ObjectId reference to User)
- `account` (ObjectId reference to Account)
- `agent` (ObjectId reference to Agent)

### Message
- `message` (String)
- `scheduledFor` (Date)
- `status` (Enum: 'scheduled', 'executed', 'failed')
- `createdAt` (Date)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/insuredmine.git
cd insuredmine
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env file
MONGO_URI=mongodb://localhost:27017/assessment_db
PORT=4000
TIMEZONE=Asia/Kolkata
```

4. Start MongoDB (if running locally)

5. Run the application:
```bash
npm start
```

## Architecture

### Master-Worker Process
The application uses a master process that monitors CPU usage and automatically restarts the worker process when CPU exceeds 70%.

### Worker Threads
File upload processing is handled by worker threads to prevent blocking the main event loop.

### Message Scheduling
Uses `node-schedule` for in-memory job scheduling. Note: Jobs are lost on server restart.

## Dependencies

- **express**: Web framework
- **mongoose**: MongoDB ODM
- **multer**: File upload handling
- **csv-parser**: CSV file parsing
- **xlsx**: Excel file parsing
- **moment-timezone**: Date/time handling
- **node-schedule**: Job scheduling
- **pidusage**: CPU monitoring
- **worker_threads**: Background processing

## Environment Variables

- `MONGO_URI`: MongoDB connection string
- `PORT`: Server port (default: 4000)
- `TIMEZONE`: Timezone for message scheduling (default: Asia/Kolkata)

## Usage Examples

### Upload a file
```bash
curl -X POST -F "file=@data.xlsx" http://localhost:4000/upload/file
```

### Search policies by username
```bash
curl "http://localhost:4000/policy/search?username=John"
```

### Get aggregated policy data
```bash
curl "http://localhost:4000/policy/aggregate"
```

### Schedule a message
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"message": "Hello World", "day": "2024-12-25", "time": "10:30"}' \
  http://localhost:4000/messages/schedule
```

## License

MIT License
