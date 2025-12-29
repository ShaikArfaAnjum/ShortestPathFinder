# VignanRoute - Quick Setup Guide

## Step-by-Step Installation

### Step 1: Backend Setup

1. Open terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   
   **Windows**:
   ```bash
   venv\Scripts\activate
   ```
   
   **macOS/Linux**:
   ```bash
   source venv/bin/activate
   ```

4. Install required packages:
   ```bash
   pip install -r requirements.txt
   ```

5. Start the Flask server:
   ```bash
   python app.py
   ```

   You should see:
   ```
   🚀 VignanRoute Backend Server Starting...
   📍 Campus Graph Initialized with 18 locations
   🌐 Server running on http://localhost:5000
   ```

### Step 2: Frontend Setup

1. Open a NEW terminal window (keep backend running)

2. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```

3. Start a simple HTTP server:

   **Option A - Python 3**:
   ```bash
   python -m http.server 8000
   ```

   **Option B - VS Code Live Server**:
   - Right-click on `index.html`
   - Select "Open with Live Server"

4. Open your browser and go to:
   ```
   http://localhost:8000
   ```

### Step 3: Test the Application

1. Select "Main Gate" as starting point
2. Select "Exit Gate" as destination
3. Click "Find Shortest Path"
4. You should see:
   - The shortest distance calculated
   - Step-by-step route displayed
   - Map showing the path with colored markers

## Verification Checklist

- [ ] Backend server running on port 5000
- [ ] Frontend accessible in browser
- [ ] No console errors in browser developer tools
- [ ] Dropdowns populated with campus locations
- [ ] Path calculation working correctly
- [ ] Map displaying with markers

## Common Issues & Solutions

### Issue: "Port 5000 already in use"
**Solution**: Change the port in `backend/app.py`:
```python
app.run(debug=True, host='0.0.0.0', port=5001)
```
Then update `CONFIG.API_BASE_URL` in `frontend/script.js` to:
```javascript
API_BASE_URL: "http://localhost:5001/api"
```

### Issue: "CORS error" in browser console
**Solution**: Ensure Flask-CORS is installed:
```bash
pip install Flask-CORS
```

### Issue: Map not loading
**Solution**: Check internet connection (required for Leaflet.js and OpenStreetMap tiles)

### Issue: "Module not found" error
**Solution**: Make sure virtual environment is activated and requirements are installed:
```bash
pip install -r requirements.txt
```

## System Requirements

- **Python**: 3.8 or higher
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Internet**: Required for map tiles
- **RAM**: Minimum 2GB
- **Disk Space**: ~100MB

## Quick Test

Test the backend API directly:

```bash
# Test health endpoint
curl http://localhost:5000/health

# Test locations endpoint
curl http://localhost:5000/api/locations

# Test shortest path
curl -X POST http://localhost:5000/api/shortest-path \
  -H "Content-Type: application/json" \
  -d '{"start":"Main Gate","destination":"Exit Gate"}'
```

## Development Mode

For development with auto-reload:

**Backend**:
- Flask debug mode is already enabled in `app.py`
- Server will auto-restart on code changes

**Frontend**:
- Use VS Code Live Server for auto-refresh
- Or use browser dev tools for debugging

## Production Deployment

For production deployment, consider:

1. **Backend**:
   - Use production WSGI server (gunicorn, uWSGI)
   - Disable debug mode
   - Set up proper logging
   - Use environment variables for configuration

2. **Frontend**:
   - Serve through a proper web server (Nginx, Apache)
   - Minify CSS/JS files
   - Enable GZIP compression
   - Set up HTTPS

## Need Help?

If you encounter issues not covered here:
1. Check the main README.md for detailed documentation
2. Review the code comments for understanding
3. Verify all prerequisites are installed correctly

---

**Ready to Navigate Campus Like Never Before!** 🚀
