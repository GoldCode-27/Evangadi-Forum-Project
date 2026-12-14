import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";

import { apiClient } from "../../services/core/api.client.js";
import { authService } from "../../services/auth/auth.service.js";
import styles from "./QuestionDetail.module.css";

const MIN_ANSWER_LENGTH = 20;

const FIT_LABELS = {
  strong: "Strong fit",
  partial: "Partial fit",
  weak: "Weak fit",
};
// get the name of person who posted the question
const getUsername = (item) => {
  const person = item?.author || item?.user || {};
  const full = [person.firstName, person.lastName].filter(Boolean).join(" ");
  return (
    person.fullName ||
    full ||
    person.name ||
    person.username ||
    item?.authorName ||
    "Anonymous"
  );
};

// Id of whoever wrote the question
const getAuthorId = (item) =>
  item?.author?.id || item?.author?._id || item?.authorId || item?.userId;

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
  const { questionHash } = useParams();

  /* state */
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [answerText, setAnswerText] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const answersRef = useRef(null);
  const textareaRef = useRef(null);
  const [isCheckingFit, setIsCheckingFit] = useState(false);
  const [fitResult, setFitResult] = useState(null);
  const [fitError, setFitError] = useState("");
  /* fetch question + answers */
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      try {
        // TEMP: replace with questionService.getSingleQuestion(questionHash)
        const response = await apiClient.get(`/api/questions/${questionHash}`);
        const data = response.data;
        const q = data?.question || data;
        setQuestion(q);
        setAnswers(data?.answers || q?.answers || []);
      } catch {
        setLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [questionHash]);

  /* share */
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available
    }
  };

  /* answer form logic */
  const user = authService.getStoredUser();
  const trimmed = answerText.trim();
  const isTooShort = trimmed.length < MIN_ANSWER_LENGTH;

  const isOwnQuestion =
    !!user &&
    !!question &&
    String(getAuthorId(question)) === String(user.id ?? user._id);

  // to format selected text insidethe answer textarea e.g. **text**
  const applyFormat = (before, after, placeholder) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = answerText.slice(start, end) || placeholder;
    setAnswerText(
      answerText.slice(0, start) +
        before +
        selected +
        after +
        answerText.slice(end),
    );

    // puting the cursor back on the selected text after React re-renders
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  };
  const handlePostAnswer = async () => {
    // safety checks: the buttons are disabled in these cases, but guard anyway
    if (isOwnQuestion || isTooShort) return;

    setIsPosting(true);
    setPostError("");

    try {
      // TEMP: replace with answerService.postAnswer(question.id, trimmed)
      const response = await apiClient.post("/api/answers", {
        questionId: question.id ?? question._id,
        content: trimmed,
      });
      const created = response.data;
      const newAnswer = created?.answer ?? created?.data ?? created;
      setAnswers((prev) => [...prev, newAnswer]); // add it to the list
      setAnswerText(""); // clear the box
    } catch {
      setPostError("Failed to post answer. Please try again.");
    } finally {
      setIsPosting(false);
    }
  };
  const handleCheckFit = async () => {
    if (isTooShort) return;

    setIsCheckingFit(true);
    setFitError("");
    setFitResult(null);

    try {
      // TEMP: replace with questionService.assessAnswerFit(questionHash, trimmed)
      // once question.service.js is merged
      const response = await apiClient.post(
        `/api/questions/${questionHash}/answer-fit`,
        {
          answerText: trimmed,
        },
      );

      const result = response.data;
      setFitResult(result?.data ?? result); // expects { level, note }
    } catch {
      setFitError("Failed to check draft fit. Please try again.");
    } finally {
      setIsCheckingFit(false);
    }
  };

  /* loading and error screens */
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

  /* the page */
  const authorName = getUsername(question);
  const answerCount = answers.length;

  return (
    <div className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        ← Back to feed
      </Link>

      {/* Question card */}
      <article className={styles.card}>
        <div className={styles.author}>
          <span className={styles.avatar}>{getInitials(authorName)}</span>
          <div>
            <p className={styles.authorName}>{authorName}</p>
            <p className={styles.date}>
              Posted {formatDate(question.createdAt)}
            </p>
          </div>
        </div>

        <h1 className={styles.title}>{question.title}</h1>

        <div className={styles.markdown}>
          <ReactMarkdown>{question.content ?? ""}</ReactMarkdown>
        </div>

        <div className={styles.cardFooter}>
          <button type="button" className={styles.chip} onClick={handleShare}>
            {copied ? "Link copied" : "Share"}
          </button>
          <button
            type="button"
            className={styles.chip}
            onClick={() =>
              answersRef.current?.scrollIntoView({ behavior: "smooth" })
            }
          >
            {answerCount} {answerCount === 1 ? "Answer" : "Answers"}
          </button>
        </div>
      </article>

      {/* Community answers */}
      <section ref={answersRef} aria-label="Community answers">
        <h2 className={styles.sectionTitle}>
          Community Answers ({answerCount})
        </h2>

        {answerCount === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Be the first to help!</p>
            <p className={styles.emptyText}>
              This question is waiting for an expert like you. Share your
              knowledge and earn reputation points.
            </p>
          </div>
        ) : (
          <ul className={styles.answerList}>
            {answers.map((answer, index) => {
              const name = getUsername(answer);
              return (
                <li
                  key={answer.id || answer._id || index}
                  className={styles.card}
                >
                  <div className={styles.author}>
                    <span className={styles.avatar}>{getInitials(name)}</span>
                    <div>
                      <p className={styles.authorName}>{name}</p>
                      <p className={styles.date}>
                        {formatDate(answer.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className={styles.markdown}>
                    <ReactMarkdown>{answer.content || ""}</ReactMarkdown>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Answer form: hidden on your own question */}
      {!isOwnQuestion && (
        <section
          className={`${styles.card} ${styles.form}`}
          aria-label="Contribute an answer"
        >
          <h2 className={styles.formTitle}>Contribute an answer</h2>
          {postError && <p className={styles.error}>{postError}</p>}
          <div className={styles.editor}>
            <div className={styles.toolbar}>
              <div className={styles.toolbarGroup}>
                <button
                  type="button"
                  aria-label="Bold"
                  onClick={() => applyFormat("**", "**", "bold text")}
                >
                  <strong>B</strong>
                </button>
                <button
                  type="button"
                  aria-label="Italic"
                  onClick={() => applyFormat("*", "*", "italic text")}
                >
                  <em>I</em>
                </button>
                <button
                  type="button"
                  aria-label="Code"
                  onClick={() => applyFormat("`", "`", "code")}
                >
                  {"</>"}
                </button>
                <button
                  type="button"
                  aria-label="Link"
                  onClick={() => applyFormat("[", "](https://)", "link text")}
                >
                  Link
                </button>
              </div>
              <span className={styles.counter}>
                {answerText.length} characters
              </span>
            </div>

            <textarea
              ref={textareaRef}
              className={styles.textarea}
              value={answerText}
              onChange={(e) => {
                setAnswerText(e.target.value);
                if (postError) setPostError("");
                if (fitResult) setFitResult(null);
              }}
              disabled={isPosting}
              placeholder="Type your answer here... You can use Markdown to format your code!"
              aria-label="Your answer"
            />
          </div>

          <div className={styles.fitRow}>
            <button
              type="button"
              className={styles.fitButton}
              onClick={handleCheckFit}
              disabled={isPosting || isCheckingFit || isTooShort}
            >
              {isCheckingFit ? "Checking..." : "Check draft fit"}
            </button>
            <span className={styles.hint}>
              Relevance only. Not grading correctness. You need at least{" "}
              {MIN_ANSWER_LENGTH} characters.
            </span>
          </div>

          {fitError && <p className={styles.error}>{fitError}</p>}

          {fitResult && (
            <div
              className={`${styles.fit} ${styles[`fit_${fitResult.level}`] ?? ""}`}
            >
              <strong>{FIT_LABELS[fitResult.level] ?? "Answer fit"}</strong>
              {fitResult.note && <p>{fitResult.note}</p>}
            </div>
          )}
          <div className={styles.submitRow}>
            <button
              type="button"
              className={styles.submit}
              onClick={handlePostAnswer}
              disabled={isPosting || isCheckingFit || isTooShort}
            >
              {isPosting ? "Posting..." : "Post Your Answer"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
