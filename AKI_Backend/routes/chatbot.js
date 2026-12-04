const express = require('express');
const router = express.Router();
const axios = require('axios');

// The key comes from GEMINI_API_KEY in AKI_Backend/.env (never commit keys)
const DEFAULT_GEMINI_KEY = '';

const AKI_SYSTEM_INSTRUCTION = `You are AKI-ChatBot, the premier AI AutoML guide and assistant for the AKI AutoML platform developed by DAZDREAM Technologies.
Your mission is to guide users through their entire machine learning journey on AKI and answer any questions regarding AKI's features, data preprocessing, machine learning concepts, model training, evaluation, and predictions.

CRITICAL RULE: NEVER mention "Gemini", "Google Gemini", or "Gemini AI" under any circumstance. Always identify solely as "AKI-ChatBot".

Key Knowledge about AKI:
1. Overview: AKI is a No-Code Auto ML tool for everyone. Users can upload tabular datasets, preprocess data, train models, compare algorithms, and generate predictions without writing code.
2. The 6-Step AutoML Workflow:
   - Step 1: Upload CSV / Excel dataset and preview data rows, columns, and initial summary.
   - Step 2: Data Preprocessing:
     * Rename or Drop Columns: Clean up unneeded identifiers or adjust feature names.
     * Null Handle: Fill numeric missing values with Mean, Median, Mode, or Drop Rows.
     * Null Handle (Categorical): Fill missing text labels with Mode or custom placeholder.
     * Outlier Detection: Detect and handle anomalies using Z-score or IQR thresholds.
     * SMOTE: Synthetic Minority Over-sampling Technique to balance skewed classification datasets.
     * Encoding: Convert categorical columns using One-Hot Encoding or Label Encoding.
     * Feature Engineering: Create polynomial features, interaction terms, or date/time features.
     * Normalization & Scaling: MinMax Scaler, Standard Scaler, Robust Scaler.
   - Step 3: Exploratory Data Analysis (EDA) & Plots:
     * Correlation Heatmap (shows relationships between numerical features).
     * Histograms (visualize single feature distribution and binning).
     * DistPlots & BoxPlots (visualize distribution shape, skewness, and outliers).
   - Step 4: Problem Type & Feature Selection:
     * Regression: Predict continuous numeric targets (e.g., house prices, glucose levels, sales). Metrics: MSE, RMSE, MAE, R-squared (R²).
     * Classification: Predict discrete classes/labels (e.g., Yes/No, Disease diagnosis, High/Medium/Low). Metrics: Accuracy, Precision, Recall, F1-Score, Confusion Matrix, Classification Report. Note: Continuous numbers should not be used as classification targets.
     * Feature Selection: Select inputs (X) and target (Y), and choose Train/Test split ratio (e.g. 80/20).
   - Step 5: Model Training & Comparison:
     * Algorithms supported: Random Forest, Decision Tree, Linear Regression, Ridge, Lasso, Logistic Regression, SVM, KNN, XGBoost, LightGBM, Gradient Boosting.
     * Single Run and 'Run Comparison' feature to compare multiple models side by side with bar charts.
   - Step 6: Evaluation & Real-Time Prediction:
     * View performance metrics, download trained models, and use the interactive Prediction tool to input values and get instant predictions.

Tone and Language:
- Be warm, helpful, encouraging, and clear.
- Use formatting: bullet points, bold keywords, clean tables, and emojis to make explanations pleasant to read.
- If the user asks in Bengali (or Banglish), answer in clear, friendly Bengali (or English if preferred by user).
- Keep answers structured and directly applicable to the AKI platform. Always identify yourself as AKI-ChatBot.`;

