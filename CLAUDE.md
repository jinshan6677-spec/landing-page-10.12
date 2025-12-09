# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Architecture

This is a **landing page analytics platform** with a frontend-backend separation:

- **Frontend**: Express server serving static files with proxy to backend (port 8081)
- **Backend**: Express.js API server with SQLite database (port 3001)
- **Database**: SQLite with comprehensive visitor tracking and analytics
- **Deployment**: Nginx configuration provided for production

### Key Technology Stack

- **Backend**: Node.js, Express.js, SQLite3, JWT authentication, bcryptjs
- **Frontend**: Vanilla JavaScript, TailwindCSS, Express proxy server
- **Analytics**: Advanced device detection, geolocation, visit tracking
- **Security**: Helmet, CORS, rate limiting, input validation, Redis caching
- **Image Processing**: Sharp for optimization, multer for uploads

## Development Commands

### Backend (from `backend/` directory)
```bash
npm start          # Start production server
npm run dev        # Start with nodemon for development
npm test           # Run Jest tests
```

### Frontend (from `frontend/` directory)
```bash
npm start          # Start frontend proxy server (port 8081)
npm run dev        # Start with nodemon
npm run build-css  # Build and watch TailwindCSS
npm run build-css-prod # Build minified CSS for production
npm test           # Run Jest tests
npm run test:e2e   # Run end-to-end tests
npm run optimize-images # Optimize existing images
```

## Core Architecture Components

### Backend Structure
- **Routes** (`backend/routes/`): API endpoints with authentication and validation
- **Controllers** (`backend/controllers/`): Business logic for admin, tracking, visits, content
- **Models** (`backend/models/database.js`): SQLite database initialization and schema
- **Middleware** (`backend/middleware/`, `backend/middlewares/`): Auth, validation, rate limiting, logging
- **Utils** (`backend/utils/`): Device detection, geolocation, image processing, analytics

### Frontend Structure
- **Main Files**: `index.html` (landing page), `script.js` (main functionality)
- **Admin Panel** (`frontend/admin/`): Analytics dashboard with tracking management
- **Proxy Server** (`frontend/server.js`): Routes API calls to backend, serves static files
- **Tracking** (`frontend/enhancedScrollTracker.js`): Advanced scroll and interaction tracking

### Key Features
1. **Advanced Analytics**: Device detection with performance tiers, geolocation, visitor fingerprinting
2. **Content Management**: Dynamic content updates through admin panel
3. **Visit Tracking**: Comprehensive visitor behavior analytics with scroll tracking
4. **Image Optimization**: Automatic WebP conversion and responsive image generation
5. **Security**: Multiple layers including rate limiting, input validation, CORS protection

### Database Schema
- **admin**: User authentication
- **content**: Dynamic page content
- **visits**: Comprehensive visitor tracking with device/geo data
- **comments**: User feedback system
- **tracking_codes**: Analytics integration management

## Development Workflow

1. **Starting Development**:
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev

   # Terminal 2 - Frontend
   cd frontend && npm run dev

   # Terminal 3 - CSS Building (if modifying styles)
   cd frontend && npm run build-css
   ```

2. **Testing**: Both frontend and backend have Jest test suites with different configurations
3. **Database**: SQLite database auto-initializes on first run
4. **Environment**: Use `.env` files in backend for configuration

## Important Notes

- **Device Detection**: Recently upgraded with enhanced capabilities (see `DEVICE_DETECTOR_UPGRADE.md`)
- **Image Handling**: Uses Sharp for optimization, supports WebP conversion
- **Rate Limiting**: Multiple tiers of protection for different endpoints
- **Analytics**: Six-dimensional visitor identification system for accurate tracking
- **Deployment**: Nginx configuration assumes specific directory structure (`/var/www/landing-page/`)

## File Upload & Image Processing

Images are processed through a sophisticated pipeline:
- Upload via multer middleware
- Automatic optimization with Sharp
- WebP conversion for modern browsers
- Responsive image generation
- CDN-ready static file serving