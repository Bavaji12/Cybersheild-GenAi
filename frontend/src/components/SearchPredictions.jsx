import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

const predictionTemplates = [
  (term) => `Possible phishing activity detected around "${term}"`,
  (term) => `Cross-check "${term}" against recent scam reports`,
  (term) => `Look for spoofed links or look-alike domains related to "${term}"`,
  (term) => `Predicted risk: this indicator may be used in social-engineering attacks`,
  (term) => `Suggested next step: verify "${term}" with an additional threat feed`,
  (term) => `Potential malicious pattern found near "${term}"`
];

export default function SearchPredictions({ term, onSelect }) {
  const [predictions, setPredictions] = useState([]);

  useEffect(() => {
    const query = term.trim();
    if (!query) {
      setPredictions([]);
      return;
    }

    const shuffled = [...predictionTemplates].sort(() => Math.random() - 0.5);
    setPredictions(shuffled.slice(0, 3).map((createMessage) => createMessage(query)));
  }, [term]);

  if (!term.trim() || predictions.length === 0) return null;

  return (
    <div className="search-predictions" role="status" aria-live="polite">
      <div className="search-predictions-title">
        <Sparkles size={13} />
        <span>Random threat predictions</span>
      </div>
      <div className="search-prediction-list">
        {predictions.map((message, index) => (
          <button
            key={`${message}-${index}`}
            type="button"
            className="search-prediction-item"
            onClick={() => onSelect?.(term)}
          >
            {message}
          </button>
        ))}
      </div>
    </div>
  );
}