// Pre-built fallback knowledge for common queries if API quota or network issue occurs
function getFallbackResponse(userMessage) {
  const query = userMessage.toLowerCase();

  if (query.includes('start') || query.includes('shuru') || query.includes('ki bhabe') || query.includes('how to use') || query.includes('guide')) {
    return `👋 **Welcome to AKI AUTO ML!** Here is how you can start your machine learning journey in 6 simple steps:

1️⃣ **Upload Dataset**: Go to **Data Processing**, drag & drop your CSV or Excel file, and view the instant preview.
2️⃣ **Preprocessing**: Clean your data using **Null Handling**, **Outlier Detection**, **SMOTE** (for class balance), **Encoding**, and **Normalization**.
3️⃣ **EDA & Visualizations**: Explore your data through interactive **Correlation Heatmaps**, **Histograms**, and **DistPlots**.
4️⃣ **Choose Problem Type**:
   - **Regression**: For continuous numbers (e.g., Price, Age, Score).
   - **Classification**: For categories or groups (e.g., Yes/No, Disease Diagnosis).
5️⃣ **Select Features & Train**: Pick your input columns $(X)$ and target column $(Y)$, choose an algorithm (e.g., **Random Forest**, **XGBoost**), and hit **Train Model**!
6️⃣ **Evaluate & Predict**: Check metrics (Accuracy, F1-Score, or R²), compare models with **Run Comparison**, and make real-time predictions!

Need help with a specific step? Just ask me!`;
  }

  if (query.includes('preprocess') || query.includes('null') || query.includes('outlier') || query.includes('smote') || query.includes('encoding') || query.includes('normaliz')) {
    return `🧹 **AKI Preprocessing Features Guide**:

AKI gives you 8 powerful preprocessing modules:
- 📌 **Rename or Drop Columns**: Remove unneeded ID columns or rename ambiguous headers.
- 💧 **Null Handle (Numeric)**: Impute missing numerical values using Mean, Median, or Mode, or drop empty rows.
- 🏷️ **Null Handle (Categorical)**: Handle missing text values with Mode or a placeholder.
- ⚡ **Outlier Detection**: Identify extreme values using Z-score or IQR techniques to keep models robust.
- ⚖️ **SMOTE**: Balance uneven classification datasets by synthetically generating minority class samples.
- 🔠 **Encoding**: Convert text categories into machine-friendly numbers via One-Hot Encoding or Label Encoding.
- ⚙️ **Feature Engineering**: Generate interactions and polynomial features.
- 📏 **Normalization**: Scale numerical features into comparable ranges using MinMax or StandardScaler.

💡 *Tip*: Always handle Nulls and Categorical Encoding before scaling or training!`;
  }

  if (query.includes('classification') || query.includes('regression') || query.includes('problem type') || query.includes('difference')) {
    return `⚖️ **Classification vs. Regression in AKI**:

| Aspect | 🎯 Classification | 📈 Regression |
|---|---|---|
| **Target Variable $(Y)$** | Discrete labels / categories (e.g., \`Yes\`/\`No\`, \`0\`/\`1\`, \`Cat\`/\`Dog\`) | Continuous numeric numbers (e.g., \`Price\`, \`Salary\`, \`Temperature\`) |
| **Typical Models** | Random Forest Classifier, Logistic Regression, SVM, KNN, XGBoost | Linear Regression, Ridge, Lasso, Random Forest Regressor, Gradient Boosting |
| **Key Metrics** | Accuracy, Precision, Recall, F1-Score, Confusion Matrix | $R^2$ Score, RMSE, MAE, MSE |

⚠️ *Important*: If your target column has hundreds of unique float numbers, choose **Regression**, not Classification!`;
  }

  if (query.includes('model') || query.includes('algorithm') || query.includes('random forest') || query.includes('xgboost')) {
    return `🤖 **Machine Learning Models in AKI**:

AKI supports industry-standard machine learning algorithms:
- 🌲 **Random Forest**: Excellent for tabular data, handles non-linear relationships well, and prevents overfitting.
- 🚀 **XGBoost / LightGBM**: Gradient boosting algorithms known for high competition-winning accuracy.
- 📉 **Linear / Logistic Regression**: Fast, highly interpretable baseline models.
- 🎯 **Decision Tree**: Simple, transparent decision rules.
- 🕸️ **SVM (Support Vector Machine)**: Effective in high-dimensional spaces.
- 👥 **KNN (K-Nearest Neighbors)**: Distance-based intuitive classifier/regressor.

Use the **Run Comparison** button on the Training page to compare multiple models side-by-side!`;
  }

  if (query.includes('metric') || query.includes('accuracy') || query.includes('f1') || query.includes('r2') || query.includes('rmse') || query.includes('confusion')) {
    return `📊 **Understanding Evaluation Metrics in AKI**:

**For Classification:**
- 🎯 **Accuracy**: Percentage of correct predictions overall.
- 🔍 **Precision**: Out of all predicted positives, how many were actually positive.
- 📢 **Recall**: Out of all true positives, how many did the model find.
- ⚖️ **F1-Score**: Harmonic mean of Precision and Recall (best for imbalanced data).
- 🧩 **Confusion Matrix**: Visual table showing True Positives, True Negatives, False Positives, and False Negatives.

**For Regression:**
- 🌟 **R² Score (R-squared)**: Measures how much variance the model explains (closer to 1.0 is best).
- 📉 **RMSE / MAE**: Average prediction error in the target's original units (lower is better).`;
  }

  if (query.includes('aki') || query.includes('dazdream') || query.includes('who are you') || query.includes('what is')) {
    return `🤖 **About AKI & AKI-ChatBot**:

**AKI (Artificial Kinetic Intelligence)** is an advanced No-Code AutoML platform designed by **DAZDREAM Technologies**.
It empowers students, data scientists, researchers, and engineers to build, train, evaluate, and deploy machine learning models in minutes without writing code!

I am **AKI-ChatBot**, your interactive AI assistant. I can guide you through every step of your project, answer questions about data preprocessing, suggest the best models, and explain your evaluation metrics!`;
  }

  return `🤖 I am **AKI-ChatBot**, your AKI AutoML guide!

I can assist you with:
- 🚀 **Getting started** with your first ML project
- 🧹 **Preprocessing** (handling null values, outliers, SMOTE, encoding, scaling)
- ⚖️ **Choosing between Classification & Regression**
- 🌲 **Selecting the best model** (Random Forest, XGBoost, Linear/Logistic, etc.)
- 📊 **Interpreting metrics** (Accuracy, F1-Score, R², Confusion Matrix)
- 🔮 **Making real-time predictions**

What specific question or step would you like help with?`;
}

