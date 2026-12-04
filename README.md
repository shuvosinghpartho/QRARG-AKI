# QRARG-AKI

<p align="center">
  <strong>No-Code AI Workspace for All</strong>
</p>

<p align="center">
  A modular web-based AutoML platform for dataset preparation, preprocessing,
  machine learning, evaluation, and prediction without requiring users to write ML code.
</p>

<p align="center">

![Vue.js](https://img.shields.io/badge/Frontend-Vue.js%203-42b883?style=for-the-badge\&logo=vue.js\&logoColor=white)

![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge\&logo=node.js\&logoColor=white)

![Python](https://img.shields.io/badge/ML-Python-3776AB?style=for-the-badge\&logo=python\&logoColor=white)

![scikit-learn](https://img.shields.io/badge/ML-scikit--learn-F7931E?style=for-the-badge\&logo=scikit-learn\&logoColor=white)

![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge\&logo=mongodb\&logoColor=white)

![Docker](https://img.shields.io/badge/Deployment-Docker-2496ED?style=for-the-badge\&logo=docker\&logoColor=white)

</p>

---

## 📌 Overview

**QRARG-AKI** is a no-code Automated Machine Learning (AutoML) platform designed to make machine-learning workflows accessible to users without requiring extensive programming knowledge.

The platform provides a visual workflow for preparing datasets, applying preprocessing techniques, selecting machine-learning algorithms, training models, evaluating performance, and generating predictions.

Instead of manually writing machine-learning scripts, users can interact with the platform through a structured web interface.

### Core Workflow

```text
Upload Dataset
      ↓
Data Inspection
      ↓
Data Cleaning
      ↓
Data Filtering
      ↓
Preprocessing
      ↓
Feature / Target Selection
      ↓
Model Selection
      ↓
Model Training
      ↓
Evaluation
      ↓
Prediction
```

---

# ✨ Key Features

## 📂 Dataset Management

* CSV dataset upload
* Excel dataset support
* Dataset preview
* Project-based dataset management
* Processed dataset storage
* Dataset modification tracking
* User-specific project management

---

## 🧹 Data Cleaning

QRARG-AKI provides a visual interface for common data-cleaning operations.

Supported operations include:

* Replace values
* Remove selected characters
* Convert alphanumeric values
* Automatic data-type conversion
* Rename columns
* Drop columns
* Inspect unique values
* Handle inconsistent data

---

## 🔎 Data Filtering

Users can explore and filter datasets before model training.

The filtering workflow supports operations on:

* Numerical features
* Categorical features
* Date/time values
* Selected columns
* Dataset ranges

---

## ⚙️ Data Preprocessing

The platform provides several preprocessing operations required for machine-learning workflows.

### Supported preprocessing techniques

* Missing-value handling
* Categorical encoding
* Feature engineering
* Normalization
* Data transformation
* SMOTE-based class balancing
* Feature preparation

---

# 🤖 Machine Learning

QRARG-AKI supports both **classification** and **regression** workflows.

## Classification Models

Currently supported classification algorithms include:

* Random Forest
* Support Vector Machine
* Logistic Regression
* Decision Tree
* Gradient Boosting
* K-Nearest Neighbors
* Neural Network / MLP
* Naive Bayes

---

## Regression Models

Currently supported regression algorithms include:

* Random Forest Regressor
* Support Vector Regression
* Linear Regression
* Decision Tree Regressor
* Gradient Boosting Regressor
* K-Nearest Neighbors Regressor
* Ridge Regression
* Neural Network / MLP Regressor

---

# 📊 Model Evaluation

QRARG-AKI automatically calculates task-specific evaluation metrics.

## Classification Metrics

* Accuracy
* Precision
* Recall
* F1-score
* Confusion Matrix
* Classification Report

## Regression Metrics

* Mean Absolute Error (MAE)
* Mean Squared Error (MSE)
* Root Mean Squared Error (RMSE)
* R² Score

---

# 🧠 Model Management

The platform provides project-level model management capabilities.

Supported functionality includes:

* Training runs
* Model metadata
* Model storage
* Model deployment information
* Prediction workflows
* Encoding mappings
* Training parameters
* Processed dataset references

---

# 🏗️ System Architecture

QRARG-AKI follows a modular service-oriented architecture.

```mermaid
flowchart LR
    A["Vue.js Frontend"] -->|"REST API"| B["Node.js / Express Backend"]
    B -->|"Jobs / Processing Requests"| C["Python ML Worker"]
    B --> D[("MongoDB")]
    C --> D
    B --> E["Shared Upload Storage"]
    C --> E
```

---

# 🔄 Application Workflow

```text
                    ┌─────────────────────┐
                    │       User          │
                    │      Browser        │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │    Vue.js Frontend  │
                    │       Web UI        │
                    └──────────┬──────────┘
                               │
                         REST API
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Express Backend    │
                    │     Node.js         │
                    └──────┬────────┬─────┘
                           │        │
                           │        │ Job
                           │        ▼
                           │ ┌─────────────────┐
                           │ │  Python Worker  │
                           │ │ Flask + ML      │
                           │ └────────┬────────┘
                           │          │
                           │          ▼
                           │ ┌─────────────────┐
                           │ │ pandas / NumPy  │
                           │ │ scikit-learn    │
                           │ └─────────────────┘
                           │
                           ▼
                    ┌─────────────────────┐
                    │      MongoDB        │
                    │ Users / Projects /  │
                    │ Jobs / Metadata     │
                    └─────────────────────┘
```

---

# 🧩 Project Structure

```text
QRARG-AKI/
│
├── AKI_Backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── server.js
│   ├── package.json
│   ├── Dockerfile
│   └── nodemon.json
│
├── AKI_Python_Worker/
│   ├── processors/
│   │   ├── cleaning.py
│   │   ├── filtering.py
│   │   ├── preprocessing.py
│   │   ├── predict.py
│   │   └── training.py
│   ├── models/
│   ├── main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── AKI_new_ui/
│   ├── src/
│   │   ├── components/
│   │   ├── views/
│   │   ├── router/
│   │   ├── api.js
│   │   ├── App.vue
│   │   └── main.js
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml
├── start.sh
├── stop.sh
├── dummy_dataset.csv
├── test_dataset.csv
├── package.json
└── README.md
```

---

# 💻 Technology Stack

## Frontend

* Vue.js 3
* Vite
* Vue Router
* JavaScript
* HTML5
* CSS3
* Chart.js
* Plotly.js

## Backend

* Node.js
* Express.js
* Mongoose
* JWT
* bcryptjs
* Multer
* Axios
* CSV processing
* XLSX processing

## Machine Learning

* Python
* Flask
* pandas
* NumPy
* scikit-learn
* joblib
* openpyxl

## Database

* MongoDB

## Infrastructure

* Docker
* Docker Compose
* Nginx

---

# 📁 Frontend Modules

The frontend contains dedicated views for different stages of the machine-learning workflow.

Major modules include:

* Home
* Sign In
* Sign Up
* Dataset Upload
* Data Filtering
* Data Cleaning
* Data Processing
* Model Training
* Prediction
* User Profile
* Subscription
* Project Management

---

# 🔌 Backend API

The Express backend organizes functionality into modular API routes.

```text
/api/auth
/api/projects
/api/data
/api/jobs
/api/admin
/api/user
```

## Health Check

```http
GET /api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

---

# 🐍 Python ML Worker

The Python worker is responsible for machine-learning and dataset-processing operations.

### Main responsibilities

```text
Receive Processing Job
        ↓
Load Dataset
        ↓
Validate Dataset
        ↓
Clean Data
        ↓
Filter Data
        ↓
Preprocess Data
        ↓
Train Model
        ↓
Evaluate Model
        ↓
Save Results
        ↓
Return Job Status
```

The worker uses:

* Flask
* pandas
* NumPy
* scikit-learn
* PyMongo
* joblib
* openpyxl

---

# 🗄️ Database

MongoDB is used as the primary database.

The database stores information related to:

* Users
* Authentication
* Projects
* Datasets
* Jobs
* Training runs
* Models
* Predictions
* Processing metadata

---

# 🐳 Docker Architecture

QRARG-AKI can be executed as multiple containerized services.

```text
                 Docker Compose
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
   Frontend        Backend       Python Worker
    Vue.js         Express          Flask
        │              │              │
        └──────────────┼──────────────┘
                       │
                       ▼
                    MongoDB
```

---

# 🚀 Installation

## Prerequisites

Install the following software before running QRARG-AKI locally:

* Node.js
* npm
* Python 3
* pip
* MongoDB
* Git

For Docker deployment:

* Docker
* Docker Compose

---

# 📥 Clone Repository

```bash
git clone https://github.com/shuvosinghpartho/QRARG-AKI.git
cd QRARG-AKI
```

---

# 🐳 Run with Docker Compose

Make sure Docker Desktop is running, then run these commands from the repository root:

Build the images and start all services in the foreground:

```bash
docker compose up --build
```

To start the services in the background instead:

```bash
docker compose up -d --build
```

The application is then available at:

* Frontend: http://localhost:5173
* Admin panel: http://localhost:8081
* Backend API: http://localhost:5001

View service logs when running in detached mode:

```bash
docker compose logs -f
```

Stop and remove the containers and network:

```bash
docker compose down
```

To also remove the Docker volumes created for MongoDB and shared uploads:

```bash
docker compose down -v
```

---

# 🌐 Service Ports

| Service       |    Port |
| ------------- | ------: |
| Frontend      |  `5173` |
| Admin panel   |  `8081` |
| Backend API   |  `5001` |
| Python Worker |  `8000` |
| MongoDB       | `27017` |

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:5001
```

Python Worker:

```text
http://localhost:8000
```

MongoDB:

```text
mongodb://localhost:27017
```

---

# 🖥️ Local Development

## Frontend

```bash
cd AKI_new_ui
npm install
npm run dev
```

---

## Backend

Open another terminal:

```bash
cd AKI_Backend
npm install
npm start
```

For development:

```bash
npm run dev
```

---

## Python Worker

Open another terminal:

```bash
cd AKI_Python_Worker
```

Create a virtual environment:

```bash
python3 -m venv venv
```

Activate on macOS/Linux:

```bash
source venv/bin/activate
```

Activate on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the worker:

```bash
python main.py
```

---

# 🔐 Environment Variables

Create local `.env` files for configuration.

## Backend `.env`

```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/aki_db
JWT_SECRET=your_strong_secret_here
UPLOAD_DIR=uploads
PYTHON_WORKER_URL=http://localhost:8000
```

## Python Worker `.env`

```env
MONGODB_URI=mongodb://localhost:27017/aki_db
PORT=8000
UPLOAD_DIR=./uploads
MODEL_DIR=./models
```

> **Important:** Never commit `.env` files containing real credentials, secrets, tokens, or private configuration to GitHub.

---

# ⚡ Quick Start Scripts

Start the application:

```bash
./start.sh
```

Stop the application:

```bash
./stop.sh
```

If required:

```bash
chmod +x start.sh stop.sh
```

---

# 🧪 Example Datasets

The repository contains sample datasets for development and testing:

```text
dummy_dataset.csv
test_dataset.csv
```

---

# 📈 Machine Learning Workflow

A typical QRARG-AKI experiment follows:

```text
Dataset
   ↓
Data Validation
   ↓
Data Cleaning
   ↓
Data Filtering
   ↓
Missing Value Handling
   ↓
Encoding
   ↓
Feature Engineering
   ↓
Normalization
   ↓
Class Balancing
   ↓
Train/Test Preparation
   ↓
Model Training
   ↓
Model Evaluation
   ↓
Prediction
```

---

# 🔬 Research Applications

QRARG-AKI is designed to support a wide range of machine-learning applications, including:

* Healthcare analytics
* Educational datasets
* Business analytics
* Financial datasets
* Scientific research
* Classification problems
* Regression problems
* Exploratory machine-learning experiments

---

# 🎯 Design Goals

### No-Code First

Users should be able to perform common ML operations through an intuitive interface instead of writing machine-learning scripts manually.

### Modular Architecture

The frontend, backend, ML worker, database, and storage layers are separated to make the system easier to maintain and extend.

### Extensibility

New algorithms, preprocessing techniques, evaluation metrics, visualization components, and XAI methods can be integrated into the existing architecture.

### Reproducible Experiments

Project-level metadata and training information allow users to organize and reproduce machine-learning experiments.

---

# 🛣️ Roadmap

* [ ] Automated model selection
* [ ] Hyperparameter optimization
* [ ] Cross-validation
* [ ] Automated feature selection
* [ ] Explainable AI (XAI)
* [ ] Model comparison dashboard
* [ ] Experiment tracking
* [ ] Model versioning
* [ ] Model deployment
* [ ] REST API documentation
* [ ] Role-based access control
* [ ] Cloud deployment
* [ ] CI/CD pipeline
* [ ] Automated testing
* [ ] Production monitoring
* [ ] Advanced AutoML pipeline

---

# 🔒 Security Considerations

Before deploying QRARG-AKI to production:

* Never commit `.env` files.
* Use strong JWT secrets.
* Restrict CORS origins.
* Implement proper authentication.
* Implement authorization for protected resources.
* Validate uploaded files.
* Restrict upload file sizes.
* Sanitize uploaded filenames.
* Protect uploaded datasets.
* Protect trained models.
* Use HTTPS in production.
* Store secrets securely.
* Review Docker permissions.
* Add production logging and monitoring.

---

# 🤝 Contributing

Contributions are welcome.

Create a feature branch:

```bash
git checkout -b feature/your-feature
```

Make your changes:

```bash
git add .
```

Commit:

```bash
git commit -m "Add your feature"
```

Push:

```bash
git push -u origin feature/your-feature
```

Then create a Pull Request.

---

# 🌿 Branch Naming Convention

### Features

```text
feature/xai-module
feature/model-comparison
feature/hyperparameter-tuning
```

### Bug Fixes

```text
fix/login-validation
fix/dataset-upload
fix/model-training
```

### Documentation

```text
docs/update-readme
docs/api-documentation
```

---

# 👨‍💻 Development Team

## QRARG-AKI Team

**Shuvo Singh Partho**
Project Lead

**Sachitra Halder**
Senior Developer

**Junaid Hasan**
Team Member

**Mithun Ahmed**
Team Member

---

# 🎓 Academic Supervision

**Dr. Md. Akhteruzzaman**

Associate Professor & Head, RME
Daffodil International University

---

# 🏆 Project Recognition

QRARG-AKI is developed as a research-oriented no-code AutoML platform focused on reducing the technical barrier to machine-learning experimentation.

The platform aims to provide students, researchers, developers, and non-programming users with a structured environment for moving from raw datasets to trained machine-learning models through a visual workflow.

---

# 📜 License

A project license has not yet been specified.

If this repository is intended for public reuse or external contributions, an appropriate open-source license should be added.

Possible licenses include:

```text
MIT License
Apache License 2.0
GNU GPL
```

The project owners should select the license that matches the intended usage and distribution model.

---

# 📬 Contact

For project-related questions, research collaboration, development inquiries, or contributions, please use the official GitHub repository:

**QRARG-AKI**

```text
https://github.com/shuvosinghpartho/QRARG-AKI
```

---

<p align="center">

<strong>QRARG-AKI</strong>

<br>

<em>No-Code AI Workspace for All</em>

<br><br>

Built for accessible, modular, and research-oriented machine learning.

</p>
