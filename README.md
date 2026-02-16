# PhishShield Extension 🛡️

A real-time phishing detection browser extension powered by machine learning. PhishShield analyzes URLs and website characteristics to protect users from phishing attacks.

## Features

✅ **Real-time URL Analysis** - Automatically scans websites as you browse  
✅ **Machine Learning Powered** - Uses XGBoost model for accurate detection  
✅ **Visual Alerts** - Displays clear warnings for phishing sites  
✅ **Scan History** - Tracks recent scans with timestamps  
✅ **Trust List** - Whitelists common legitimate domains  
✅ **Report Function** - Easy reporting to Google Safe Browsing  

## Architecture

### Frontend (Chrome Extension)
- **Popup Interface**: Displays scan results and history
- **Background Script**: Monitors navigation and triggers scans
- **Content Script**: Injects visual warnings on phishing sites

### Backend (FastAPI)
- **Feature Extraction**: Analyzes URL structure, DOM elements, and page characteristics
- **ML Model**: XGBoost classifier trained on phishing datasets
- **REST API**: `/predict_url` endpoint for real-time predictions

## Tech Stack

### Backend
- **Python 3.x**
- **FastAPI** - Modern web framework
- **XGBoost** - ML model for classification
- **scikit-learn** - Feature scaling
- **BeautifulSoup4** - HTML parsing
- **pandas** - Data handling

### Frontend
- **JavaScript** (Chrome Extension Manifest V3)
- **HTML/CSS** - Modern gradient UI
- **Chrome APIs** - tabs, storage, scripting, webNavigation

## Installation

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv
.\venv\Scripts\activate  # Windows
# source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

The backend will be running at `http://127.0.0.1:8000`

### 2. Extension Setup

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right corner)
3. Click **Load unpacked**
4. Select the `Frontend` folder
5. The PhishShield extension icon will appear in your toolbar

## Usage

1. **Start the backend server** (must be running for scans to work)
2. **Browse normally** - The extension automatically scans each page you visit
3. **View results**:
   - 🟢 **Safe** indicator (top right) for legitimate sites
   - 🔴 **Phishing warning** popup for suspicious sites
4. **Click the extension icon** to see scan history

### Manual Scan
Click the extension icon while on any page to see the current URL's status.

## Project Structure

```
PhishShield_Extension/
├── backend/
│   ├── app.py                    # FastAPI application
│   ├── url_feature_extractor.py  # Feature extraction logic
│   ├── xgb_model.json            # Trained XGBoost model
│   ├── scaler.pkl                # Feature scaler
│   └── requirements.txt          # Python dependencies
│
└── Frontend/
    ├── manifest.json             # Extension configuration
    ├── popup.html                # Extension popup UI
    ├── popup.js                  # Popup logic
    ├── background_fixed.js       # Background service worker
    ├── styles.css                # Styling
    └── icons/                    # Extension icons
```

## API Endpoints

### `GET /`
Health check endpoint
```json
{ "message": "PhishShield API is running 🚀" }
```

### `POST /predict_url`
Analyze a URL for phishing
```json
Request: { "url": "https://example.com" }
Response: {
  "prediction": 0,  // 0 = phishing, 1 = legitimate
  "result": "Phishing",
  "features": { ... }
}
```

### `POST /predict`
Predict from pre-extracted features (for testing)

## Model Features

The ML model analyzes 22 features:
- **URL Features**: Length, domain length, TLD length, HTTPS status
- **DOM Features**: Number of images, JS files, CSS files, iframes
- **Content Features**: Title, description, submit buttons, social net links
- **Security Features**: Obfuscation detection, abnormal URLs, redirects
- **Metrics**: Letter-to-digit ratio, self-references, external references

## Development

### Adding Trusted Domains
Edit `background_fixed.js` and add to the `trusted` array:
```javascript
const trusted = ['google.com', 'github.com', 'yoursite.com'];
```

### Retraining the Model
1. Prepare training data with the 22 required features
2. Train new XGBoost model
3. Replace `xgb_model.json` and `scaler.pkl` in backend folder

## Troubleshooting

**Extension stuck on "Scanning..."**
- Ensure backend server is running on `http://127.0.0.1:8000`
- Check browser console for errors (F12 → Console)
- Reload the extension from `chrome://extensions/`

**Backend errors**
- Verify all dependencies are installed: `pip install -r requirements.txt`
- Check that virtual environment is activated
- Ensure `xgb_model.json` and `scaler.pkl` exist in backend folder

**CORS errors**
- Backend is configured with `allow_origins=["*"]` - if issues persist, check browser console

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is open source and available under the MIT License.

## Acknowledgments

- XGBoost for the powerful ML framework
- Chrome Extensions API documentation
- Phishing detection research community

---

**⚠️ Disclaimer**: This tool is for educational purposes. Always exercise caution when visiting unfamiliar websites and use additional security measures.
