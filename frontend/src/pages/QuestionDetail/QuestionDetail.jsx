import { useEffect,useState } from "react";
import { Link,useParams } from "react-router-dom";

import { questionService } from "../../services/auth/auth.service.js";
import  styles  from "./QuestionDetail.module.css";

export default function QuestionDetail() {
  // 1. Read :questionHash from the URL (/questions/:questionHash)
  const { questionHash } = useParams();

  // 2. place: what the page needs to remember
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // 3. Fetch when the page opens (and again if the hash changes)
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      try {
        const data = await questionService.getSingleQuestion(questionHash);
        const q = data?.question  data;
        setQuestion(q);
        setAnswers(data?.answers  q?.answers  []);
      } catch {
        setLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [questionHash]);
// 4. Render one of three things: loading, error, or the page
  if (isLoading) {
    return <p className={styles.loading}>Loading question details...</p>;
  }

  if (loadFailed  !question) {
    return (
      <div className={styles.errorState}>
        <p className={styles.errorTitle}>Failed to load question details.</p>
        <Link to="/dashboard" className={styles.primaryLink}>
          Return to Dashboard
        </Link>
      </div>
    );
  }
// Backend field names may differ, so i will change
const getAuthorName = (item) => {
  const a = item?.author ?? item?.user ?? {};
  const full = [a.firstName, a.lastName].filter(Boolean).join(" ");
  return a.fullName  full  a.name  a.username  item?.authorName  "Anonymous";
};

// "Abebe Kebede" -> "AK"
const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")  "?";

// 2026-05-01T... -> "5/1/2026"
const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US");
};
}