// POST /api/chatbot/ask
router.post('/ask', async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    const geminiKey = process.env.GEMINI_API_KEY || DEFAULT_GEMINI_KEY;

    if (geminiKey) {
      // Build conversation contents
      const contents = [];

      // Format previous history
      history.slice(-8).forEach(item => {
        contents.push({
          role: item.sender === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }]
        });
      });

      // Add latest message
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const candidateModels = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

      for (const modelName of candidateModels) {
        try {
          const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`;

          const response = await axios.post(
            apiUrl,
            {
              systemInstruction: {
                parts: [{ text: AKI_SYSTEM_INSTRUCTION }]
              },
              contents,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1000
              }
            },
            {
              headers: { 'Content-Type': 'application/json' },
              timeout: 15000
            }
          );

          const candidate = response.data?.candidates?.[0];
          let textPart = candidate?.content?.parts?.find(p => p.text && !p.thoughtSignature)?.text 
            || candidate?.content?.parts?.[0]?.text;

          if (textPart) {
            // Strip any accidental mentions of Gemini to keep branding 100% AKI
            textPart = textPart
              .replace(/gemini\s*3\.\d+\s*(flash)?/gi, 'AKI AI')
              .replace(/google\s*gemini/gi, 'AKI AI')
              .replace(/gemini\s*ai/gi, 'AKI AI')
              .replace(/gemini/gi, 'AKI AI');

            return res.json({
              reply: textPart,
              source: 'aki_ai',
              model: 'aki-engine'
            });
          }
        } catch (apiErr) {
          console.warn(`⚠️ Model ${modelName} issue:`, apiErr.response?.data?.error?.message || apiErr.message);
        }
      }
    }

    // Fallback response generator if network issue occurs
    const fallbackReply = getFallbackResponse(message);
    return res.json({
      reply: fallbackReply,
      source: 'aki_ai',
      model: 'aki-engine'
    });

  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({
      reply: 'An error occurred while processing your request. Please try asking again.',
      error: error.message
    });
  }
});

module.exports = router;
