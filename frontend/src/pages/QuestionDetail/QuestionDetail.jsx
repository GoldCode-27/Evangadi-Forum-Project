import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";

import { questionService } from "../../services/question.service.js";
import styles from "./QuestionDetail.module.css";

// Backend field names 
const getAuthorName = (item) => {
  const a = item?.author ?? item?.user ?? {};
  const full = [a.firstName, a.lastName].filter(Boolean).join(" ");
  return a.fullName || full || a.name || a.username || item?.authorName || "Anonymous";
};

// "Abebe Kebede" -> "AK"
const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";


const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US");
};

export default function QuestionDetail() {
  // 1. Read :questionHash from the URL (/questions/:questionHash)
  const { questionHash } = useParams();

  // 2. State: what the page needs to remember
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  // 3. Fetch when the page opens (and again if the hash changes)
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      try {
        const data = await questionService.getSingleQuestion(questionHash);
        const q = data?.question ?? data;
        setQuestion(q);
        setAnswers(data?.answers ?? q?.answers ?? []);
      } catch {
        setLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [questionHash]);

  // 4. Share: copy the page link
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available: do nothing
    }
  };
}
  // 5. Render one of three things: loading, error, or the page
  if (isLoading) {
    return <p className={styles.loading}>Loading question details...</p>;
  }

  if (loadFailed || !question) {
    return (
      <div className={styles.errorState}>
        <p className={styles.errorTitle}>Failed to load question details.</p>
        <Link to="/dashboard" className={styles.primaryLink}>
          Return to Dashboard
        </Link>
      </div>
    );
  }