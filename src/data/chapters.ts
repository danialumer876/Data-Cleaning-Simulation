export interface ChapterSection {
  id: string;
  title?: string;
  content: string[];
  codeSnippet?: { language: string; code: string };
  tip?: { type: "idea" | "warning" | "info" | "experiment"; title: string; text: string };
  visualization?: string;
  interactivePrompt?: string;
}

export interface Chapter {
  id: number;
  title: string;
  subtitle: string;
  duration: string;
  sections: ChapterSection[];
  keyTakeaways: string[];
  vizType: "overview" | "missing" | "duplicates" | "outliers" | "types" | "normalize" | "final";
}

export const chapters: Chapter[] = [
  {
    id: 1,
    title: "The Raw Dataset",
    subtitle: "Meet the messy data — every cell tells a story of what went wrong",
    duration: "3 min",
    vizType: "overview",
    sections: [
      {
        id: "1-1",
        title: "Welcome to the Clinic",
        content: [
          "Real-world data is **never clean**. It arrives with missing entries, duplicated records, impossible values, and inconsistent formats. Before any analysis or model training, you must wrangle it into shape.",
          "Think of this as a **data emergency room**. The patient (your dataset) has arrived, and you need to diagnose every ailment before you can treat it.",
          "Below is an employee dataset with 15 rows. It looks fine at first glance — but look closer. Cells highlighted in **red** have issues that will break your analysis.",
        ],
        visualization: "data-overview",
        interactivePrompt: "Hover over red cells to see what's wrong with each one. The diagnostic panel shows a summary of all issues.",
      },
      {
        id: "1-2",
        title: "The Diagnosis",
        content: [
          "Our dataset has **5 categories of problems**, each needing a different treatment:",
          "**Missing Values** — NaN/null entries where data should exist. Rows 2, 3, 5, 9, and 13 have gaps.",
          "**Duplicate Rows** — Identical records entered multiple times. Rows 1 & 4, and rows 3 & 11 are copies.",
          "**Outliers** — Values that are statistically extreme. Charlie's $285K salary and Grace's -2.0 rating stick out.",
          "**Type Errors** — Wrong formats: 'not-an-email' isn't a valid email; '01/05/2022' and 'May 2019' aren't standard date formats.",
          "**Unnormalized Features** — Salary ranges from $38K to $285K while ratings go 0–5. Models struggle with such different scales.",
        ],
        tip: {
          type: "info",
          title: "The 80/20 rule of data science",
          text: "Data scientists spend roughly 80% of their time cleaning and preparing data, and only 20% on actual analysis. This module teaches the cleaning part — the foundation everything else rests on.",
        },
      },
    ],
    keyTakeaways: [
      "Real-world data always arrives messy — expect it",
      "Common issues: missing values, duplicates, outliers, type errors",
      "Always inspect data before analysis — df.info(), df.describe()",
      "Cleaning is systematic: diagnose first, then treat step by step",
    ],
  },
  {
    id: 2,
    title: "Missing Values",
    subtitle: "Strategies for handling NaN — drop, impute, or forward-fill",
    duration: "5 min",
    vizType: "missing",
    sections: [
      {
        id: "2-1",
        title: "The Problem",
        content: [
          "Missing values are the most common data quality issue. They appear as **NaN** (Not a Number), **null**, or empty cells.",
          "Our dataset has **8 missing values** across age, salary, department, email, join_date, and rating columns. Some rows have one gap; row 13 has three.",
          "You can't just ignore them — most algorithms crash on NaN, and even those that handle it may produce biased results.",
        ],
        codeSnippet: {
          language: "python",
          code: `# Detect missing values
df.isnull().sum()
# age          2
# salary       2
# rating       1
# name         1
# department   1
# join_date    1`,
        },
      },
      {
        id: "2-2",
        title: "Choose Your Strategy",
        content: [
          "There are three main approaches. Each has tradeoffs — click one below to see it applied live:",
          "**Drop Rows** — Remove any row with missing data. Simple but lossy — you might discard valuable records.",
          "**Impute Mean** — Fill numeric gaps with the column average. Preserves row count but can distort distributions.",
          "**Forward Fill** — Copy the previous row's value. Great for time-series data where values carry forward naturally.",
        ],
        visualization: "missing-interactive",
        interactivePrompt: "Click a strategy card to watch it transform the data. The table animates to show which cells change. Toggle between strategies to compare.",
      },
      {
        id: "2-3",
        title: "When to Use What",
        content: [
          "**Drop rows** when missing data is rare (<5% of rows) and the remaining data is sufficient for your analysis.",
          "**Impute mean/median** when you need to preserve all rows and the missing values are roughly random (MCAR — Missing Completely At Random).",
          "**Forward fill** when data has a natural ordering (time series, sequential logs) and recent values are good proxies.",
        ],
        tip: {
          type: "warning",
          title: "Don't impute blindly",
          text: "Mean imputation reduces variance and can create false patterns. For serious analysis, consider more sophisticated methods like KNN imputation or MICE (Multiple Imputation by Chained Equations).",
        },
      },
    ],
    keyTakeaways: [
      "Always check for missing values first: df.isnull().sum()",
      "Drop rows when missing data is rare and random",
      "Mean/median imputation preserves row count but changes distribution",
      "Forward fill works best for time-ordered data",
      "The right strategy depends on WHY data is missing",
    ],
  },
  {
    id: 3,
    title: "Duplicate Records",
    subtitle: "Detect and remove records that appear more than once",
    duration: "4 min",
    vizType: "duplicates",
    sections: [
      {
        id: "3-1",
        title: "How Duplicates Happen",
        content: [
          "Duplicates sneak in through **multiple data entry**, **system glitches**, **merging datasets**, or **ETL pipeline errors**. They inflate counts, skew averages, and bias models.",
          "Our dataset has **two pairs of duplicates**: John Smith (rows 1 & 4) and Bob Wilson (rows 3 & 11) appear twice each.",
          "Exact duplicates are easy to spot. Fuzzy duplicates (slight spelling differences, like 'Bob Wilson' vs 'Robert Wilson') are harder — we'll focus on exact matches here.",
        ],
        codeSnippet: {
          language: "python",
          code: `# Find duplicates (based on key columns)
dupes = df.duplicated(
    subset=['name','age','department','email'],
    keep='first'
)
print(f"Found {dupes.sum()} duplicates")`,
        },
      },
      {
        id: "3-2",
        title: "Detect and Remove",
        content: [
          "Click **Scan for Duplicates** to highlight matching rows, then **Remove Duplicates** to keep only the first occurrence of each record.",
          "Notice how duplicate rows light up in pairs — both copies are highlighted so you can verify they're truly identical before removal.",
        ],
        visualization: "duplicates-interactive",
        interactivePrompt: "First click 'Scan' to find duplicates (they'll glow). Then click 'Remove' to watch the duplicate rows slide away.",
      },
      {
        id: "3-3",
        title: "Best Practices",
        content: [
          "**Choose your key carefully.** We match on name + age + department + email. Using all columns would miss duplicates where only the ID differs.",
          "**Keep first vs keep last.** Usually 'keep first' is fine, but if later entries are corrections, you might want 'keep last'.",
          "**Log what you drop.** Always record how many duplicates were removed and which keys were used. Future-you will thank present-you.",
        ],
        tip: {
          type: "idea",
          title: "Fuzzy matching",
          text: "For near-duplicates, use libraries like fuzzywuzzy or recordlinkage. They can catch 'Jon Smith' vs 'John Smith' with similarity scoring. Set a threshold (e.g., 90% similar) to flag potential matches for review.",
        },
      },
    ],
    keyTakeaways: [
      "Duplicates inflate statistics and bias model training",
      "Use df.duplicated() with a sensible subset of columns",
      "Always verify duplicates before removing — are they truly identical?",
      "Keep='first' is the default; use 'last' if newer entries are corrections",
      "For fuzzy matching, consider fuzzywuzzy or recordlinkage",
    ],
  },
  {
    id: 4,
    title: "Outlier Detection",
    subtitle: "Find extreme values using IQR and Z-score methods",
    duration: "6 min",
    vizType: "outliers",
    sections: [
      {
        id: "4-1",
        title: "What Makes an Outlier?",
        content: [
          "An outlier is a data point that **differs significantly** from other observations. It might be a data entry error, a measurement glitch, or a genuinely rare value.",
          "In our dataset, two values stand out: Charlie's **$285,000 salary** (most salaries are $38K–$95K) and Grace's **-2.0 rating** (ratings should be 0–5).",
          "The tricky part: not all outliers are errors. Charlie might genuinely be a high earner. Grace's negative rating IS clearly wrong. Context matters.",
        ],
      },
      {
        id: "4-2",
        title: "IQR Method",
        content: [
          "The **Interquartile Range (IQR)** method defines outliers as values falling below **Q1 - 1.5×IQR** or above **Q3 + 1.5×IQR**.",
          "Q1 is the 25th percentile, Q3 is the 75th percentile, and IQR = Q3 - Q1. This method is robust — it's not affected by the outliers themselves.",
        ],
        codeSnippet: {
          language: "python",
          code: `Q1 = df['salary'].quantile(0.25)
Q3 = df['salary'].quantile(0.75)
IQR = Q3 - Q1
lower = Q1 - 1.5 * IQR
upper = Q3 + 1.5 * IQR
outliers = df[(df['salary'] < lower) |
              (df['salary'] > upper)]`,
        },
      },
      {
        id: "4-3",
        title: "Z-Score Method",
        content: [
          "The **Z-score** measures how many standard deviations a value is from the mean. Values with |Z| > 2 or |Z| > 3 are typically flagged as outliers.",
          "Z = (x - mean) / std. A Z-score of 3 means the value is 3 standard deviations away — extremely unlikely under a normal distribution.",
        ],
        codeSnippet: {
          language: "python",
          code: `from scipy import stats
z_scores = stats.zscore(df['salary'])
outliers = df[abs(z_scores) > 2]`,
        },
      },
      {
        id: "4-4",
        title: "Interactive Detection",
        content: [
          "Choose a column and detection method below. Watch the scatter plot highlight outliers in real time. Then decide: **remove** them or **cap** them to the boundary values.",
        ],
        visualization: "outliers-interactive",
        interactivePrompt: "Select a column (salary or rating), pick IQR or Z-score, then choose to remove or cap the outliers. The chart and table update live.",
      },
    ],
    keyTakeaways: [
      "Outliers can be errors OR genuine extreme values — investigate first",
      "IQR method: outlier if below Q1-1.5×IQR or above Q3+1.5×IQR",
      "Z-score method: outlier if |Z| > 2 (or 3 for stricter threshold)",
      "Options: remove (lose data), cap/clip (preserve row, limit value)",
      "Always ask: is this outlier real or an error? Context decides the action",
    ],
  },
  {
    id: 5,
    title: "Type Casting & Validation",
    subtitle: "Fix formats — wrong types corrupt every downstream operation",
    duration: "4 min",
    vizType: "types",
    sections: [
      {
        id: "5-1",
        title: "Type Mismatches",
        content: [
          "Data types must be correct for analysis to work. A date stored as a string can't be sorted chronologically. An email without '@' will break validation.",
          "Our dataset has **3 type issues**: an invalid email ('not-an-email' in row 6), and two non-standard date formats ('01/05/2022' and 'May 2019').",
          "These seem minor but they cascade: a date column with mixed formats won't sort, filter, or aggregate correctly.",
        ],
        codeSnippet: {
          language: "python",
          code: `# Check data types
df.dtypes
# name         object
# age          float64  (float because of NaN)
# salary       float64
# join_date    object   # Should be datetime!
# email        object`,
        },
      },
      {
        id: "5-2",
        title: "Fix It Live",
        content: [
          "Click **Validate** to scan for type issues, then **Fix Types** to standardize everything. Invalid emails become null (to be handled upstream). Dates are converted to ISO-8601 format (YYYY-MM-DD).",
        ],
        visualization: "types-interactive",
        interactivePrompt: "Click 'Validate' to highlight type errors, then 'Fix Types' to watch the corrections animate in.",
      },
      {
        id: "5-3",
        title: "Common Type Fixes",
        content: [
          "**Dates**: Use `pd.to_datetime()` with `format='mixed'` or specify the exact format. Always convert to a consistent format.",
          "**Strings vs Categories**: Columns like 'department' with few unique values should be `category` dtype — it saves memory and speeds up groupby.",
          "**Numeric strings**: '55,000' or '$55K' need cleaning before `astype(float)`. Strip currency symbols and commas first.",
        ],
        codeSnippet: {
          language: "python",
          code: `# Fix date formats
df['join_date'] = pd.to_datetime(
    df['join_date'], format='mixed'
)
# Validate emails
import re
mask = df['email'].str.match(
    r'^[\\w.-]+@[\\w.-]+\\.\\w+$'
)
df.loc[~mask, 'email'] = None`,
        },
        tip: {
          type: "experiment",
          title: "Defensive typing",
          text: "Always cast types early in your pipeline. A single string '42' in a numeric column makes the entire column object dtype, silently breaking all math operations. Use df[col] = pd.to_numeric(df[col], errors='coerce') to convert and flag failures.",
        },
      },
    ],
    keyTakeaways: [
      "Check dtypes early: df.dtypes and df.info() are your friends",
      "Dates: always convert to datetime with pd.to_datetime()",
      "Invalid values: coerce to NaN rather than guessing",
      "Categorical columns: convert with astype('category') for efficiency",
      "Type errors propagate silently — catch them before they compound",
    ],
  },
  {
    id: 6,
    title: "Normalization & Standardization",
    subtitle: "Scale features so models treat them fairly",
    duration: "5 min",
    vizType: "normalize",
    sections: [
      {
        id: "6-1",
        title: "Why Scale?",
        content: [
          "Salary ranges from $38K to $155K. Ratings go from 3.1 to 4.8. If you feed these to a distance-based algorithm (KNN, K-Means), salary **dominates** because its numbers are bigger — not because it's more important.",
          "Scaling puts all features on a comparable range so that no single feature overpowers the others. It's essential for gradient-based models, distance metrics, and regularization.",
        ],
      },
      {
        id: "6-2",
        title: "Min-Max Normalization",
        content: [
          "**Min-Max** scales every value to the [0, 1] range. The formula is simple: **(x - min) / (max - min)**.",
          "The smallest value becomes 0, the largest becomes 1, and everything else is proportionally in between. Great when you need a bounded range.",
        ],
        codeSnippet: {
          language: "python",
          code: `from sklearn.preprocessing import MinMaxScaler
scaler = MinMaxScaler()
df[['salary','rating']] = scaler.fit_transform(
    df[['salary','rating']]
)`,
        },
      },
      {
        id: "6-3",
        title: "Z-Score Standardization",
        content: [
          "**Z-Score** transforms values to have mean = 0 and std = 1. The formula: **(x - mean) / std**.",
          "Unlike Min-Max, Z-Score has no fixed range — values can be negative or greater than 1. It's better when outliers are present, since they don't squash the rest of the distribution.",
        ],
        codeSnippet: {
          language: "python",
          code: `from sklearn.preprocessing import StandardScaler
scaler = StandardScaler()
df[['salary','rating']] = scaler.fit_transform(
    df[['salary','rating']]
)`,
        },
      },
      {
        id: "6-4",
        title: "Compare Methods",
        content: [
          "Toggle between Min-Max and Z-Score below to see how each transforms the salary and rating columns. The bar chart shows the scaled values side by side.",
        ],
        visualization: "normalize-interactive",
        interactivePrompt: "Switch between Min-Max and Z-Score to see how values change. Watch the bar chart animate between the two distributions.",
      },
    ],
    keyTakeaways: [
      "Always scale features before distance-based or gradient-based models",
      "Min-Max: maps to [0,1] — good for bounded data without extreme outliers",
      "Z-Score: maps to mean=0, std=1 — robust to outliers, no fixed bounds",
      "Fit scaler on TRAINING data only, then transform both train and test",
      "Tree-based models (Random Forest, XGBoost) don't need scaling",
    ],
  },
  {
    id: 7,
    title: "Clean Dataset Ready",
    subtitle: "From messy to pristine — your complete cleaning pipeline",
    duration: "3 min",
    vizType: "final",
    sections: [
      {
        id: "7-1",
        title: "The Transformation",
        content: [
          "Look at the before-and-after. The dataset that arrived full of red cells is now **entirely green** — every value validated, every format consistent, every scale normalized.",
          "You've built a complete cleaning pipeline: **Missing → Duplicates → Outliers → Types → Normalization**. This order matters — each step depends on the previous one being done right.",
        ],
        visualization: "final-interactive",
        interactivePrompt: "Toggle between the original and cleaned dataset. The pipeline view shows every step you applied.",
      },
      {
        id: "7-2",
        title: "The Complete Pipeline",
        content: [
          "Here's the full pandas pipeline that reproduces everything you just did interactively. Copy this as a starting template for your own projects.",
        ],
        codeSnippet: {
          language: "python",
          code: `import pandas as pd
from sklearn.preprocessing import MinMaxScaler

# 1. Load data
df = pd.read_csv('employees.csv')

# 2. Handle missing values
df = df.fillna({
    'age': df['age'].median(),
    'salary': df['salary'].median(),
    'rating': df['rating'].mean(),
    'name': 'Unknown',
    'department': df['department'].mode()[0],
    'email': 'unknown@corp.com',
    'join_date': '2021-01-01'
})

# 3. Remove duplicates
df = df.drop_duplicates(
    subset=['name','age','department','email'],
    keep='first'
)

# 4. Handle outliers (IQR cap)
for col in ['salary', 'rating']:
    Q1 = df[col].quantile(0.25)
    Q3 = df[col].quantile(0.75)
    IQR = Q3 - Q1
    df[col] = df[col].clip(
        Q1 - 1.5*IQR, Q3 + 1.5*IQR
    )

# 5. Fix types
df['join_date'] = pd.to_datetime(
    df['join_date'], format='mixed'
)
mask = df['email'].str.contains('@')
df.loc[~mask, 'email'] = None

# 6. Normalize
scaler = MinMaxScaler()
df[['salary','rating']] = scaler.fit_transform(
    df[['salary','rating']]
)

print("✓ Dataset clean and ready!")
print(f"  Rows: {len(df)}")
print(f"  Missing: {df.isnull().sum().sum()}")`,
        },
      },
      {
        id: "7-3",
        title: "What's Next?",
        content: [
          "With clean data, you're ready for **exploratory data analysis**, **feature engineering**, and **model training**. The cleaning pipeline you've built should be saved as a reusable script or function.",
          "Remember: cleaning is not a one-time event. As new data arrives, run the same pipeline. Better yet, automate it with tools like **Great Expectations** or **Pandera** for data validation.",
        ],
        tip: {
          type: "idea",
          title: "Production pipelines",
          text: "In production, wrap your cleaning steps in a function or class. Use Great Expectations to define 'expectations' (e.g., salary > 0, email matches regex) that automatically validate new data batches.",
        },
      },
    ],
    keyTakeaways: [
      "Order matters: Missing → Duplicates → Outliers → Types → Normalize",
      "Save your pipeline as a reusable function or script",
      "Document every decision (why drop vs impute, why IQR vs Z-score)",
      "Automate validation with Great Expectations or Pandera",
      "Clean data is the foundation — everything downstream depends on it",
    ],
  },
];
