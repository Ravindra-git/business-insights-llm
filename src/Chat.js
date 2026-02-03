import { useState, useCallback } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5012";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function Chat() {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileSummary, setFileSummary] = useState(null);
  const [fullContent, setFullContent] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    if (file.size > MAX_FILE_SIZE) {
      setError(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`);
      return;
    }

    setError(null);
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE_URL}/api/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error(`Upload failed: ${res.statusText}`);
      }

      const data = await res.json();
      if (data.success) {
        setUploadedFile({ name: file.name });
        setFileSummary(data.summary);
        setFullContent(data.fullContent);
        setAnalytics(data.analytics);
        setStats(data.analytics?.stats);
        setReply(`✅ File uploaded: ${file.name}`);
      } else {
        throw new Error(data.error || "Upload failed");
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setError(errorMsg);
      setReply(`❌ Error: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const sendPrompt = useCallback(async () => {
    if (!input.trim() || !fileSummary) {
      setError("Please upload a file and enter a question");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: fileSummary,
          question: input,
          fullContent: fullContent,
        }),
      });

      if (!res.ok) {
        throw new Error(`Request failed: ${res.statusText}`);
      }

      const data = await res.json();
      if (data.success) {
        setReply(data.answer);
        setInput("");
      } else {
        throw new Error(data.error || "Failed to get response");
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setError(errorMsg);
      setReply(`❌ Error: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  }, [input, fileSummary, fullContent]);

  const handleKeyPress = useCallback(
    (e) => {
      if (e.key === "Enter" && e.ctrlKey) {
        sendPrompt();
      }
    },
    [sendPrompt]
  );

  return (
    <div style={styles.container}>
      <h1>📊 Business Insights</h1>

      {error && <div style={styles.errorBanner}>{error}</div>}

      {/* File Upload Section */}
      <div style={styles.section}>
        <label>
          Upload File:
          <input
            type="file"
            onChange={handleFileUpload}
            accept=".txt,.pdf,.json,.csv,.doc,.docx"
            style={styles.fileInput}
            disabled={loading}
          />
        </label>
        {uploadedFile && <p>✅ {uploadedFile.name}</p>}
      </div>

      {/* Charts Section */}
      {analytics?.charts.length > 0 && (
        <div style={styles.analyticsSection}>
          <h2>📈 Analytics</h2>
          <div style={styles.chartsGrid}>
            {analytics.charts.map((chart, idx) => (
              <div key={idx} style={styles.chartCard}>
                <h3>{chart.title}</h3>
                {chart.type === "line" && (
                  <Line data={chart} options={{ responsive: true }} />
                )}
                {chart.type === "bar" && <Bar data={chart} options={{ responsive: true }} />}
                {chart.type === "doughnut" && (
                  <Doughnut data={chart} options={{ responsive: true }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistics Section */}
      {stats && (
        <div style={styles.statsSection}>
          <h2>📊 Statistics</h2>
          <div style={styles.statsGrid}>
            {Object.entries(stats).map(([key, value]) => (
              <div key={key} style={styles.statCard}>
                <h4>{key}</h4>
                {value.type === "numeric" ? (
                  <div style={styles.statContent}>
                    <p>
                      <strong>Average:</strong> {value.average}
                    </p>
                    <p>
                      <strong>Min:</strong> {value.min}
                    </p>
                    <p>
                      <strong>Max:</strong> {value.max}
                    </p>
                    <p>
                      <strong>Sum:</strong> {value.sum.toFixed(2)}
                    </p>
                  </div>
                ) : (
                  <div style={styles.statContent}>
                    <p>
                      <strong>Unique Values:</strong> {value.uniqueValues}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Q&A Section */}
      <div style={styles.section}>
        <h2>💬 Ask Questions</h2>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask something about your data... (Ctrl+Enter to send)"
          rows={4}
          style={styles.textarea}
          disabled={!fileSummary || loading}
        />
        <button
          onClick={sendPrompt}
          disabled={loading || !fileSummary}
          style={styles.button(loading || !fileSummary)}
        >
          {loading ? "Thinking..." : "Send"}
        </button>
      </div>

      {/* Response Section */}
      {reply && (
        <div style={styles.responseSection}>
          <p>
            <strong>Response:</strong>
          </p>
          <pre style={styles.response}>{reply}</pre>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: "20px",
    fontFamily: "sans-serif",
    maxWidth: "1400px",
    margin: "0 auto",
  },
  errorBanner: {
    padding: "12px",
    marginBottom: "20px",
    background: "#fee",
    border: "1px solid #fcc",
    borderRadius: "6px",
    color: "#c33",
  },
  section: {
    marginBottom: "20px",
    padding: "15px",
    border: "1px solid #ddd",
    borderRadius: "8px",
  },
  fileInput: {
    marginLeft: "10px",
  },
  analyticsSection: {
    marginBottom: "30px",
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(500px, 1fr))",
    gap: "20px",
  },
  chartCard: {
    padding: "15px",
    border: "1px solid #ddd",
    borderRadius: "8px",
  },
  statsSection: {
    marginBottom: "30px",
    padding: "15px",
    background: "#f9fafb",
    borderRadius: "8px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "15px",
  },
  statCard: {
    padding: "10px",
    background: "white",
    borderRadius: "6px",
    border: "1px solid #e5e7eb",
  },
  statContent: {
    fontSize: "14px",
  },
  textarea: {
    width: "100%",
    padding: "10px",
    fontFamily: "monospace",
    borderRadius: "4px",
    border: "1px solid #ddd",
  },
  button: (disabled) => ({
    marginTop: "10px",
    padding: "10px 20px",
    fontSize: "16px",
    background: disabled ? "#ccc" : "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: disabled ? "not-allowed" : "pointer",
  }),
  responseSection: {
    marginTop: "20px",
    padding: "15px",
    background: "#f9fafb",
    borderRadius: "8px",
  },
  response: {
    background: "white",
    padding: "10px",
    borderRadius: "4px",
    overflow: "auto",
    border: "1px solid #e5e7eb",
  },
};

export default Chat;